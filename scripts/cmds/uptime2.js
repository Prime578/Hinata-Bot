// uptime2.js | Author: Ry Samir | All Messenger fork compatible
// Prefix diyeo cholbe (¢uptime2), prefix charao cholbe (uptime2)
const os = require("os");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Ek message e jate 2 bar na chole
if (!global.__uptime2Done) global.__uptime2Done = new Set();

function uptimeText() {
  let s = Math.floor(process.uptime());
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  s = s % 60;
  return (d ? d + "d " : "") + (h ? h + "h " : "") + (m ? m + "m " : "") + s + "s";
}

async function send(ctx, text) {
  const { api, event, message } = ctx;
  if (message && message.reply) {
    const info = await message.reply(text);
    return info && info.messageID;
  }
  if (message && message.send) {
    const info = await message.send(text);
    return info && info.messageID;
  }
  return new Promise((resolve, reject) => {
    const ret = api.sendMessage(text, event.threadID, (err, info) => {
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
    if (ctx.message && ctx.message.unsend) await ctx.message.unsend(id);
    else if (ctx.api && ctx.api.unsendMessage) ctx.api.unsendMessage(id, () => {});
  } catch (e) {}
}

async function core(ctx) {
  const frames = [
    "🌙 UPTIME 2 loading...\n✦ ☆ ☆ ☆ ☆",
    "⭐ UPTIME 2 loading...\n✦ ✦ ☆ ☆ ☆",
    "💫 UPTIME 2 loading...\n✦ ✦ ✦ ☆ ☆",
    "🔥 UPTIME 2 loading...\n✦ ✦ ✦ ✦ ☆",
    "👑 UPTIME 2 ready!\n✦ ✦ ✦ ✦ ✦"
  ];

  const start = Date.now();
  let id = await send(ctx, frames[0]);
  const ping = Date.now() - start;

  // Edit kaj korle ek message-ei animation cholbe.
  // Edit fail hole loading message ta rekhe dibe, bar bar delete korbe na.
  let editWorks = true;
  for (let i = 1; i < frames.length; i++) {
    await sleep(650);
    if (!editWorks) continue;
    try {
      await edit(ctx, frames[i], id);
    } catch (e) {
      editWorks = false;
    }
  }

  await sleep(500);
  const ram = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
  const total = (os.totalmem() / 1024 / 1024).toFixed(0);
  const finalText =
    "╭─━━━━━━━━━━━━─╮\n" +
    "   👑 UPTIME 2 👑\n" +
    "╰─━━━━━━━━━━━━─╯\n\n" +
    "⏰ Online ache : " + uptimeText() + "\n" +
    "💚 Status      : Active\n" +
    "🚀 Speed       : " + ping + " ms\n" +
    "🧠 RAM use     : " + ram + " MB / " + total + " MB\n" +
    "🖥️ System      : " + os.platform() + " (" + os.arch() + ")\n" +
    "📦 Node.js     : " + process.version + "\n\n" +
    "✦ ✦ ✦ ✦ ✦ ✦ ✦ ✦\n" +
    "🔥 Bot ekdom fresh ache!\n" +
    "👤 Author: Ry Samir";

  if (editWorks) {
    try {
      await edit(ctx, finalText, id);
      return;
    } catch (e) {}
  }
  // Shudhu 1 bar delete kore final answer dibe
  await unsend(ctx, id);
  await send(ctx, finalText);
}

async function handler(a, b, c) {
  const ctx = (a && (a.api || a.event || a.message))
    ? { api: a.api, event: a.event || {}, message: a.message }
    : { api: a, event: b || {}, message: null };

  const key = ctx.event.messageID || (ctx.event.threadID + ":" + ctx.event.timestamp);
  if (key && global.__uptime2Done.has(key)) return;
  if (key) {
    global.__uptime2Done.add(key);
    setTimeout(() => global.__uptime2Done.delete(key), 15000);
  }

  try {
    await core(ctx);
  } catch (err) {
    console.error("[uptime2]", err);
    try {
      if (ctx.api && ctx.api.sendMessage) {
        ctx.api.sendMessage(
          "❌ Uptime2 error: " + (err && err.message ? err.message : err),
          ctx.event.threadID
        );
      }
    } catch (e) {}
  }
}

// Prefix chara "uptime2" likhleo jate chole
async function onChat(a, b, c) {
  const event = (a && a.event) || b || {};
  const body = String(event.body || "").trim().toLowerCase();
  const ok = ["uptime2", "¢uptime2", "/uptime2", ".uptime2", "!uptime2", "up2", "¢up2"];
  if (ok.includes(body)) return handler(a, b, c);
}

module.exports = {
  config: {
    name: "uptime2",
    aliases: ["up2", "runtime2", "online2"],
    version: "2.1.0",
    author: "Ry Samir",
    credits: "Ry Samir",
    countDown: 5,
    cooldowns: 5,
    role: 0,
    hasPermssion: 0,
    category: "system",
    commandCategory: "system",
    description: "Show bot uptime with animation",
    shortDescription: { en: "Show bot uptime with animation" },
    longDescription: { en: "Animation shoho bot uptime dekhay" },
    guide: { en: "{pn}uptime2" },
    usages: "uptime2",
    dependencies: {},
    usePrefix: true
  },
  onStart: handler,
  run: handler,
  execute: handler,
  onChat: onChat,
  handleEvent: onChat
};
