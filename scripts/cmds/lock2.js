// lock2.js | Author: Ry Samir | All Messenger fork compatible
// Use: ¢lock2 = group lock ON/OFF (admin chara shobar message auto unsend hobe)
// Bot ke group admin banate hobe, na hole onner message unsend hobe na.
const fs = require("fs");
const path = require("path");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!global.__lock2Done) global.__lock2Done = new Set();
if (!global.__lock2Unsent) global.__lock2Unsent = new Set();
if (!global.__lock2AdminCache) global.__lock2AdminCache = new Map();

// Locked group gula save kore rakhe (bot restart holeo mone thakbe)
const dataFile = path.join(__dirname, "lock2-data.json");
if (!global.__lock2Threads) {
  global.__lock2Threads = new Set();
  try {
    const saved = JSON.parse(fs.readFileSync(dataFile, "utf8"));
    if (Array.isArray(saved)) saved.forEach((id) => global.__lock2Threads.add(String(id)));
  } catch (e) {}
}
function saveLocked() {
  try {
    fs.writeFileSync(dataFile, JSON.stringify([...global.__lock2Threads]));
  } catch (e) {}
}

async function send(ctx, msg) {
  const { api, event, message } = ctx;
  if (message && message.reply) {
    const info = await message.reply(msg);
    return info && info.messageID;
  }
  if (message && message.send) {
    const info = await message.send(msg);
    return info && info.messageID;
  }
  return new Promise((resolve, reject) => {
    const ret = api.sendMessage(msg, event.threadID, (err, info) => {
      if (err) reject(err);
      else resolve(info && info.messageID);
    }, event.messageID);
    if (ret && ret.then) ret.then((info) => resolve(info && info.messageID)).catch(reject);
  });
}

async function edit(ctx, text, id) {
  const { api, message } = ctx;
  if (!id) throw new Error("no id");
  if (message && message.edit) return message.edit(text, id);
  if (api && api.editMessage) {
    return new Promise((resolve, reject) => {
      const ret = api.editMessage(text, id, (err) => err ? reject(err) : resolve());
      if (ret && ret.then) ret.then(resolve).catch(reject);
    });
  }
  throw new Error("edit not supported");
}

async function unsend(ctx, id) {
  try {
    if (ctx.api && ctx.api.unsendMessage) ctx.api.unsendMessage(id, () => {});
    else if (ctx.message && ctx.message.unsend) await ctx.message.unsend(id);
  } catch (e) {}
}

function callApi(fn, arg) {
  return new Promise((resolve) => {
    try {
      const ret = fn(arg, (err, data) => resolve(err ? null : data));
      if (ret && ret.then) ret.then(resolve).catch(() => resolve(null));
    } catch (e) {
      resolve(null);
    }
  });
}

async function getCaller(ctx) {
  const { api, event, usersData, Users } = ctx;
  const id = event.senderID || event.author || event.userID;
  if (!id) return { id: null, name: "Admin" };
  try {
    if (usersData && usersData.getName) {
      const name = await usersData.getName(id);
      if (name) return { id, name };
    }
  } catch (e) {}
  try {
    if (Users && Users.getNameUser) {
      const name = await Users.getNameUser(id);
      if (name) return { id, name };
    }
  } catch (e) {}
  if (api && api.getUserInfo) {
    const user = await callApi(api.getUserInfo.bind(api), id);
    const u = user && (user[id] || user);
    if (u && u.name) return { id, name: u.name };
  }
  return { id, name: "Admin" };
}

function isBotAdmin(id) {
  const lists = [
    global.GoatBot && global.GoatBot.config && global.GoatBot.config.adminBot,
    global.config && global.config.ADMINBOT,
    global.config && global.config.adminBot
  ];
  return lists.some((list) => Array.isArray(list) && list.map(String).includes(String(id)));
}

async function getAdminIds(ctx) {
  const threadID = String(ctx.event.threadID || "");
  const cached = global.__lock2AdminCache.get(threadID);
  if (cached && Date.now() - cached.at < 60000) return cached.ids;
  let ids = [];
  if (ctx.api && ctx.api.getThreadInfo && threadID) {
    const info = await callApi(ctx.api.getThreadInfo.bind(ctx.api), threadID);
    const admins = (info && (info.adminIDs || info.admins)) || [];
    ids = admins.map((a) => String((a && (a.id || a.userID)) || a)).filter(Boolean);
  }
  global.__lock2AdminCache.set(threadID, { ids, at: Date.now() });
  return ids;
}

async function checkAdmin(ctx) {
  const senderID = String(ctx.event.senderID || ctx.event.author || ctx.event.userID || "");
  if (isBotAdmin(senderID)) return { admin: true, known: true };
  const ids = await getAdminIds(ctx);
  return { admin: ids.includes(senderID), known: ids.length > 0 };
}

function botID(ctx) {
  try {
    if (ctx.api && ctx.api.getCurrentUserID) return String(ctx.api.getCurrentUserID());
  } catch (e) {}
  return null;
}

async function handler(a, b, c) {
  const ctx = (a && (a.api || a.event || a.message))
    ? { api: a.api, event: a.event || {}, message: a.message, args: a.args || [], usersData: a.usersData, Users: a.Users }
    : { api: a, event: b || {}, message: null, args: c || [] };

  const key = ctx.event.messageID || (ctx.event.threadID + ":" + ctx.event.timestamp);
  if (key && global.__lock2Done.has(key)) return;
  if (key) {
    global.__lock2Done.add(key);
    setTimeout(() => global.__lock2Done.delete(key), 15000);
  }

  try {
    const threadID = String(ctx.event.threadID || "");
    const lockedNow = global.__lock2Threads.has(threadID);
    const arg = String((ctx.args && ctx.args[0]) || "").toLowerCase();
    let lockIt = !lockedNow;
    if (["on", "lock"].includes(arg)) lockIt = true;
    if (["off", "unlock"].includes(arg)) lockIt = false;

    const { admin, known } = await checkAdmin(ctx);
    if (known && !admin) {
      if (lockedNow) await unsend(ctx, ctx.event.messageID);
      else await send(ctx, "❌ Shudhu admin lock2 korte parbe 🥺");
      return;
    }

    if (lockIt === lockedNow) {
      await send(ctx, lockIt
        ? "🔒 Group age thekei lock ache! Admin chara keu message dite parbe na 🥺"
        : "🔓 Group age thekei unlock ache! Shobai message dite parbe 🎉");
      return;
    }

    // Age state change, tarpor animation
    if (lockIt) global.__lock2Threads.add(threadID);
    else global.__lock2Threads.delete(threadID);
    saveLocked();

    const caller = await getCaller(ctx);
    const frames = lockIt
      ? ["🔓 Group khola chilo...", "🔐 Lock lagano hocche...", "🔒 Lock hoye gese! 🥺"]
      : ["🔒 Group lock chilo...", "🔐 Lock khula hocche...", "🔓 Unlock hoye gese! 🎉"];

    // Ekta loading message: edit cholle animation ek message-ei hobe (0 delete),
    // edit na cholle loading ta rekhe sheshe shudhu 1 bar delete hobe.
    let id = await send(ctx, frames[0]);
    let canEdit = true;
    for (let i = 1; i < frames.length && canEdit; i++) {
      await sleep(600);
      try {
        await edit(ctx, frames[i], id);
      } catch (e) {
        canEdit = false;
      }
    }
    await sleep(400);

    const tag = "@" + caller.name;
    const body = lockIt
      ? "🔒 GROUP LOCK HOYE GESE!\n\n" +
        "Amre ai " + tag + " sala lock kore rakhse! 🥺🔒\n" +
        "Ekhon admin chara shobar message off — keu message dile auto unsend hoye jabe!\n\n" +
        "👤 Author: Ry Samir"
      : "🔓 GROUP UNLOCK HOYE GESE!\n\n" +
        tag + " lock khule diche! 🎉\n" +
        "Ekhon shobai abar message dite parbe.\n\n" +
        "👤 Author: Ry Samir";

    if (canEdit) {
      try {
        await edit(ctx, body, id);
      } catch (e) {
        await unsend(ctx, id);
        if (caller.id) await send(ctx, { body, mentions: [{ tag, id: caller.id }] });
        else await send(ctx, body);
      }
    } else {
      await unsend(ctx, id);
      if (caller.id) await send(ctx, { body, mentions: [{ tag, id: caller.id }] });
      else await send(ctx, body);
    }
  } catch (err) {
    console.error("[lock2]", err);
    try {
      if (ctx.api && ctx.api.sendMessage) {
        ctx.api.sendMessage("❌ Lock2 error: " + (err && err.message ? err.message : err), ctx.event.threadID);
      }
    } catch (e) {}
  }
}

// Lock thakle admin chara shobar message auto unsend
async function onChat(a, b, c) {
  const ctx = (a && (a.api || a.event || a.message))
    ? { api: a.api, event: a.event || {}, message: a.message, args: a.args || [], usersData: a.usersData, Users: a.Users }
    : { api: a, event: b || {}, message: null, args: c || [] };

  const body = String(ctx.event.body || "").trim().toLowerCase();
  const first = body.split(/\s+/)[0];
  const cmds = ["lock2", "¢lock2", "/lock2", ".lock2", "!lock2", "lockgroup", "¢lockgroup"];
  if (cmds.includes(first)) return handler(a, b, c);

  const threadID = String(ctx.event.threadID || "");
  if (!global.__lock2Threads.has(threadID)) return;

  const senderID = String(ctx.event.senderID || ctx.event.author || ctx.event.userID || "");
  if (!senderID || senderID === botID(ctx)) return;

  const { admin } = await checkAdmin(ctx);
  if (admin) return;

  const msgID = ctx.event.messageID;
  if (msgID && !global.__lock2Unsent.has(msgID)) {
    global.__lock2Unsent.add(msgID);
    setTimeout(() => global.__lock2Unsent.delete(msgID), 60000);
    await unsend(ctx, msgID);
  }
}

module.exports = {
  config: {
    name: "lock2",
    aliases: ["lockgroup", "grouplock"],
    version: "1.1.0",
    author: "Ry Samir",
    credits: "Ry Samir",
    countDown: 5,
    cooldowns: 5,
    role: 0,
    hasPermssion: 0,
    category: "fun",
    commandCategory: "fun",
    description: "Group lock: admin chara shobar message off",
    shortDescription: { en: "Group lock, only admin can message" },
    longDescription: { en: "Lock2 dile admin chara shobar message auto unsend hobe" },
    guide: { en: "{pn}lock2 [on|off]" },
    usages: "lock2 [on|off]",
    dependencies: {},
    usePrefix: true
  },
  onStart: handler,
  run: handler,
  execute: handler,
  onChat: onChat,
  handleEvent: onChat,
  onEvent: onChat
};
