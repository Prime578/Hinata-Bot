"use strict";

const fs = require("fs-extra");
const path = require("path");

const DATA_PATH = path.join(__dirname, "cache", "enemy_list.json");

function loadEnemies() {
  try {
    fs.ensureDirSync(path.dirname(DATA_PATH));
    if (!fs.existsSync(DATA_PATH)) {
      fs.writeJsonSync(DATA_PATH, []);
    }
    const data = fs.readJsonSync(DATA_PATH);
    return Array.isArray(data) ? data.map(String) : [];
  } catch {
    return [];
  }
}

function saveEnemies(list) {
  fs.ensureDirSync(path.dirname(DATA_PATH));
  fs.writeJsonSync(DATA_PATH, [...new Set(list.map(String))], { spaces: 2 });
}

const roasts = [
  "😈 চুপ থাক শত্রু! বট এডমিনের লিস্টে তোর নাম আছে!",
  "🚫 তোর কথা বলার পারমিশন নাই, চুপচাপ বসে থাক!",
  "🤡 আবার আসছে বকবক করতে! ভাগ এখান থেকে!",
  "⚠️ বট এডমিনের দুশমন ডিটেক্টেড! মুখ বন্ধ রাখ!",
  "🔥 তোর মেসেজের কোনো দাম নাই এখানে, সাইডে যা!"
];

module.exports = {
  config: {
    name: "enemy",
    aliases: ["shatru", "opps"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 2, // Only Bot Admin / Owner
    description: {
      bn: "বট এডমিনের শত্রু লিস্ট ম্যানেজ করুন",
      en: "Manage the Bot Admin's enemy list"
    },
    category: "owner",
    guide: {
      bn: "{pn} add/remove/list [@tag | reply | UID]",
      en: "{pn} add/remove/list [@tag | reply | UID]"
    }
  },

  langs: {
    bn: {
      missing: "⚠️ | কাকে শত্রু বানাবেন বা সরাবেন তার মেসেজে রিপ্লাই দিন, মেনশন করুন অথবা UID দিন!",
      added: "😈 | সফলভাবে %1 (%2) কে শত্রু লিস্টে যোগ করা হয়েছে!",
      already: "ℹ️ | %1 (%2) আগে থেকেই শত্রু লিস্টে আছে!",
      removed: "✅ | %1 (%2) কে শত্রু লিস্ট থেকে সরানো হয়েছে!",
      notFound: "⚠️ | %1 (%2) শত্রু লিস্টে নেই!",
      protected: "🛡️ | বট এডমিনকে শত্রু লিস্টে যোগ করা যাবে না!",
      empty: "📭 | শত্রু লিস্ট বর্তমানে খালি!",
      list: "😈 | 𝗘𝗡𝗘𝗠𝗬 𝗟𝗜𝗦𝗧 (%1):\n━━━━━━━━━━━━━━━━━━\n%2",
      invalid: "⚠️ | সঠিক অপশন ব্যবহার করুন: add, remove, অথবা list"
    },
    en: {
      missing: "⚠️ | Please reply to a user, mention them, or provide a valid UID!",
      added: "😈 | Added %1 (%2) to the enemy list!",
      already: "ℹ️ | %1 (%2) is already in the enemy list!",
      removed: "✅ | Removed %1 (%2) from the enemy list!",
      notFound: "⚠️ | %1 (%2) is not in the enemy list!",
      protected: "🛡️ | You cannot add a Bot Admin to the enemy list!",
      empty: "📭 | The enemy list is currently empty!",
      list: "😈 | 𝗘𝗡𝗘𝗠𝗬 𝗟𝗜𝗦𝗧 (%1):\n━━━━━━━━━━━━━━━━━━\n%2",
      invalid: "⚠️ | Please use a valid option: add, remove, or list"
    }
  },

  onStart: async function ({ message, args, event, usersData, getLang }) {
    const action = (args[0] || "").toLowerCase();
    let enemies = loadEnemies();

    const getTargetUid = () => {
      if (event.messageReply?.senderID) return String(event.messageReply.senderID);
      const mentions = Object.keys(event.mentions || {});
      if (mentions.length) return String(mentions[0]);
      if (args[1] && /^\d+$/.test(args[1])) return String(args[1]);
      return null;
    };

    if (action === "add") {
      const uid = getTargetUid();
      if (!uid) return message.reply(getLang("missing"));

      const adminList = (global.GoatBot?.config?.adminBot || []).map(String);
      if (adminList.includes(uid)) {
        return message.reply(getLang("protected"));
      }

      const name = await usersData.getName(uid).catch(() => "Unknown User");
      if (enemies.includes(uid)) {
        return message.reply(getLang("already", name, uid));
      }

      enemies.push(uid);
      saveEnemies(enemies);
      return message.reply(getLang("added", name, uid));
    }

    if (action === "remove" || action === "del") {
      const uid = getTargetUid();
      if (!uid) return message.reply(getLang("missing"));

      const name = await usersData.getName(uid).catch(() => "Unknown User");
      if (!enemies.includes(uid)) {
        return message.reply(getLang("notFound", name, uid));
      }

      enemies = enemies.filter(id => id !== uid);
      saveEnemies(enemies);
      return message.reply(getLang("removed", name, uid));
    }

    if (action === "list") {
      if (!enemies.length) return message.reply(getLang("empty"));

      const lines = await Promise.all(
        enemies.map(async (uid, index) => {
          const name = await usersData.getName(uid).catch(() => "Unknown User");
          return `${index + 1}. ${name} (${uid})`;
        })
      );

      return message.reply(getLang("list", enemies.length, lines.join("\n")));
    }

    return message.reply(getLang("invalid"));
  },

  onChat: async function ({ api, event }) {
    try {
      const senderID = String(event.senderID);
      if (senderID === String(api.getCurrentUserID())) return;

      const enemies = loadEnemies();
      if (!enemies.includes(senderID)) return;

      // Auto-roast every message from the enemy
      const randomRoast = roasts[Math.floor(Math.random() * roasts.length)];
      return api.sendMessage(randomRoast, event.threadID, () => {}, event.messageID);
    } catch (e) {
      // Ignore silent errors
    }
  }
};
