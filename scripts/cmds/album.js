const axios = require("axios");

// ====== EDIT THESE TWO LINES ======
const API_URL = "https://my-album-jabed.vercel.app"; // no trailing slash
const API_KEY = "JABED500";                        // same as ADMIN_KEY on Vercel
// ==================================

const http = axios.create({ baseURL: API_URL, timeout: 120000, headers: { "x-api-key": API_KEY } });
const isUrl = s => /^https?:\/\/\S+$/i.test(s || "");
const isCatbox = s => /^https?:\/\/([\w-]+\.)?catbox\.moe\//i.test(s || "");
const KIND = { video: "video", audio: "audio", photo: "photo", animated_image: "gif", sticker: "sticker", file: "file" };
const errText = e => (e.response && e.response.data && e.response.data.error) || e.message;

// 𝗕𝗼𝗹𝗱 𝗳𝗼𝗻𝘁 like your list design
function bold(s) {
  return String(s).replace(/[A-Za-z0-9]/g, c => {
    const n = c.charCodeAt(0);
    if (n >= 65 && n <= 90) return String.fromCodePoint(0x1d5d4 + n - 65);
    if (n >= 97 && n <= 122) return String.fromCodePoint(0x1d5ee + n - 97);
    return String.fromCodePoint(0x1d7ec + n - 48);
  });
}
async function getStream(url) {
  if (global.utils && typeof global.utils.getStreamFromURL === "function") return global.utils.getStreamFromURL(url);
  const r = await axios.get(url, { responseType: "stream", timeout: 120000 });
  return r.data;
}
const pad2 = n => (n < 10 ? "0" + n : "" + n);

function listText(folders) {
  const lines = folders.map((f, i) => `║ ${f.icon} ${bold(pad2(i + 1))}. ${bold(f.title)} 🐤`);
  return (
    "╔══════════════════════╗\n" +
    `║ 🎵 ${bold("Album Video List")} 🎶\n` +
    "╠══════════════════════╣\n" +
    lines.join("\n") + "\n" +
    "╚══════════════════════╝\n" +
    "🔰 নাম্বার লিখে রিপ্লাই দিন, অথবা লিখুন: album <নাম>"
  );
}

// Get the folder list from the server (tries a few common endpoints)
async function getFolders() {
  let lastErr;
  for (const p of ["/api/folders", "/api/categories", "/api/list"]) {
    try {
      const d = (await http.get(p)).data;
      const arr = Array.isArray(d) ? d : (d.folders || d.categories || d.list || []);
      if (arr.length) {
        return arr.map(f => typeof f === "string"
          ? { id: f, title: f, icon: "📁" }
          : {
              id: f.id || f.name || f.key || f.slug || f.title,
              title: f.title || f.name || f.id,
              icon: f.icon || "📁"
            });
      }
    } catch (e) { lastErr = e; }
  }
  throw new Error(lastErr ? errText(lastErr) : "No folders found");
}

async function sendMedia(message, folder, n) {
  let data;
  try {
    data = (await http.get("/api/album", { params: { type: folder, n } })).data;
  } catch (e) {
    const msg = errText(e);
    return message.reply(`❌ ${msg}\n📂 ফোল্ডার লিস্ট দেখতে লিখুন: album`);
  }
  try {
    const stream = await getStream(data.url);
    return message.reply({
      body: `${data.icon} ${data.title}  •  #${data.number}/${data.total}`,
      attachment: stream
    });
  } catch (e) {
    return message.reply(`⚠️ মিডিয়া পাঠানো যায়নি (লিংক নষ্ট হতে পারে)।\n🔗 ${data.url}\n#${data.number} (${data.title})`);
  }
}

// Upload a file straight to catbox from the bot (no size limit here, the bot is not on Vercel)
async function uploadCatbox(buffer, kind, url) {
  const FormData = require("form-data"); // loaded only when needed, so install never fails if it is missing
  const valid = ["mp4", "mov", "webm", "mkv", "3gp", "mp3", "m4a", "ogg", "wav", "opus", "aac", "gif", "jpg", "jpeg", "png", "webp"];
  let ext = "";
  try { ext = (new URL(url).pathname.split(".").pop() || "").toLowerCase(); } catch (e) {}
  if (!valid.includes(ext)) ext = { video: "mp4", audio: "mp3", gif: "gif", photo: "jpg" }[kind] || "jpg";
  const fd = new FormData();
  fd.append("reqtype", "fileupload");
  fd.append("fileToUpload", buffer, { filename: "media_" + Date.now() + "." + ext });
  const up = await axios.post("https://catbox.moe/user/api.php", fd, {
    headers: fd.getHeaders(), maxBodyLength: Infinity, maxContentLength: Infinity, timeout: 600000
  });
  const link = String(up.data).trim();
  if (!/^https?:\/\//.test(link)) throw new Error("catbox: " + link.slice(0, 100));
  return link;
}

// Save one media. Order: 1) your own storage via the server  2) small direct upload  3) catbox from the bot.
// Catbox links are always saved as they are.
async function saveToServer(folder, att) {
  if (isCatbox(att.url)) {
    const r = await http.post("/api/add", { category: folder, url: att.url, kind: att.kind, fetch: false });
    return Object.assign({ via: "catbox link" }, r.data);
  }
  const errors = [];
  try {
    const r = await http.post("/api/add", { category: folder, url: att.url, kind: att.kind, fetch: true });
    return Object.assign({ via: "own storage" }, r.data);
  } catch (e) { errors.push("storage: " + errText(e)); }

  let buf = null;
  try {
    const dl = await axios.get(att.url, { responseType: "arraybuffer", timeout: 300000, maxContentLength: Infinity });
    buf = Buffer.from(dl.data);
  } catch (e) { errors.push("download: " + errText(e)); }

  if (buf && buf.length <= 4 * 1024 * 1024) {
    try {
      const ext = { video: "mp4", audio: "mp3", gif: "gif", photo: "jpg" }[att.kind] || "bin";
      const r = await http.post("/api/upload", buf, {
        params: { category: folder, name: "media_" + Date.now() + "." + ext },
        headers: { "Content-Type": "application/octet-stream" }, maxBodyLength: Infinity
      });
      return Object.assign({ via: "own storage" }, r.data);
    } catch (e) { errors.push("direct: " + errText(e)); }
  }

  if (buf) {
    try {
      const link = await uploadCatbox(buf, att.kind, att.url);
      const r = await http.post("/api/add", { category: folder, url: link, kind: att.kind, fetch: false });
      return Object.assign({ via: "catbox" }, r.data);
    } catch (e) { errors.push("catbox: " + errText(e)); }
  }
  throw new Error(errors.join(" | "));
}

function isAdmin(uid) {
  const admins = (global.GoatBot && global.GoatBot.config && global.GoatBot.config.adminBot) || [];
  return admins.map(String).includes(String(uid));
}

async function showList(message, event, commandName) {
  let folders;
  try {
    folders = await getFolders();
  } catch (e) {
    return message.reply("❌ ফোল্ডার লিস্ট আনা যায়নি: " + e.message);
  }
  return message.reply(listText(folders), (err, info) => {
    if (err || !info) return;
    if (!global.GoatBot || !global.GoatBot.onReply) return;
    global.GoatBot.onReply.set(info.messageID, {
      commandName,
      messageID: info.messageID,
      author: event.senderID,
      folders
    });
  });
}

async function handleAdd(message, event, args) {
  if (!isAdmin(event.senderID)) return message.reply("⛔ শুধু অ্যাডমিন মিডিয়া অ্যাড করতে পারবে।");
  const folder = args.slice(1).join(" ").trim();
  if (!folder) return message.reply("⚠️ ব্যবহার: মিডিয়ায় রিপ্লাই দিয়ে লিখুন\nalbum add <ফোল্ডার>\nঅথবা: album add <ফোল্ডার> <লিংক>");

  // Collect media: from replied message attachments, or a link in the text
  const items = [];
  const atts = (event.messageReply && event.messageReply.attachments) || [];
  for (const a of atts) {
    const kind = KIND[a.type];
    if (kind && a.url) items.push({ url: a.url, kind });
  }
  if (!items.length) {
    const parts = args.slice(1);
    const link = parts.find(isUrl);
    if (link) {
      const name = parts.filter(p => p !== link).join(" ");
      return addItems(message, name || folder, [{ url: link, kind: /\.(mp3|m4a|ogg|wav|opus|aac)(\?|$)/i.test(link) ? "audio" : /\.gif(\?|$)/i.test(link) ? "gif" : /\.(jpg|jpeg|png|webp)(\?|$)/i.test(link) ? "photo" : "video" }]);
    }
    return message.reply("⚠️ কোনো ভিডিও/ছবি/অডিও পাওয়া যায়নি। মিডিয়ায় রিপ্লাই দিয়ে লিখুন: album add <ফোল্ডার>");
  }
  return addItems(message, folder, items);
}

async function addItems(message, folder, items) {
  let ok = 0;
  const fails = [];
  for (const it of items) {
    try {
      const r = await saveToServer(folder, it);
      ok++;
      if (items.length === 1) {
        return message.reply(`✅ সেভ হয়েছে: ${folder}${r.number ? " • #" + r.number : ""}\n📦 via: ${r.via}`);
      }
    } catch (e) {
      fails.push(e.message);
    }
  }
  let msg = `✅ ${ok}/${items.length} সেভ হয়েছে (${folder})`;
  if (fails.length) msg += "\n❌ " + fails.slice(0, 3).join("\n❌ ");
  return message.reply(msg);
}

module.exports = {
  config: {
    name: "album",
    version: "3.0.0",
    role: 0,
    author: "JABED V",
    countDown: 5,
    category: "media",
    description: "Random video/photo/audio from your album folders",
    guide: {
      en: "{pn} → folder list\n{pn} <folder> → random media\n{pn} <folder> <number> → specific media\n{pn} add <folder> (reply to media) → save media (admin)"
    }
  },

  onStart: async function ({ message, event, args, commandName }) {
    const sub = (args[0] || "").toLowerCase();

    if (sub === "add") return handleAdd(message, event, args);

    if (!args.length) return showList(message, event, commandName);

    let n;
    if (args.length > 1 && /^\d+$/.test(args[args.length - 1])) n = Number(args.pop());
    const folder = args.join(" ");
    return sendMedia(message, folder, n);
  },

  onReply: async function ({ message, event, Reply }) {
    if (event.senderID !== Reply.author) return;
    const num = parseInt((event.body || "").trim(), 10);
    if (!num || num < 1 || num > Reply.folders.length) {
      return message.reply(`⚠️ 1 থেকে ${Reply.folders.length} এর মধ্যে নাম্বার দিন।`);
    }
    return sendMedia(message, Reply.folders[num - 1].id);
  }
};
