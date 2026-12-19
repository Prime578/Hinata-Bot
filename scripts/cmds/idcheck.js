// idcheck.js v1 | Author: Ry Samir | Proti 1 ghontay bot ID health report
// Use: ¢idcheck on | ¢idcheck off | ¢idcheck now | idcheck status
const fs = require("fs");
const os = require("os");
const path = require("path");
const cacheDir = path.join(__dirname, "cache");
const stateFile = path.join(cacheDir, "idcheck.json");
try { fs.mkdirSync(cacheDir, { recursive: true }); } catch (e) {}
if (!global.__ryIdDone) global.__ryIdDone = new Set();
const HOUR = 3600000;

function loadState() {
  try { return JSON.parse(fs.readFileSync(stateFile, "utf8")); }
  catch (e) { return { enabled: false, threadID: null, lastCheck: null, lastRisk: null }; }
}
function saveState(s) {
  try { fs.writeFileSync(stateFile, JSON.stringify(s)); } catch (e) {}
}
function nowText(ts) {
  return new Date(ts || Date.now()).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka", day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
  }).replace(",", ",");
}
function getUserInfo(api, uid) {
  return new Promise(function (resolve) {
    if (!api || typeof api.getUserInfo !== "function" || !uid) return resolve(null);
    try {
      const ret = api.getUserInfo(uid, function (err, info) {
        if (err || !info) return resolve(null);
        resolve(info[uid] || info);
      });
      if (ret && ret.then) ret.then(function (info) { resolve(info && (info[uid] || info)); }).catch(function () { resolve(null); });
    } catch (e) { resolve(null); }
  });
}
async function checkId(api) {
  let risk = 3;
  const notes = [];
  let uid = null;
  try { uid = api && api.getCurrentUserID ? api.getCurrentUserID() : null; } catch (e) {}
  if (!uid) { risk += 45; notes.push("Bot UID pawa jay nai"); }
  let name = null;
  if (uid) {
    const info = await getUserInfo(api, uid);
    name = info && (info.name || info.firstName);
    if (!name) { risk += 25; notes.push("ID er name pawa jay nai"); }
    else if (/facebook user/i.test(name)) { risk += 40; notes.push("ID suspended/checkpoint hote pare"); }
  }
  const ramPct = (1 - os.freemem() / os.totalmem()) * 100;
  if (ramPct > 95) { risk += 10; notes.push("RAM khub beshi use hocche"); }
  else if (ramPct > 90) risk += 5;
  if (process.uptime() < 300) risk += 2;
  if (risk > 100) risk = 100;
  return { uid: uid, name: name, risk: risk, notes: notes };
}
function reportText(result, ts) {
  const risk = result.risk;
  const filled = Math.round(risk / 20);
  let bar = "";
  for (let i = 0; i < 5; i++) bar += i < filled ? "🟥" : "⬜";
  const icon = risk < 20 ? "🟢" : risk < 50 ? "🟡" : "🔴";
  const status = risk < 20 ? "আইডি ঠিক আছে" : risk < 50 ? "আইডিতে ঝুঁকি আছে, খেয়াল রাখুন" : "আইডিতে সমস্যা হতে পারে, এখনই চেক করুন";
  const lines = [
    icon + " [Warning] " + status,
    "📊 ঝুঁকি: " + bar + " " + risk + "%"
  ];
  if (result.name) lines.push("👤 আইডি: " + result.name);
  result.notes.forEach(function (n) { lines.push("⚠️ " + n); });
  lines.push("🕐 শেষ চেক: " + nowText(ts));
  lines.push("(এই মেসেজ প্রতি ১ ঘন্টায় আসবে। না এলে বুঝবেন বট বা আইডিতে সমস্যা হয়েছে, আর শেষ মেসেজের সময় থেকে বুঝবেন কখন থেমেছে।)");
  lines.push("👑 Author: Ry Samir");
  return lines.join("\n");
}
async function sendReport(api, threadID) {
  const result = await checkId(api);
  const ts = Date.now();
  const state = loadState();
  state.lastCheck = ts;
  state.lastRisk = result.risk;
  saveState(state);
  const text = reportText(result, ts);
  if (api && api.sendMessage && threadID) {
    await new Promise(function (resolve) {
      try {
        const ret = api.sendMessage(text, threadID, function () { resolve(); });
        if (ret && ret.then) ret.then(resolve).catch(resolve);
      } catch (e) { resolve(); }
    });
  }
  return text;
}
function startTimer(api) {
  if (global.__ryIdTimer) return;
  global.__ryIdTimer = true;
  const timer = setInterval(async function () {
    try {
      const state = loadState();
      if (!state.enabled || !state.threadID) return;
      if (state.lastCheck && Date.now() - state.lastCheck < HOUR) return;
      const activeApi = api || (global.GoatBot && global.GoatBot.fcaApi);
      if (activeApi) await sendReport(activeApi, state.threadID);
    } catch (e) { console.error("[idcheck]", e); }
  }, 60000);
  if (timer.unref) timer.unref();
  console.log("[IdCheck] Hourly timer ready");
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
  if (ctx.message && ctx.message.reply) return ctx.message.reply(text);
  if (ctx.api && ctx.api.sendMessage) {
    return new Promise(function (resolve, reject) {
      const ret = ctx.api.sendMessage(text, ctx.event.threadID, function (err, i) { err ? reject(err) : resolve(i); }, ctx.event.messageID);
      if (ret && ret.then) ret.then(resolve).catch(reject);
    });
  }
}
function makeCtx(a, b, c) {
  if (a && (a.api || a.event || a.message)) return { api: a.api, event: a.event || {}, message: a.message, args: a.args || [] };
  return { api: a, event: b || {}, message: null, args: c || [] };
}
function guard(ctx) {
  const key = ctx.event.messageID;
  if (key && global.__ryIdDone.has(key)) return false;
  if (key) {
    global.__ryIdDone.add(key);
    setTimeout(function () { global.__ryIdDone.delete(key); }, 15000);
  }
  return true;
}
async function core(ctx, viaPrefix) {
  startTimer(ctx.api);
  let args = (ctx.args || []).slice();
  if (!args.length && ctx.event.body) args = ctx.event.body.trim().split(/\s+/).slice(1);
  const action = String(args[0] || "status").toLowerCase();
  const state = loadState();

  if (action === "status") {
    return send(ctx, [
      "🟢 ID CHECK " + (state.enabled ? "ON ✅" : "OFF ❌"),
      "Report jabe: " + (state.threadID ? "ei group/inbox-e set kora ache" : "set kora nai"),
      "Shesh check: " + (state.lastCheck ? nowText(state.lastCheck) : "ekhono hoy nai"),
      "Shesh jhuki: " + (state.lastRisk === null || state.lastRisk === undefined ? "-" : state.lastRisk + "%"),
      "",
      "Use: ¢idcheck on | ¢idcheck off | ¢idcheck now",
      "👑 Author: Ry Samir"
    ].join("\n"));
  }
  if (action === "on" || action === "off" || action === "now") {
    const check = isBotAdmin(ctx.event.senderID);
    if (!viaPrefix || (check.known && !check.admin)) {
      return send(ctx, "❌ Shudhu bot admin prefix diye idcheck on/off/now korte parbe\nUse: ¢idcheck " + action);
    }
    if (action === "off") {
      state.enabled = false;
      saveState(state);
      return send(ctx, "🔴 ID CHECK OFF\nHourly report bondho kore dila janu 🥺");
    }
    if (action === "on") {
      state.enabled = true;
      state.threadID = ctx.event.threadID;
      state.lastCheck = null;
      saveState(state);
      await send(ctx, "✅ ID CHECK ON\nEkhon theke proti 1 ghontay ei jaygay report ashbe 🟢");
    }
    const text = await sendReport(ctx.api, ctx.event.threadID);
    if (action === "now" && ctx.message && ctx.message.reply) return;
    return text;
  }
  return send(ctx, "Use: ¢idcheck on | ¢idcheck off | ¢idcheck now | idcheck status\n👑 Author: Ry Samir");
}
async function handler(a, b, c) {
  const ctx = makeCtx(a, b, c);
  if (!guard(ctx)) return;
  try { await core(ctx, true); } catch (err) { console.error("[idcheck]", err); }
}
async function onChat(a, b, c) {
  const ctx = makeCtx(a, b, c);
  const body = String(ctx.event.body || "").trim();
  if (!body) return;
  const first = body.split(/\s+/)[0].toLowerCase().replace(/^[¢\/\.\!]/, "");
  if (["idcheck", "idhealth", "checkid"].indexOf(first) < 0) return;
  if (!guard(ctx)) return;
  try { await core(ctx, false); } catch (err) { console.error("[idcheck]", err); }
}
module.exports = {
  config: {
    name: "idcheck",
    aliases: ["idhealth", "checkid"],
    version: "1.0.0",
    author: "Ry Samir",
    credits: "Ry Samir",
    countDown: 3,
    cooldowns: 3,
    role: 2,
    hasPermssion: 2,
    category: "system",
    commandCategory: "system",
    description: "Hourly bot ID health report",
    shortDescription: { en: "Hourly ID health warning" },
    longDescription: { en: "Proti 1 ghontay bot ID thik ache kina report dey" },
    guide: { en: "{pn} [on|off|now|status]" },
    usages: "idcheck [on|off|now|status]",
    dependencies: {},
    usePrefix: true
  },
  onLoad: function (a) { startTimer(a && a.api ? a.api : null); },
  onStart: handler,
  run: handler,
  execute: handler,
  onChat: onChat,
  handleEvent: onChat
};
