// ytb.js | Author: Ry Samir | MahMUD fork YouTube cmd
// Use: ¢ytb <ganer nam> (5 ta list, number choose) | ¢ytb mp3 <nam/link> | ¢ytb mp4 <nam/link>
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
if (!global.__ytbDone) global.__ytbDone = new Set();
if (!global.__ytbChoice) global.__ytbChoice = new Map();
if (!global.__ytbPickDone) global.__ytbPickDone = new Set();

async function send(ctx, msg) {
  const { api, event, message } = ctx;
  if (message && message.reply) { const i = await message.reply(msg); return i && i.messageID; }
  if (message && message.send) { const i = await message.send(msg); return i && i.messageID; }
  return new Promise((res, rej) => {
    const r = api.sendMessage(msg, event.threadID, (e, i) => e ? rej(e) : res(i && i.messageID), event.messageID);
    if (r && r.then) r.then((i) => res(i && i.messageID)).catch(rej);
  });
}
async function unsend(ctx, id) {
  try {
    if (ctx.api && ctx.api.unsendMessage) ctx.api.unsendMessage(id, () => {});
    else if (ctx.message && ctx.message.unsend) await ctx.message.unsend(id);
  } catch (e) {}
}
function videoId(text) {
  const m = String(text).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/);
  return m ? m[1] : null;
}
async function searchYT(query, limit) {
  const url = "https://www.youtube.com/results?search_query=" + encodeURIComponent(query);
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "en-US" } });
  const html = await res.text();
  const out = [];
  const seen = new Set();
  const marker = "var ytInitialData = ";
  const start = html.indexOf(marker);
  if (start !== -1) {
    try {
      const jsonText = html.slice(start + marker.length, html.indexOf(";</script>", start));
      const data = JSON.parse(jsonText);
      let budget = 6000;
      const walk = (node) => {
        if (!node || typeof node !== "object" || out.length >= (limit || 5) || budget-- <= 0) return;
        if (node.videoRenderer && node.videoRenderer.videoId) {
          const v = node.videoRenderer;
          const title = v.title && v.title.runs && v.title.runs.map((r) => r.text).join("");
          if (title && !seen.has(v.videoId)) {
            seen.add(v.videoId);
            out.push({ id: v.videoId, title, link: "https://youtu.be/" + v.videoId });
          }
        }
        for (const k in node) walk(node[k]);
      };
      walk(data);
    } catch (e) {}
  }
  if (!out.length) {
    const re = /"videoId":"([\w-]{11})"/g;
    let m;
    while ((m = re.exec(html)) && out.length < (limit || 5)) {
      if (!seen.has(m[1])) { seen.add(m[1]); out.push({ id: m[1], title: "YouTube Video", link: "https://youtu.be/" + m[1] }); }
    }
  }
  return out;
}
function pruneCache(dir) {
  try {
    const files = fs.readdirSync(dir)
      .filter((f) => f.startsWith("ytb-"))
      .map((f) => { const fp = path.join(dir, f); return { fp, t: fs.statSync(fp).mtimeMs }; })
      .sort((a, b) => b.t - a.t);
    files.forEach((f, i) => {
      if (i >= 8 || Date.now() - f.t > 86400000) try { fs.unlinkSync(f.fp); } catch (e) {}
    });
  } catch (e) {}
}
function run(cmd, args, timeout) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: timeout || 120000 }, (err, stdout) => resolve(err ? null : stdout));
  });
}
async function download(id, type) {
  const dir = path.join(__dirname, "cache");
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, "ytb-" + id + "." + (type === "mp3" ? "mp3" : "mp4"));
  if (fs.existsSync(out) && fs.statSync(out).size > 0) return out;
  pruneCache(dir);
  if (global.__ytbDownloading) return "BUSY";
  global.__ytbDownloading = true;
  try { return await downloadInner(id, type, out); }
  finally { global.__ytbDownloading = false; }
}
async function downloadInner(id, type, out) {
  const args = type === "mp3"
    ? ["--js-runtimes", "node", "-x", "--audio-format", "mp3", "--audio-quality", "5", "--max-filesize", "20M", "-o", out, "https://youtu.be/" + id]
    : ["--js-runtimes", "node", "-f", "18/best[height<=360][ext=mp4]/best[ext=mp4]", "--max-filesize", "20M", "-o", out, "https://youtu.be/" + id];
  let ok = await run("yt-dlp", args);
  if (ok === null) ok = await run(path.join(__dirname, "yt-dlp"), args);
  if (ok === null) ok = await run("python3", ["-m", "yt_dlp"].concat(args));
  if (ok !== null && fs.existsSync(out) && fs.statSync(out).size > 0) return out;
  // ytdl-core thakle oita diye
  for (const name of ["@distube/ytdl-core", "ytdl-core"]) {
    try {
      const ytdl = require(name);
      const stream = ytdl("https://youtu.be/" + id, type === "mp3"
        ? { filter: "audioonly", quality: "highestaudio" }
        : { filter: (f) => f.container === "mp4" && f.hasVideo && f.hasAudio && (f.height || 0) <= 480, quality: "highest" });
      await new Promise((res, rej) => {
        const ws = fs.createWriteStream(out);
        stream.pipe(ws);
        ws.on("finish", res); ws.on("error", rej); stream.on("error", rej);
      });
      if (fs.existsSync(out) && fs.statSync(out).size > 0 && fs.statSync(out).size <= 25 * 1024 * 1024) return out;
    } catch (e) {}
  }
  return null;
}
async function handler(a, b, c) {
  const ctx = (a && (a.api || a.event || a.message))
    ? { api: a.api, event: a.event || {}, message: a.message, args: a.args || [] }
    : { api: a, event: b || {}, message: null, args: c || [] };
  const key = ctx.event.messageID;
  if (key && global.__ytbDone.has(key)) return;
  if (key) { global.__ytbDone.add(key); setTimeout(() => global.__ytbDone.delete(key), 20000); }
  let loading = null;
  try {
    let args = (ctx.args || []).slice();
    if (!args.length && ctx.event.body) {
      args = String(ctx.event.body).trim().split(/\s+/).slice(1);
    }
    if (!args.length) {
      return send(ctx, "▶️ YouTube cmd\n¢ytb <ganer nam>\n¢ytb -s <nam> — top 5 result\n¢ytb mp3 <nam/link> — audio\n¢ytb mp4 <nam/link> — video");
    }
    let mode = "play";
    if (["-s", "search"].includes(args[0].toLowerCase())) { mode = "search"; args.shift(); }
    else if (["mp3", "audio", "song"].includes(args[0].toLowerCase())) { mode = "mp3"; args.shift(); }
    else if (["mp4", "video", "dl"].includes(args[0].toLowerCase())) { mode = "mp4"; args.shift(); }
    const query = args.join(" ").trim();
    if (!query) return send(ctx, "▶️ Ganer nam ba YouTube link dao janu");
    loading = await send(ctx, "▶️ YouTube-e khujchi...");
    let id = videoId(query);
    let title = null;
    if (!id) {
      const results = await searchYT(query, 5);
      if (!results.length) { await unsend(ctx, loading); return send(ctx, "❌ Kichu pawa jay nai, onno nam diye try koro"); }
      if (mode === "play" || mode === "search") {
        await unsend(ctx, loading);
        const lines = results.map((r, i) => (i + 1) + ". " + r.title);
        const msgId = await send(ctx, "▶️ 5 ta video paisi, konta niba number reply dao (1-5):\n\n" + lines.join("\n\n"));
        const choice = { results, senderID: String(ctx.event.senderID || ""), at: Date.now() };
        global.__ytbChoice.set(String(ctx.event.threadID) + ":" + choice.senderID, choice);
        if (msgId && global.GoatBot && global.GoatBot.onReply) {
          global.GoatBot.onReply.set(msgId, { commandName: "ytb", type: "choice", messageID: msgId, author: ctx.event.senderID, results });
        }
        return msgId;
      }
      id = results[0].id;
      title = results[0].title;
    }
    const file = await download(id, mode);
    await unsend(ctx, loading);
    if (file === "BUSY") return send(ctx, "Ekta video download cholche janu, ektu wait kore abar try koro");
    if (!file) {
      return send(ctx, "❌ Video download holo na janu. Bot server-e ekbar yt-dlp install korte hobe (pip install yt-dlp).\n🔗 https://youtu.be/" + id);
    }
    return send(ctx, { body: "▶️ " + (title || "YouTube") + " (" + mode + ")", attachment: fs.createReadStream(file) });
  } catch (err) {
    if (loading) await unsend(ctx, loading);
    try { await send(ctx, "❌ YTB error: " + (err && err.message ? err.message : err)); } catch (e) {}
  }
}
async function choose(ctx, results, num) {
  const mid = ctx.event && ctx.event.messageID;
  if (mid && global.__ytbPickDone.has(mid)) return;
  if (mid) { global.__ytbPickDone.add(mid); setTimeout(() => global.__ytbPickDone.delete(mid), 60000); }
  const pick = results[num - 1];
  if (!pick) return send(ctx, "❌ 1-5 er moddhe number dao janu");
  const loading = await send(ctx, "▶️ Video download hocche: " + pick.title);
  const file = await download(pick.id, "mp4");
  await unsend(ctx, loading);
  if (file === "BUSY") return send(ctx, "Ekta video download cholche janu, ektu wait kore abar number dao");
  if (!file) return send(ctx, "❌ Video download holo na janu. Bot server-e ekbar yt-dlp install korte hobe (pip install yt-dlp).\n🔗 " + pick.link);
  return send(ctx, { body: "▶️ " + pick.title, attachment: fs.createReadStream(file) });
}
async function onReply(a, b, c) {
  const ctx = (a && (a.api || a.event || a.message))
    ? { api: a.api, event: a.event || {}, message: a.message, args: a.args || [] }
    : { api: a, event: b || {}, message: null, args: c || [] };
  const num = parseInt(String(ctx.event.body || "").trim(), 10);
  const results = (a && a.Reply && a.Reply.results) || (a && a.reply && a.reply.results) || [];
  if (num >= 1 && num <= 5 && results.length) return choose(ctx, results, num);
}
async function onChat(a, b, c) {
  const ev = (a && a.event) ? a.event : (b || {});
  const body = String(ev.body || "").trim();
  const first = body.toLowerCase().split(/\s+/)[0];
  if (["ytb", "¢ytb", "youtube", "¢youtube", "yt", "¢yt"].includes(first)) return handler(a, b, c);
  const num = parseInt(body, 10);
  if (/^[1-5]$/.test(body)) {
    const key = String(ev.threadID) + ":" + String(ev.senderID || "");
    const choice = global.__ytbChoice.get(key);
    if (choice && Date.now() - choice.at < 180000) {
      // choice 3 min thakbe, onno number-o choose kora jabe
      const ctx = (a && (a.api || a.event || a.message))
        ? { api: a.api, event: ev, message: a.message, args: [] }
        : { api: a, event: ev, message: null, args: [] };
      return choose(ctx, choice.results, num);
    }
  }
}
module.exports = {
  config: {
    name: "ytb", aliases: ["youtube", "yt"], version: "2.2.0",
    author: "Ry Samir", credits: "Ry Samir", countDown: 5, cooldowns: 5,
    role: 0, hasPermssion: 0, category: "media", commandCategory: "media",
    description: "YouTube search, mp3, mp4",
    shortDescription: { en: "YouTube search and download" },
    guide: { en: "{pn}ytb [mp3|mp4|-s] <nam/link>" }, usages: "ytb [mp3|mp4] <nam>", usePrefix: true
  },
  onStart: handler, run: handler, execute: handler,
  onChat: onChat, handleEvent: onChat, onEvent: onChat, onReply: onReply
};
