// system.js | Author: Ry Samir | Ry Samir er personal system cmd
// Use: ¢system ba shudhu system
const os = require("os");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (!global.__rySystemDone) global.__rySystemDone = new Set();

function upText(sec) {
  sec = Math.floor(sec);
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600);
  const m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return (d ? d + "d " : "") + (h ? h + "h " : "") + (m ? m + "m " : "") + s + "s";
}
function bar(p) {
  const n = Math.max(0, Math.min(10, Math.round(p / 10)));
  return "█".repeat(n) + "░".repeat(10 - n);
}
async function send(ctx, msg) {
  const { api, event, message } = ctx;
  if (message && message.reply) { const i = await message.reply(msg); return i && i.messageID; }
  if (message && message.send) { const i = await message.send(msg); return i && i.messageID; }
  return new Promise((res, rej) => {
    const r = api.sendMessage(msg, event.threadID, (e, i) => e ? rej(e) : res(i && i.messageID), event.messageID);
    if (r && r.then) r.then((i) => res(i && i.messageID)).catch(rej);
  });
}
async function edit(ctx, text, id) {
  const { api, message } = ctx;
  if (!id) throw new Error("no id");
  if (message && message.edit) return message.edit(text, id);
  if (api && api.editMessage) return new Promise((res, rej) => {
    const r = api.editMessage(text, id, (e) => e ? rej(e) : res());
    if (r && r.then) r.then(res).catch(rej);
  });
  throw new Error("edit not supported");
}
async function unsend(ctx, id) {
  try {
    if (ctx.api && ctx.api.unsendMessage) ctx.api.unsendMessage(id, () => {});
    else if (ctx.message && ctx.message.unsend) await ctx.message.unsend(id);
  } catch (e) {}
}
async function callerName(ctx) {
  const id = ctx.event.senderID || ctx.event.author;
  try {
    if (ctx.usersData && ctx.usersData.getName) {
      const n = await ctx.usersData.getName(id);
      if (n) return n;
    }
  } catch (e) {}
  return "Ry Samir";
}
async function handler(a, b, c) {
  const ctx = (a && (a.api || a.event || a.message))
    ? { api: a.api, event: a.event || {}, message: a.message, args: a.args || [], usersData: a.usersData }
    : { api: a, event: b || {}, message: null, args: c || [] };
  const key = ctx.event.messageID;
  if (key && global.__rySystemDone.has(key)) return;
  if (key) { global.__rySystemDone.add(key); setTimeout(() => global.__rySystemDone.delete(key), 15000); }
  try {
    const frames = [
      "👑 RY SYSTEM loading...\n✦ ☆ ☆ ☆ ☆",
      "⚡ RY SYSTEM loading...\n✦ ✦ ☆ ☆ ☆",
      "🔥 RY SYSTEM loading...\n✦ ✦ ✦ ☆ ☆",
      "💎 RY SYSTEM ready!\n✦ ✦ ✦ ✦ ✦"
    ];
    const start = Date.now();
    let id = await send(ctx, frames[0]);
    const ping = Date.now() - start;
    let canEdit = true;
    for (let i = 1; i < frames.length && canEdit; i++) {
      await sleep(550);
      try { await edit(ctx, frames[i], id); } catch (e) { canEdit = false; }
    }
    await sleep(350);
    const name = await callerName(ctx);
    const total = os.totalmem() / 1024 / 1024;
    const free = os.freemem() / 1024 / 1024;
    const usedPct = Math.round((total - free) / total * 100);
    const botRam = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
    const cpu = (os.cpus()[0] || {}).model || "Unknown";
    const time = new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" });
    const body =
      "👑👑👑👑👑👑👑\n" +
      "💎 RY SYSTEM 💎\n" +
      "👑 『 " + name + " 』\n\n" +
      "🟢 Status: Online\n" +
      "⏰ Bot Uptime: " + upText(process.uptime()) + "\n" +
      "⚡ Ping: " + ping + "ms\n" +
      "🧠 Bot RAM: " + botRam + " MB\n" +
      "💾 Server RAM: " + usedPct + "% used\n" + bar(usedPct) + "\n" +
      "🖥️ CPU: " + cpu.trim().slice(0, 40) + " (" + os.cpus().length + " core)\n" +
      "🐧 Platform: " + os.platform() + " " + os.arch() + "\n" +
      "🟢 Node: " + process.version + "\n" +
      "🕐 Time: " + time + "\n" +
      "👑👑👑👑👑👑👑\n" +
      "👑 Owner: Ry Samir";
    if (canEdit) {
      try { await edit(ctx, body, id); return; } catch (e) {}
    }
    await unsend(ctx, id);
    await send(ctx, body);
  } catch (err) {
    try { await send(ctx, "❌ System error: " + (err && err.message ? err.message : err)); } catch (e) {}
  }
}
async function onChat(a, b, c) {
  const ev = (a && a.event) ? a.event : (b || {});
  const first = String(ev.body || "").trim().toLowerCase().split(/\s+/)[0];
  if (["system", "¢system", "rysystem", "¢rysystem", "sys", "¢sys"].includes(first)) return handler(a, b, c);
}
module.exports = {
  config: {
    name: "system", aliases: ["rysystem", "sys"], version: "1.0.1",
    author: "Ry Samir", credits: "Ry Samir", countDown: 5, cooldowns: 5,
    role: 0, hasPermssion: 0, category: "system", commandCategory: "system",
    description: "Ry Samir personal system info",
    shortDescription: { en: "Personal system info" },
    guide: { en: "{pn}system" }, usages: "system", usePrefix: true
  },
  onStart: handler, run: handler, execute: handler,
  onChat: onChat, handleEvent: onChat, onEvent: onChat
};
