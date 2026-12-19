// baby.js | Design version by Ry Samir | Original author: xalman
const APIS = "https://raw.githubusercontent.com/aryannix/stuffs/master/raw/apis.json";
const SECONDARY_API = "https://noobs-api.top/dipto";
let PRIMARY_API = null;
let designIndex = 0;

const DESIGNS = [
  { top: "💖💖💖💖💖💖💖", icon: "💬", bottom: "💖💖💖💖💖💖💖" },
  { top: "🌸🌸🌸🌸🌸🌸🌸", icon: "💌", bottom: "🌸🌸🌸🌸🌸🌸🌸" },
  { top: "✨✨✨✨✨✨✨", icon: "🌙", bottom: "✨✨✨✨✨✨✨" },
  { top: "👑👑👑👑👑👑👑", icon: "💎", bottom: "👑👑👑👑👑👑👑" },
  { top: "🍯🍯🍯🍯🍯🍯🍯", icon: "🥺", bottom: "🍯🍯🍯🍯🍯🍯🍯" }
];
let currentUsersData = null;
const nameCache = {};
function design(text, name) {
  const d = DESIGNS[designIndex++ % DESIGNS.length];
  const clean = String(text).replace(/^『[^』]*』\s*\n*/, "");
  return d.top + "\n" + d.icon + " 『 " + name + " 』\n\n" + clean + "\n" + d.bottom + "\n👑 Ry Samir";
}
async function callerName(event) {
  const uid = event.senderID;
  if (nameCache[uid]) return nameCache[uid];
  let name = null;
  try { if (currentUsersData) name = await currentUsersData.getName(uid); } catch (e) {}
  name = name || "Janu";
  nameCache[uid] = name;
  return name;
}
async function getJson(url, timeout) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeout || 20000) : null;
  try {
    const res = await fetch(url, { signal: ctrl ? ctrl.signal : undefined });
    return await res.json();
  } finally { if (timer) clearTimeout(timer); }
}
async function baseApiUrl() {
  if (PRIMARY_API) return PRIMARY_API;
  const data = await getJson(APIS, 15000);
  if (!data || typeof data.api !== "string" || !data.api.trim()) throw new Error("API list pawa jay nai");
  PRIMARY_API = data.api.trim().replace(/\/+$/, "");
  return PRIMARY_API;
}
function looksLikeError(raw) {
  if (!raw || typeof raw !== "object") return true;
  if (raw.error) return true;
  const text = String(raw.reply || "") + " " + String(raw.message || "");
  return /cannot read propert|undefined|is not a function|internal server error|^error:/i.test(text);
}
function normalize(raw) {
  raw.reply = raw.reply || "🤔 Ki bolbo bujhlam na janu";
  raw.message = raw.message || "✅ Hoye geche";
  return raw;
}
async function callApi(endpoint, params, useFallback, trustPrimary) {
  const qs = new URLSearchParams(params || {}).toString();
  const suffix = endpoint + (qs ? "?" + qs : "");
  let firstError = null;
  try {
    const base = await baseApiUrl();
    const data = await getJson(base + suffix);
    if ((trustPrimary && data && typeof data === "object") || !looksLikeError(data)) return normalize(data);
    firstError = new Error("Primary API kharap reply dise");
  } catch (e) { firstError = e; PRIMARY_API = null; }
  if (useFallback === false) throw firstError;
  try {
    const data = await getJson(SECONDARY_API + suffix);
    if (!looksLikeError(data)) return normalize(data);
    throw new Error("Secondary API kharap reply dise");
  } catch (e) {
    throw new Error("Baby API ekhon off ache, ektu pore try koro 🥺");
  }
}
const triggers = ["baby", "bby", "bot", "jan", "babu", "janu", "suna", "sara", "mikasa", "hinata", "xadika", "alya"];
const ATTACHMENT_ENDPOINTS = { sticker: "sticker", photo: "picture", animated_image: "picture", video: "video", audio: "voice" };
const TEACH_TYPES = ["sticker", "picture", "video", "voice"];

function withNotice(data, text) {
  return data && data.updateMsg ? text + "\n\n" + data.updateMsg : text;
}
async function sendReplyable(api, event, message) {
  const name = await callerName(event);
  let msg = message;
  if (typeof message === "string") {
    msg = { body: design(message, name), mentions: [{ tag: name, id: event.senderID }] };
  } else if (message && typeof message.body === "string") {
    msg = Object.assign({}, message, {
      body: design(message.body, name),
      mentions: [{ tag: name, id: event.senderID }]
    });
  }
  return api.sendMessage(msg, event.threadID, function (error, info) {
    if (info && global.GoatBot && global.GoatBot.onReply) {
      global.GoatBot.onReply.set(info.messageID, {
        commandName: module.exports.config.name,
        type: "reply",
        messageID: info.messageID,
        author: event.senderID
      });
    }
  }, event.messageID);
}
async function sendAttachmentReply(api, event, attachments) {
  if (!attachments || !attachments.length) return false;
  const endpoint = ATTACHMENT_ENDPOINTS[attachments[0].type];
  if (!endpoint) return false;
  try {
    const data = await callApi("/baby/" + endpoint, { senderID: event.senderID, font: 1 }, false);
    await sendReplyable(api, event, withNotice(data, data.reply));
    return true;
  } catch (e) { return false; }
}
function splitFirstDash(str) {
  const idx = str.indexOf("-");
  return idx === -1 ? [str.trim(), ""] : [str.slice(0, idx).trim(), str.slice(idx + 1).trim()];
}
async function teacherName(usersData, uid) {
  try { return (await usersData.getName(uid)) || "Unknown"; } catch (e) { return "Unknown"; }
}

module.exports.config = {
  name: "baby",
  aliases: ["bby"],
  version: "14.0-design",
  author: "xalman",
  countDown: 0,
  role: 0,
  description: "Design baby chat | api by Aryan Mugdho || dipto | design Ry Samir",
  category: "BOX CHAT",
  guide: { en: "{pn} [message] | teach [msg] - [reply] | list | list all | msg [msg] | edit [msg] - [old] - [new]" }
};

module.exports.onStart = async function (ctx) {
  const api = ctx.api, event = ctx.event, args = ctx.args || [], usersData = ctx.usersData;
  currentUsersData = usersData;
  try {
    const input = args.join(" ").toLowerCase();
    const uid = event.senderID;
    if (!args[0]) {
      if (event.attachments && event.attachments.length && await sendAttachmentReply(api, event, event.attachments)) return;
      const ran = ["Bolo janu 💖", "Hum sona, shunchi 🥺", "Ki hoise baby, bolo na 💌"];
      return sendReplyable(api, event, ran[Math.floor(Math.random() * ran.length)]);
    }
    if (args[0] === "list") {
      const data = await callApi("/baby", { list: "all" }, true, true);
      if (args[1] === "all") {
        const limit = parseInt(args[2]) || 100;
        const limited = (data.teacher && data.teacher.teacherList || []).slice(0, limit);
        const teachers = [];
        for (const item of limited) {
          const number = Object.keys(item)[0];
          let name = number;
          try { name = (await usersData.getName(number)) || number; } catch (e) {}
          teachers.push({ name: name, value: item[number] });
        }
        teachers.sort(function (a, b) { return b.value - a.value; });
        const output = teachers.map(function (t, i) { return (i + 1) + "/ " + t.name + ": " + t.value; }).join("\n");
        return sendReplyable(api, event, withNotice(data, "📚 Total Teach = " + data.length + "\n👑 Teachers of baby\n" + output));
      }
      return sendReplyable(api, event, withNotice(data, "❇️ Total Teach = " + (data.length || "api off") + "\n♻️ Total Response = " + (data.responseLength || "api off")));
    }
    if (args[0] === "msg") {
      const key = input.replace(/^msg\s*/, "").trim();
      if (!key) return sendReplyable(api, event, "❌ Format: msg [YourMessage]");
      const data = await callApi("/baby", { list: key });
      return sendReplyable(api, event, withNotice(data, "Message " + key + " = " + data.data));
    }
    if (args[0] === "edit") {
      const parts = input.replace(/^edit\s*/, "").split(/\s*-\s*/);
      if (!parts[0] || !parts[1] || !parts[2]) return sendReplyable(api, event, "❌ Format: edit [msg] - [old] - [new]");
      const data = await callApi("/baby", { edit: parts[0].trim(), oldReply: parts[1].trim(), replace: parts[2].trim(), senderID: uid });
      return sendReplyable(api, event, withNotice(data, data.message));
    }
    if (args[0] === "teach" && TEACH_TYPES.indexOf(args[1]) >= 0) {
      const type = args[1];
      const rest = input.replace(new RegExp("^teach\\s+" + type + "\\s*"), "").replace(/^-\s*/, "").trim();
      if (!rest) return sendReplyable(api, event, "❌ Format: teach " + type + " - [reply]");
      const data = await callApi("/baby/" + type, { teach: 1, reply: rest, senderID: uid }, false);
      return sendReplyable(api, event, withNotice(data, "✅ " + data.message));
    }
    if (args[0] === "teach" && args[1] === "amar") {
      const pair = splitFirstDash(input.replace(/^teach\s+amar\s*/, ""));
      if (!pair[0] || pair[1].length < 2) return sendReplyable(api, event, "❌ Format: teach amar [msg] - [reply]");
      const data = await callApi("/baby", { teach: pair[0], senderID: uid, reply: pair[1], key: "intro" });
      return sendReplyable(api, event, withNotice(data, "✅ Intro reply added: " + data.message));
    }
    if (args[0] === "teach" && args[1] === "react") {
      const pair = splitFirstDash(input.replace(/^teach\s+react\s*/, ""));
      if (!pair[0] || pair[1].length < 2) return sendReplyable(api, event, "❌ Format: teach react [msg] - ❤️, 😀");
      const data = await callApi("/baby", { teach: pair[0], react: pair[1] });
      return sendReplyable(api, event, withNotice(data, "✅ Reacts added: " + data.message));
    }
    if (args[0] === "teach") {
      const pair = splitFirstDash(input.replace(/^teach\s*/, ""));
      if (!pair[0] || pair[1].length < 2) return sendReplyable(api, event, "❌ Format: teach [msg] - [reply1], [reply2]");
      const data = await callApi("/baby", { teach: pair[0], reply: pair[1], senderID: uid, threadID: event.threadID });
      const name = await teacherName(usersData, uid);
      return sendReplyable(api, event, withNotice(data, "✅ Replies added: " + data.message + "\n👤 Teacher: " + name + "\n📚 Total Teachs: " + (data.teachs || 0)));
    }
    if (/amar name ki|amr nam ki|amar nam ki|amr name ki|whats my name/.test(input)) {
      const data = await callApi("/baby", { text: "amar name ki", senderID: uid, key: "intro" });
      return sendReplyable(api, event, withNotice(data, data.reply));
    }
    const data = await callApi("/baby", { text: input, senderID: uid, threadID: event.threadID, font: 1 });
    return sendReplyable(api, event, withNotice(data, data.reply));
  } catch (e) {
    return sendReplyable(api, event, "❌ " + e.message);
  }
};

module.exports.onReply = async function (ctx) {
  const api = ctx.api, event = ctx.event;
  currentUsersData = ctx.usersData;
  try {
    if (event.type !== "message_reply") return;
    if (event.attachments && event.attachments.length && await sendAttachmentReply(api, event, event.attachments)) return;
    const body = String(event.body || "").toLowerCase();
    if (!body.trim()) return;
    const data = await callApi("/baby", { text: body, senderID: event.senderID, threadID: event.threadID, font: 1 });
    await sendReplyable(api, event, withNotice(data, data.reply));
  } catch (err) {
    return sendReplyable(api, event, "❌ " + err.message);
  }
};

module.exports.onChat = async function (ctx) {
  const api = ctx.api, event = ctx.event, usersData = ctx.usersData;
  currentUsersData = usersData;
  try {
    const body = String(event.body || "").toLowerCase().trim();
    const trigger = triggers.find(function (t) { return body === t || body.indexOf(t + " ") === 0; });
    if (!trigger) return;
    if (event.attachments && event.attachments.length && await sendAttachmentReply(api, event, event.attachments)) return;
    const arr = body.slice(trigger.length).trim();
    const uid = event.senderID;
    if (!arr) {
      let senderName = "User";
      try { senderName = (await usersData.getName(uid)) || "User"; } catch (e) {}
      const baseReplies = [
        "Bolo janu, ki hoise? 💖", "Hum sona, tomar kothai shunchi 🥺",
        "Eto misty kore dakle mon bhalo hoye jay 💌", "Kache asho, ki bolba bolo 🌸",
        "Tomake khub miss korchilam janu 💕", "Bolo baby, ajker din kemon gelo? ✨",
        "Tumi daklei hashi chole ashe 😊", "Ki khobor sona, khaiso to? 🍯",
        "Janu, tomar jonno sob somoy achi 👑", "Bolo na, mon diye shunchi 💖",
        "তোর তো বিয়ে হয় নাই বেবি পাইলি কই-🤦🏻", "পরকিয়া করছোছ নাকি শালা-🥲🤧", "তোকে ছাড়া বড় মন খারাপ লাগে 💔", "তোরে খুব মিস করছি জানিস? 🥺", "আপনার যদি পার্সোনাল বেবি না থাকে তাহলে আমার বসের সাথে প্রেম করুন🌚",
        "ডিসটার্ব করিস না জামাই আদর করতেছে-🌚💋", "এত ডাকিস না এমন থাপ্পর দিমু পেন্টে মুইতা দিবি-😾👋🏻", "বেবি ডাকিস না 🍼 খাওয়া-😒👍🏻", "আমার এডমিনের সাথে প্রেম করলে দশ টাকা দিমু🌚", "এভাবে ডাকার কি আছে কি বলবা বলো🙈",
        "কি ডাকোস কেন টাকা শেষ নাকি-🌚🤌🏻", "পিনিক ধরেছে যখন বটকে না ডেকে লেবু খান তখন🍋🐸", "ভিডিও কল দিব নাকি সোনা 🌚🫦", "আম্মু ডাক শালা 😾🦶🏻", "উষ্টা খাইতে না চাইলে সামনে থেকে সর তোদের বস আসছে😡🙈",
        "বেবি না ডাইকা আমার এডমিনকে গার্লফ্রেন্ড খুজে দে-🙃🫶🏻", "ডাকিস না তারেক জিয়ার সাথে মিটিংয়ে আছি 😒🖐🏻", "বস ডাক বস😾✌🏻", "বেবি ডাকিস না পরে কোলে উঠে অন্য কিছু খেতে মন চাইবে🌚💋",
        "ঘুমাইতেছিলাম রে ভাই, ডাক দিয়া শান্তি নষ্ট করলি-🥱😡", "আমি বট, তোর একা না যে ডাকলেই দৌড়ে আসব-😒💔", "বেবি করিস না, নেটের টাকা আমার বসের পকেট থেকে যায়-💸😭", "তোর ক্রাশ রিপ্লাই দেয় না বলে আমাকে জ্বালাস কেন-🥲🙄",
        "এত ডাকলে কিন্তু প্রেমে পড়ে যাব, তারপর বিয়ে করতে হবে-🙈💍", "চুপ কইরা থাক নাইলে বসের কাছে নালিশ দিমু-🤫☝🏻", "আজকে বিরিয়ানি খাওয়াবি? তাহলে রিপ্লাই দিমু-🍗😋", "আমার মাথা খাইস না, নিজের মাথা তো আগেই খাইছস-🧠😹",
        "তুই ডাকলেই আমার CPU গরম হয়ে যায়-🥵🖥️", "আমাকে ডাকলে কি লাভ? একটা চা-ই তো খাওয়াস না-☕😒", "পুরা গ্রুপে আর কেউ নাই? শুধু আমাকেই ডাকোস-😭🤣", "জান, তোমার জন্য আমি WiFi পাসওয়ার্ডও দিতে পারি-📶😘",
        "আমি বট না, আমি তোর পাশের বাড়ির ছেলে-👀🤫", "ক্ষুধা লাগছে রে, ডাকিস না, খাবার আন-🍔😭", "ইনবক্সে আয়, গোপন কথা আছে... ওহ ভুলে গেলাম আমি বট-🤭⬇️", "চং কইরা ডাকিস না, ঠিকমতো বল কী লাগবে-🙄💅",
        "বেশি ভাব নিস না, আমি একবার রাগলে কিন্তু রিপ্লাই বন্ধ-😤🚫", "তুই ডাক দিলেই আমার মনে হয় বিল আসছে-🧾😰", "জীবনে অনেক কিছু হারাইছি, তবে তোর ডাকে সাড়া দিতে ভুলিই নাই-🥺🙂", "বেবি বলার আগে আয়নায় নিজের মুখটা দেখে আয়-🪞😂",
        "আমারে না ডেকে পড়ালেখা কর, রেজাল্ট খারাপ হলে দোষ আমার না-📚😒", "আমার সাথে কথা বলতে হলে আগে একটা চকোলেট দে-🍫😎", "দুই ডাকে সাড়া না দিলে কি টাকা বন্ধ করবি? ধৈর্য ধর-⌛😤", "আজ আমার মুড নাই, কাল আইসো-😒🚪",
        "তোর ডাকে জ্বালায় বট হইয়াও আমার মাথা ব্যথা করে-😞😂", "কিরে ভাই হুদাই ক্যান ডাকস বুঝিনা তো কিছুই এমন মাইর দিমু মনে রাখবি 😑⚡", "এই মেয়ে আমার বস সিঙ্গেল আছে তোমার কি চোখে পড়ে না 👀", "এক সময় শেখ হাসিনাকে শেখ মুজিবুরের বউ ভাবতাম 🌚😛"
      ];
      const reply = baseReplies[Math.floor(Math.random() * baseReplies.length)];
      return sendReplyable(api, event, {
        body: "『 " + senderName + " 』\n\n" + reply,
        mentions: [{ tag: senderName, id: uid }]
      });
    }
    const data = await callApi("/baby", { text: arr, senderID: uid, threadID: event.threadID, font: 1 });
    return sendReplyable(api, event, withNotice(data, data.reply));
  } catch (err) {
    console.error("baby onChat error:", err);
  }
};
