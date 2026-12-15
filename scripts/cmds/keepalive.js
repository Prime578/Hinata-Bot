const fs = require("fs-extra");
const path = require("path");

/* ---------------- settings ---------------- */
const PING_MIN = 4 * 60 * 1000;      // ping every 4-7 min (random)
const PING_MAX = 7 * 60 * 1000;
const MAX_FAILS = 3;                 // ping retries before recovery
const REFRESH_EVERY = 3;             // refresh fb_dtsg every 3 good pings
const LOOP_LIMIT = 4;                // max auto restarts ...
const LOOP_WINDOW = 30 * 60 * 1000;  // ... inside 30 min (protects account from login spam)
const KEEP_BACKUPS = 3;
const NOTIFY_ADMIN = true;           // tell first admin when bot auto recovered

/* ---------------- state ---------------- */
const S = global.keepAliveState || (global.keepAliveState = {
  timer: null, running: false, manualOff: false, giveUp: false,
  fails: 0, good: 0, saves: 0, relogins: 0,
  lastPing: null, lastSave: null, started: null, lastError: null
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (t) => (t ? new Date(t).toLocaleString("en-GB", { hour12: false }) : "never");
const log = (...a) => console.log("[KEEPALIVE V26]", ...a);

/* ---------------- paths ---------------- */
const VOLUME = process.env.RAILWAY_VOLUME_MOUNT_PATH || (fs.existsSync("/data") ? "/data" : null);

function mainFile() {
  const list = [
    global.client && global.client.dirAccount,
    path.join(process.cwd(), "account.txt"),
    path.join(process.cwd(), "appstate.json"),
    path.join(process.cwd(), "fbstate.json")
  ].filter(Boolean);
  for (const p of list) if (fs.existsSync(p)) return p;
  return list[0];
}

function targets() {
  const t = [mainFile()];
  if (VOLUME) t.push(path.join(VOLUME, "account.txt"));
  return t;
}

const baseDir = () => VOLUME || process.cwd();
const backupDir = () => path.join(baseDir(), "keepalive_backup");
const guardFile = () => path.join(baseDir(), "keepalive_restarts.json");
const markerFile = () => path.join(baseDir(), "keepalive_recovered.json");

/* ---------------- appstate helpers ---------------- */
function validState(state, uid) {
  if (!Array.isArray(state) || state.length < 5) return false;
  const get = (k) => state.find((c) => (c.key || c.name) === k);
  const cu = get("c_user"), xs = get("xs");
  if (!cu || !xs || !xs.value) return false;
  if (uid && String(cu.value) !== String(uid)) return false;
  return true;
}

function readState(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (_) { return null; }
}

function rotateBackup(json) {
  try {
    const dir = backupDir();
    fs.ensureDirSync(dir);
    for (let i = KEEP_BACKUPS; i >= 1; i--) {
      const from = path.join(dir, `account.${i}.json`);
      const to = path.join(dir, `account.${i + 1}.json`);
      if (fs.existsSync(from)) i === KEEP_BACKUPS ? fs.removeSync(from) : fs.moveSync(from, to, { overwrite: true });
    }
    fs.writeFileSync(path.join(dir, "account.1.json"), json);
  } catch (e) { log("backup error:", e.message); }
}

function save(api) {
  const state = api.getAppState();
  if (!validState(state, api.getCurrentUserID())) {
    log("appstate invalid, not saved");
    return false;
  }
  const json = JSON.stringify(state, null, 2);
  let ok = false;
  for (const f of targets()) {
    try { fs.ensureDirSync(path.dirname(f)); fs.writeFileSync(f, json); ok = true; } catch (e) { log("write fail", f, e.message); }
  }
  if (ok) { rotateBackup(json); S.lastSave = Date.now(); S.saves++; }
  return ok;
}

/* ---------------- boot restore (volume -> main file) ---------------- */
(function restoreOnLoad() {
  try {
    if (!VOLUME) return;
    const vf = path.join(VOLUME, "account.txt");
    const mf = mainFile();
    if (!fs.existsSync(vf) || vf === mf) return;
    const vs = readState(vf);
    if (!validState(vs)) return;
    if (!fs.existsSync(mf) || fs.statSync(vf).mtimeMs > fs.statSync(mf).mtimeMs) {
      fs.writeFileSync(mf, JSON.stringify(vs, null, 2));
      log("restored newer appstate from volume");
    }
  } catch (_) {}
})();

/* ---------------- pinging ---------------- */
function call(fn) {
  return new Promise((res, rej) => {
    try { fn((err, data) => (err ? rej(err) : res(data))); } catch (e) { rej(e); }
  });
}

async function ping(api) {
  const uid = api.getCurrentUserID();
  const info = await call((cb) => api.getUserInfo(uid, cb));
  if (!info) throw new Error("empty userinfo");
  try { await call((cb) => api.getThreadList(1, null, ["INBOX"], cb)); } catch (_) {}
}

async function refreshToken(api) {
  if (typeof api.refreshFb_dtsg === "function") {
    try { await api.refreshFb_dtsg(); return true; } catch (_) {}
  }
  return false;
}

/* ---------------- recovery ---------------- */
function restartAllowed() {
  try {
    const f = guardFile();
    let arr = [];
    if (fs.existsSync(f)) arr = JSON.parse(fs.readFileSync(f, "utf8"));
    const now = Date.now();
    arr = arr.filter((t) => now - t < LOOP_WINDOW);
    if (arr.length >= LOOP_LIMIT) return false;
    arr.push(now);
    fs.ensureDirSync(path.dirname(f));
    fs.writeFileSync(f, JSON.stringify(arr));
    return true;
  } catch (_) { return true; }
}

// step 3: ask the bot's own login system to relogin (GoatBot has this)
async function tryRelogin(api) {
  try {
    const gb = global.GoatBot;
    if (gb && typeof gb.reLoginBot === "function") {
      log("trying built-in relogin...");
      S.relogins++;
      gb.reLoginBot();
      await sleep(25 * 1000);
      const a = (global.GoatBot && global.GoatBot.fcaApi) || api;
      await ping(a);
      return true;
    }
  } catch (e) { log("relogin failed:", e && e.message ? e.message : e); }
  return false;
}

// step 4: restart process (host auto-restarts it with newest saved appstate)
function recover() {
  if (!restartAllowed()) {
    S.giveUp = true;
    log("too many restarts in a short time. Auto restart stopped to protect the account. Put a fresh appstate.");
    return;
  }
  try { fs.ensureDirSync(baseDir()); fs.writeFileSync(markerFile(), JSON.stringify({ at: Date.now() })); } catch (_) {}
  log("session dead, restarting bot...");
  process.exit(2);
}

async function tick(api) {
  for (let n = 1; n <= MAX_FAILS; n++) {
    try {
      await ping(api);
      S.lastPing = Date.now();
      S.fails = 0;
      S.lastError = null;
      S.good++;
      if (S.good % REFRESH_EVERY === 0) await refreshToken(api);
      save(api);
      return true;
    } catch (e) {
      S.fails = n;
      S.lastError = e && e.message ? e.message : String(e);
      log(`ping failed ${n}/${MAX_FAILS}:`, S.lastError);
      if (n === 2) await refreshToken(api);
      if (n < MAX_FAILS) await sleep(n * 30 * 1000);
    }
  }
  if (await tryRelogin(api)) {
    S.fails = 0; S.lastPing = Date.now();
    return true;
  }
  recover();
  return false;
}

function schedule(api) {
  if (!S.running) return;
  const wait = PING_MIN + Math.floor(Math.random() * (PING_MAX - PING_MIN));
  S.timer = setTimeout(async () => {
    const a = (global.GoatBot && global.GoatBot.fcaApi) || api;
    await tick(a);
    schedule(api);
  }, wait);
}

function start(api) {
  if (S.running) return false;
  S.running = true;
  S.started = Date.now();
  tick(api).then(() => schedule(api));
  return true;
}

function stop() {
  S.running = false;
  if (S.timer) clearTimeout(S.timer);
  S.timer = null;
}

function notifyRecovered(api) {
  if (!NOTIFY_ADMIN) return;
  setTimeout(() => {
    try {
      const mk = markerFile();
      if (!fs.existsSync(mk)) return;
      fs.removeSync(mk);
      const admin = global.GoatBot && global.GoatBot.config && (global.GoatBot.config.adminBot || [])[0];
      if (admin) api.sendMessage("♻️ KeepAlive V26: bot auto recovered and is online again.", admin);
    } catch (_) {}
  }, 20 * 1000);
}

/* ---------------- command ---------------- */
module.exports = {
  config: {
    name: "keepalive",
    aliases: ["ka", "stayon"],
    version: "26.0",
    author: "Ry Samir",
    countDown: 3,
    role: 2,
    category: "system",
    shortDescription: "Keep bot FB session alive (V26)",
    description: "Pings FB, refreshes tokens, saves validated appstate (file + volume + backups), retries, relogin, auto restart",
    guide: { en: "{pn} on | off | status | now" }
  },

  onLoad: async function ({ api }) {
    if (!api) return;
    start(api);
    notifyRecovered(api);
  },

  onChat: async function ({ api }) {
    if (api && !S.running && !S.manualOff) start(api);
  },

  onStart: async function ({ api, event, args, message }) {
    const send = (t) => (message && message.reply ? message.reply(t) : api.sendMessage(t, event.threadID, event.messageID));
    const sub = (args[0] || "status").toLowerCase();

    if (sub === "on") {
      S.manualOff = false; S.giveUp = false;
      return send(start(api) ? "✅ KeepAlive V26 ON" : "⚡ Already running");
    }
    if (sub === "off") {
      S.manualOff = true; stop();
      return send("🛑 KeepAlive OFF");
    }
    if (sub === "now") {
      const ok = await tick(api);
      return send(`${ok ? "✅" : "⚠️"} Check done\nLast ping: ${fmt(S.lastPing)}\nLast save: ${fmt(S.lastSave)}`);
    }

    return send(
      `🟢 KeepAlive V26: ${S.running ? "ON" : "OFF"}${S.giveUp ? " (auto-restart stopped)" : ""}\n` +
      `Started: ${fmt(S.started)}\n` +
      `Last ping: ${fmt(S.lastPing)} (good: ${S.good})\n` +
      `Last save: ${fmt(S.lastSave)} (total ${S.saves})\n` +
      `Fails: ${S.fails}/${MAX_FAILS} | Relogins: ${S.relogins}${S.lastError ? "\nError: " + S.lastError : ""}\n` +
      `Volume: ${VOLUME ? VOLUME : "not found"}`
    );
  }
};
