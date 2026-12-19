// safemode.js v1 | Author: Ry Samir | Bot protection shield
// Use: ¢safemode on | ¢safemode off | safemode status
const fs = require("fs");
const path = require("path");
const cacheDir = path.join(__dirname, "cache");
const stateFile = path.join(cacheDir, "safemode.json");
try { fs.mkdirSync(cacheDir, { recursive: true }); } catch (e) {}
if (!global.__rySafeDone) global.__rySafeDone = new Set();

function loadState() {
  try { return JSON.parse(fs.readFileSync(stateFile, "utf8")); }
  catch (e) { return { on: true, blockedSecret: 0, blockedSpam: 0, blockedAction: 0, autoOn: 0 }; }
}
function saveState(s) {
  try { fs.writeFileSync(stateFile, JSON.stringify(s)); } catch (e) {}
}
let state = loadState();
function isOn() { return state.on !== false; }

const SECRET_RE = /(EAAB[A-Za-z0-9_-]{20,}|c_user\s*=|xs\s*=[A-Za-z0-9%_-]{10,}|datr\s*=|appstate|fbstate|RAILWAY_TOKEN|GITHUB_TOKEN|Project-Access-Token|password\s*[:=]\s*\S+|cookie\s*[:=]\s*\S{20,})/i;
const sendLog = [];
const lastBody = {};

function patchApi(api) {
  if (!api || api.__rySafePatched) return;
  api.__rySafePatched = true;

  if (typeof api.sendMessage === "function") {
    const original = api.sendMessage.bind(api);
    api.sendMessage = function (msg, threadID, callback, messageID) {
      if (isOn()) {
        const body = typeof msg === "string" ? msg : (msg && msg.body) || "";
        const now = Date.now();
        let block = null;
        if (body && SECRET_RE.test(body)) { block = "secret"; }
        else if (body && (body.match(/https?:\/\//g) || []).length > 5) { block = "spam"; }
        else if (msg && msg.mentions && msg.mentions.length > 10) { block = "spam"; }
        else if (body && lastBody[threadID] && lastBody[threadID].body === body && now - lastBody[threadID].at < 5000) { block = "spam"; }
        else {
          for (let i = sendLog.length - 1; i >= 0; i--) {
            if (now - sendLog[i].at > 60000) sendLog.splice(i, 1);
          }
          const inThread = sendLog.filter(function (t) { return t.thread === String(threadID); }).length;
          if (sendLog.length >= 60 || inThread >= 20) block = "spam";
        }
        if (block) {
          if (block === "secret") state.blockedSecret++;
          else state.blockedSpam++;
          saveState(state);
          console.log("[SafeMode] Blocked " + block + " message to " + threadID);
          if (typeof callback === "function") callback(null, { messageID: "safemode-blocked" });
          return Promise.resolve({ messageID: "safemode-blocked" });
        }
        if (body) lastBody[threadID] = { body: body, at: now };
        sendLog.push({ at: now, thread: String(threadID) });
        // sendLog timestamp check uses objects, fix filter above compat
        for (let i = sendLog.length - 1; i >= 0; i--) {
          if (now - sendLog[i].at > 60000) sendLog.splice(i, 1);
        }
      }
      return original(msg, threadID, callback, messageID);
    };
  }

  const dangerFns = ["setTitle", "removeUserFromGroup", "changeGroupImage", "changeNickname", "createNewGroup"];
  dangerFns.forEach(function (name) {
    if (typeof api[name] !== "function") return;
    const original = api[name].bind(api);
    api[name] = function () {
      if (isOn()) {
        state.blockedAction++;
        saveState(state);
        console.log("[SafeMode] Blocked group action: " + name);
        const cb = arguments[arguments.length - 1];
        if (typeof cb === "function") cb(null);
        return Promise.resolve();
      }
      return original.apply(null, arguments);
    };
  });
  console.log("[SafeMode] Shield patched, mode:", isOn() ? "ON" : "OFF");
}
function startAutoGuard() {
  if (global.__rySafeGuard) return;
  global.__rySafeGuard = true;
  let errors = [];
  process.on("unhandledRejection", function () {
    const now = Date.now();
    errors = errors.filter(function (t) { return now - t < 300000; });
    errors.push(now);
    if (errors.length >= 10 && !isOn()) {
      state.on = true;
      state.autoOn++;
      saveState(state);
      console.log("[SafeMode] Error beshi, auto ON hoye gelo");
    }
  });
}
function isBotAdmin(id) {
  if (process.env.RY_ADMIN_ID) return { admin: String(id) === String(process.env.RY_ADMIN_ID), known: true };
  const lists = [
    global.GoatBot && global.GoatBot.config && global.GoatBot.config.adminBot,
    global.config && global.config.ADMINBOT,
    global.config && global.config.adminBot
  ];
  let known = false;
  for (const list of lists) {
    if (Array.isArray(list) && list.length) {
      known = true;
      if (list.map(String).indexOf(String(id)) >= 0) return { admin: true, known: true };
    }
  }
  return { admin: false, known: known };
}
async function send(ctx, text) {
  const body = "🛡️🛡️🛡️🛡️🛡️\n" + text + "\n🛡️🛡️🛡️🛡️🛡️";
  if (ctx.message && ctx.message.reply) return ctx.message.reply(body);
  if (ctx.api && ctx.api.sendMessage) {
    return new Promise(function (resolve, reject) {
      const ret = ctx.api.sendMessage(body, ctx.event.threadID, function (err, i) { err ? reject(err) : resolve(i); }, ctx.event.messageID);
      if (ret && ret.then) ret.then(resolve).catch(reject);
    });
  }
}
function statusText() {
  return [
    "🛡️ SAFE MODE " + (isOn() ? "ON ✅" : "OFF ❌"),
    "",
    isOn() ? "Bot ekhon protected ache:" : "Protection bondho ache, on korte: ¢safemode on",
    "• Token/cookie leak block: " + state.blockedSecret + " bar",
    "• Spam/double message block: " + state.blockedSpam + " bar",
    "• Group name/kick type action block: " + state.blockedAction + " bar",
    "• Error beshi hole auto ON: " + state.autoOn + " bar",
    "",
    "Use: ¢safemode on | ¢safemode off",
    "👑 Author: Ry Samir"
  ].join("\n");
}
function makeCtx(a, b, c) {
  if (a && (a.api || a.event || a.message)) return { api: a.api, event: a.event || {}, message: a.message, args: a.args || [] };
  return { api: a, event: b || {}, message: null, args: c || [] };
}
function guard(ctx) {
  const key = ctx.event.messageID;
  if (key && global.__rySafeDone.has(key)) return false;
  if (key) {
    global.__rySafeDone.add(key);
    setTimeout(function () { global.__rySafeDone.delete(key); }, 15000);
  }
  return true;
}
async function core(ctx, viaPrefix) {
  patchApi(ctx.api);
  startAutoGuard();
  let args = (ctx.args || []).slice();
  if (!args.length && ctx.event.body) args = ctx.event.body.trim().split(/\s+/).slice(1);
  const action = String(args[0] || "status").toLowerCase();

  if (action === "status") return send(ctx, statusText());
  if (action === "on" || action === "off") {
    const check = isBotAdmin(ctx.event.senderID);
    if (!viaPrefix || (check.known && !check.admin)) {
      return send(ctx, "❌ Shudhu bot admin prefix diye safemode on/off korte parbe\nUse: ¢safemode " + action);
    }
    state.on = action === "on";
    saveState(state);
    return send(ctx, action === "on"
      ? "✅ SAFE MODE ON\nBot ekhon protected: token/cookie leak, spam, double message ar group action block hobe 🛡️"
      : "⚠️ SAFE MODE OFF\nProtection bondho kore dila. Bot er khoti hote pare, sabdhane thako janu 🥺");
  }
  return send(ctx, statusText());
}
async function handler(a, b, c) {
  const ctx = makeCtx(a, b, c);
  if (!guard(ctx)) return;
  try { await core(ctx, true); } catch (err) { console.error("[safemode]", err); }
}
async function onChat(a, b, c) {
  const ctx = makeCtx(a, b, c);
  const body = String(ctx.event.body || "").trim();
  if (!body) return;
  const first = body.split(/\s+/)[0].toLowerCase().replace(/^[¢\/\.\!]/, "");
  if (["safemode", "safe", "shield"].indexOf(first) < 0) return;
  if (!guard(ctx)) return;
  try { await core(ctx, false); } catch (err) { console.error("[safemode]", err); }
}
module.exports = {
  config: {
    name: "safemode",
    aliases: ["safe", "shield"],
    version: "1.0.0",
    author: "Ry Samir",
    credits: "Ry Samir",
    countDown: 3,
    cooldowns: 3,
    role: 2,
    hasPermssion: 2,
    category: "system",
    commandCategory: "system",
    description: "Bot protection shield",
    shortDescription: { en: "Bot safemode protection" },
    longDescription: { en: "Token/cookie leak, spam, double message ar group action block kore bot safe rakhe" },
    guide: { en: "{pn} [on|off|status]" },
    usages: "safemode [on|off|status]",
    dependencies: {},
    usePrefix: true
  },
  onLoad: function (a) { patchApi(a && a.api ? a.api : null); startAutoGuard(); },
  onStart: handler,
  run: handler,
  execute: handler,
  onChat: onChat,
  handleEvent: onChat
};
