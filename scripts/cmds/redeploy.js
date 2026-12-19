// redeploy.js v3 | Author: Ry Samir | Railway auto redeploy watchdog
// Railway Variables-e bosao: RAILWAY_TOKEN (account token)
//   ba RAILWAY_PROJECT_TOKEN (project token, aro safe)
// RAILWAY_SERVICE_ID + RAILWAY_ENVIRONMENT_ID Railway nijei diye dey.
// Use: ¢redeploy status | ¢redeploy check | ¢redeploy now (admin)
const fs = require("fs");
const path = require("path");
const ENDPOINT = "https://backboard.railway.com/graphql/v2";
const cacheDir = path.join(__dirname, "cache");
const stateFile = path.join(cacheDir, "redeploy-state.json");
try { fs.mkdirSync(cacheDir, { recursive: true }); } catch (e) {}
if (!global.__ryRedeployDone) global.__ryRedeployDone = new Set();

function cfg() {
  return {
    token: process.env.RAILWAY_TOKEN || "",
    projectToken: process.env.RAILWAY_PROJECT_TOKEN || "",
    serviceId: process.env.RAILWAY_SERVICE_ID || "",
    envId: process.env.RAILWAY_ENVIRONMENT_ID || ""
  };
}
function loadState() {
  try { return JSON.parse(fs.readFileSync(stateFile, "utf8")); }
  catch (e) { return { times: [], last: null, lastReason: null }; }
}
function saveState(s) {
  try { fs.writeFileSync(stateFile, JSON.stringify(s)); } catch (e) {}
}
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

async function gql(query, variables) {
  const c = cfg();
  const headers = { "Content-Type": "application/json" };
  if (c.projectToken) headers["Project-Access-Token"] = c.projectToken;
  else headers["Authorization"] = "Bearer " + c.token;
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;
      const res = await fetch(ENDPOINT, {
        method: "POST", headers: headers,
        body: JSON.stringify({ query: query, variables: variables || {} }),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (timer) clearTimeout(timer);
      const data = await res.json().catch(function () { return {}; });
      if (data.errors && data.errors.length) {
        throw new Error(data.errors[0].message || "Railway GraphQL error");
      }
      if (!res.ok) throw new Error("Railway HTTP " + res.status);
      return data.data;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) await sleep(attempt * 2000);
    }
  }
  throw lastErr;
}
async function latestDeployment() {
  const c = cfg();
  const data = await gql(
    "query($input: DeploymentListInput!) { deployments(input: $input, first: 1) { edges { node { id status canRedeploy createdAt } } } }",
    { input: { serviceId: c.serviceId, environmentId: c.envId } }
  );
  const edges = data && data.deployments && data.deployments.edges;
  return edges && edges.length ? edges[0].node : null;
}
async function triggerRedeploy(reason) {
  const c = cfg();
  if (!c.token && !c.projectToken) return { ok: false, msg: "RAILWAY_TOKEN ba RAILWAY_PROJECT_TOKEN set kora nai. Railway Variables-e bosao, chat-e token dio na." };
  if (!c.serviceId || !c.envId) return { ok: false, msg: "RAILWAY_SERVICE_ID / RAILWAY_ENVIRONMENT_ID pawa jay nai. Bot ta Railway service-ei run hocche to?" };
  if (global.__ryRedeploying) return { ok: false, msg: "Redeploy already cholche, ektu wait koro." };
  const state = loadState();
  const now = Date.now();
  state.times = (state.times || []).filter(function (t) { return now - t < 3600000; });
  if (state.times.length >= 5) return { ok: false, msg: "1 ghontay 5 bar redeploy hoye geche, loop atkate ekhon bondho. Railway dashboard-e log check koro." };
  if (state.last && now - state.last < 120000) return { ok: false, msg: "2 minute agei redeploy hoise, ektu wait koro." };

  global.__ryRedeploying = true;
  try {
    console.log("[RyRedeploy] Triggering redeploy:", reason);
    const latest = await latestDeployment();
    let deploymentId = null;
    if (latest && latest.canRedeploy !== false) {
      const data = await gql(
        "mutation($id: String!) { deploymentRedeploy(id: $id) { id status } }",
        { id: latest.id }
      );
      deploymentId = data && data.deploymentRedeploy && data.deploymentRedeploy.id;
    }
    if (!deploymentId) {
      // Purano deployment na thakle / redeploy na hole notun deploy trigger
      const data = await gql(
        "mutation($s: String!, $e: String!) { serviceInstanceDeployV2(serviceId: $s, environmentId: $e) }",
        { s: c.serviceId, e: c.envId }
      );
      deploymentId = data && data.serviceInstanceDeployV2;
    }
    state.times.push(now);
    state.last = now;
    state.lastReason = reason;
    saveState(state);
    setTimeout(function () { global.__ryRedeploying = false; }, 300000);
    return { ok: true, id: deploymentId || "started" };
  } catch (err) {
    global.__ryRedeploying = false;
    return { ok: false, msg: err.message };
  }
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
  const body = "🚀🚀🚀🚀🚀\n" + text + "\n🚀🚀🚀🚀🚀";
  if (ctx.message && ctx.message.reply) return ctx.message.reply(body);
  if (ctx.api && ctx.api.sendMessage) {
    return new Promise(function (resolve, reject) {
      const ret = ctx.api.sendMessage(body, ctx.event.threadID, function (err, i) { err ? reject(err) : resolve(i); }, ctx.event.messageID);
      if (ret && ret.then) ret.then(resolve).catch(reject);
    });
  }
}
function statusText() {
  const c = cfg();
  const s = loadState();
  return [
    "🚀 RAILWAY REDEPLOY v3",
    "",
    "Token: " + (c.projectToken ? "Project token ✅" : c.token ? "Account token ✅" : "❌ set kora nai"),
    "Service ID: " + (c.serviceId ? "✅ ache" : "❌ nai"),
    "Environment ID: " + (c.envId ? "✅ ache" : "❌ nai"),
    "Watchdog: " + (global.__ryWatchdog ? "ON ✅" : "OFF"),
    "Last redeploy: " + (s.last ? new Date(s.last).toLocaleString() + " (" + (s.lastReason || "") + ")" : "ekhono hoy nai"),
    "",
    "Use: ¢redeploy check | ¢redeploy now",
    "👑 Author: Ry Samir"
  ].join("\n");
}
function makeCtx(a, b, c) {
  if (a && (a.api || a.event || a.message)) return { api: a.api, event: a.event || {}, message: a.message, args: a.args || [] };
  return { api: a, event: b || {}, message: null, args: c || [] };
}
function guard(ctx) {
  const key = ctx.event.messageID;
  if (key && global.__ryRedeployDone.has(key)) return false;
  if (key) {
    global.__ryRedeployDone.add(key);
    setTimeout(function () { global.__ryRedeployDone.delete(key); }, 15000);
  }
  return true;
}
async function core(ctx, viaPrefix) {
  let args = (ctx.args || []).slice();
  if (!args.length && ctx.event.body) args = ctx.event.body.trim().split(/\s+/).slice(1);
  const action = String(args[0] || "status").toLowerCase();

  if (action === "status") return send(ctx, statusText());
  if (action === "check") {
    const c = cfg();
    if (!c.token && !c.projectToken) return send(ctx, "❌ Token set kora nai.\nRailway Variables-e RAILWAY_PROJECT_TOKEN ba RAILWAY_TOKEN bosao.");
    try {
      const latest = await latestDeployment();
      if (!latest) return send(ctx, "⚠️ Token kaj kore, kintu kono deployment pawa jay nai.\n¢redeploy now dile notun deploy trigger hobe.");
      return send(ctx, "✅ Railway connection OK\nLast deployment: " + latest.status + "\nRedeploy kora jabe: " + (latest.canRedeploy === false ? "Na, notun deploy hobe" : "Hya") + "\n\n👑 Author: Ry Samir");
    } catch (err) {
      return send(ctx, "❌ Railway check fail:\n" + err.message + "\nToken ar ID gula check koro.");
    }
  }
  if (action === "now" || action === "redeploy" || action === "restart") {
    const check = isBotAdmin(ctx.event.senderID);
    if (!viaPrefix || (check.known && !check.admin)) {
      return send(ctx, "❌ Shudhu bot admin prefix diye redeploy korte parbe\nUse: ¢redeploy now");
    }
    await send(ctx, "🔄 Railway redeploy request pathacchi...");
    const result = await triggerRedeploy("Admin manual command");
    if (result.ok) return send(ctx, "✅ Redeploy shuru hoye geche!\nDeployment: " + result.id + "\nBot 1-2 minute-e notun kore online hobe 👑");
    return send(ctx, "❌ Redeploy fail:\n" + result.msg);
  }
  return send(ctx, statusText());
}
async function handler(a, b, c) {
  const ctx = makeCtx(a, b, c);
  if (!guard(ctx)) return;
  try { await core(ctx, true); } catch (err) { console.error("[redeploy]", err); }
}
async function onChat(a, b, c) {
  const ctx = makeCtx(a, b, c);
  const body = String(ctx.event.body || "").trim();
  if (!body) return;
  const first = body.split(/\s+/)[0].toLowerCase().replace(/^[¢\/\.\!]/, "");
  if (["redeploy", "autoredeploy", "railway"].indexOf(first) < 0) return;
  if (!guard(ctx)) return;
  try { await core(ctx, false); } catch (err) { console.error("[redeploy]", err); }
}
function startWatchdog(api) {
  if (global.__ryWatchdog) return;
  global.__ryWatchdog = true;
  let crashing = false;
  async function onCrash(err) {
    if (crashing) return;
    crashing = true;
    console.error("[RyRedeploy] Crash:", err && err.message ? err.message : err);
    try { await triggerRedeploy("Bot crash"); } catch (e) {}
    // Zombie hoye thakbe na, Railway notun instance tulbe
    setTimeout(function () { process.exit(1); }, 3000);
  }
  process.on("uncaughtException", onCrash);
  process.on("unhandledRejection", onCrash);

  let failCount = 0;
  const timer = setInterval(async function () {
    try {
      const activeApi = api || (global.GoatBot && global.GoatBot.fcaApi);
      const uid = activeApi && activeApi.getCurrentUserID ? activeApi.getCurrentUserID() : null;
      if (!uid) failCount++; else failCount = 0;
      if (failCount >= 3) {
        failCount = 0;
        console.log("[RyRedeploy] Bot offline mone hocche, redeploy trigger...");
        await triggerRedeploy("Watchdog offline");
      }
    } catch (e) {
      failCount++;
      if (failCount >= 3) { failCount = 0; await triggerRedeploy("Watchdog check fail"); }
    }
  }, 60000);
  if (timer.unref) timer.unref();
  console.log("[RyRedeploy] Watchdog ON");
}
module.exports = {
  config: {
    name: "redeploy",
    aliases: ["autoredeploy", "railway"],
    version: "3.0.0",
    author: "Ry Samir",
    credits: "Ry Samir",
    countDown: 5,
    cooldowns: 5,
    role: 2,
    hasPermssion: 2,
    category: "system",
    commandCategory: "system",
    description: "Railway auto redeploy watchdog",
    shortDescription: { en: "Railway auto redeploy" },
    longDescription: { en: "Crash/offline hole Railway theke auto redeploy, manual check/now shoho" },
    guide: { en: "{pn} [status|check|now]" },
    usages: "redeploy [status|check|now]",
    dependencies: {},
    usePrefix: true
  },
  onLoad: function (a) { startWatchdog(a && a.api ? a.api : null); },
  onStart: handler,
  run: handler,
  execute: handler,
  onChat: onChat,
  handleEvent: onChat
};
