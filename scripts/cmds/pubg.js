const axios = require("axios");

module.exports = {
  config: {
    name: "pubg",
    aliases: ["bgmi", "pubgm"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Play a PUBG Mobile drop & survival mini-game",
      bn: "PUBG Mobile ড্রপ এবং সারভাইভাল মিনি-গেম খেলুন"
    },
    longDescription: {
      en: "Choose a drop location, loot, fight enemies, and win a Winner Winner Chicken Dinner for coins!",
      bn: "ড্রপ লোকেশন বেছে নিন, লুট করুন এবং চিকেন ডিনার জিতে কয়েন আয় করুন!"
    },
    category: "game",
    guide: {
      en: "{pn}",
      bn: "{pn}"
    }
  },

  langs: {
    en: {
      menu: "🪂 𝗣𝗨𝗕𝗚 𝗠𝗢𝗕𝗜𝗟𝗘 — 𝗗𝗥𝗢𝗣 𝗭𝗢𝗡𝗘 🪂\n━━━━━━━━━━━━━━━━━━━━━━\nWhere do you want to land?\n\n1️⃣ Pochinki (High Risk 🔥 | 1500$)\n2️⃣ Georgopol (Medium Risk ⚡ | 1000$)\n3️⃣ School (Extreme Risk 💀 | 2500$)\n4️⃣ Gatka (Safe Loot 🛡️ | 500$)\n\n👉 Reply with 1, 2, 3, or 4 to jump!",
      invalid: "⚠️ Please reply with 1, 2, 3, or 4.",
      win: "🍗 𝗪𝗜𝗡𝗡𝗘𝗥 𝗪𝗜𝗡𝗡𝗘𝗥 𝗖𝗛𝗜𝗖𝗞𝗘𝗡 𝗗𝗜𝗡𝗡𝗘𝗥! 🍗\n━━━━━━━━━━━━━━━━━━━━━━\n📍 Drop: %1\n🔫 Loadout: %2\n💀 Kills: %3\n💰 Reward: +%4$\n🏦 New Balance: %5$",
      lose: "☠️ 𝗕𝗘𝗧𝗧𝗘𝗥 𝗟𝗨𝗖𝗞 𝗡𝗘𝗫𝗧 𝗧𝗜𝗠𝗘! ☠️\n━━━━━━━━━━━━━━━━━━━━━━\n📍 Drop: %1\n🔫 Loadout: %2\n💀 Kills: %3\n💥 Eliminated by: %4"
    },
    bn: {
      menu: "🪂 𝗣𝗨𝗕𝗚 𝗠𝗢𝗕𝗜𝗟𝗘 — 𝗗𝗥𝗢𝗣 𝗭𝗢𝗡𝗘 🪂\n━━━━━━━━━━━━━━━━━━━━━━\nকোথায় ল্যান্ড করতে চান?\n\n1️⃣ Pochinki (High Risk 🔥 | 1500$)\n2️⃣ Georgopol (Medium Risk ⚡ | 1000$)\n3️⃣ School (Extreme Risk 💀 | 2500$)\n4️⃣ Gatka (Safe Loot 🛡️ | 500$)\n\n👉 জাম্প করতে 1, 2, 3 অথবা 4 লিখে রিপ্লাই দিন!",
      invalid: "⚠️ দয়া করে 1, 2, 3 অথবা 4 লিখে রিপ্লাই দিন।",
      win: "🍗 𝗪𝗜𝗡𝗡𝗘𝗥 𝗪𝗜𝗡𝗡𝗘𝗥 𝗖𝗛𝗜𝗖𝗞𝗘𝗡 𝗗𝗜𝗡𝗡𝗘𝗥! 🍗\n━━━━━━━━━━━━━━━━━━━━━━\n📍 ড্রপ: %1\n🔫 গান: %2\n💀 কিল: %3\n💰 পুরস্কার: +%4$\n🏦 বর্তমান ব্যালেন্স: %5$",
      lose: "☠️ 𝗕𝗘𝗧𝗧𝗘𝗥 𝗟𝗨𝗖𝗞 𝗡𝗘𝗫𝗧 𝗧𝗜𝗠𝗘! ☠️\n━━━━━━━━━━━━━━━━━━━━━━\n📍 ড্রপ: %1\n🔫 গান: %2\n💀 কিল: %3\n💥 যেভাবে মারা গেলেন: %4"
    }
  },

  onStart: async function ({ message, event, getLang, commandName }) {
    return message.reply(getLang("menu"), (err, info) => {
      if (!err) {
        global.GoatBot.onReply.set(info.messageID, {
          commandName,
          messageID: info.messageID,
          author: event.senderID
        });
      }
    });
  },

  onReply: async function ({ message, event, Reply, usersData, getLang }) {
    if (event.senderID !== Reply.author) return;

    const choice = (event.body || "").trim();
    const zones = {
      "1": { name: "Pochinki", winRate: 0.55, reward: 1500, maxKills: 9 },
      "2": { name: "Georgopol", winRate: 0.65, reward: 1000, maxKills: 6 },
      "3": { name: "School", winRate: 0.40, reward: 2500, maxKills: 12 },
      "4": { name: "Gatka", winRate: 0.85, reward: 500, maxKills: 3 }
    };

    const zone = zones[choice];
    if (!zone) {
      return message.reply(getLang("invalid"));
    }

    global.GoatBot.onReply.delete(Reply.messageID);

    const weapons = [
      "M416 + AWM",
      "AKM + Kar98k",
      "Groza + Mk14",
      "UMP45 + M24",
      "Scar-L + DP-28"
    ];
    const deathCauses = [
      "Pro Sniper headshot 🎯",
      "Squad rush inside house 💣",
      "Red Zone blast 💥",
      "Blue Zone damage ⚡",
      "Snake camping in grass 🐍"
    ];

    const loadout = weapons[Math.floor(Math.random() * weapons.length)];
    const isWin = Math.random() < zone.winRate;

    if (isWin) {
      const kills = Math.floor(Math.random() * zone.maxKills) + 2;
      const bonus = kills * 50;
      const totalReward = zone.reward + bonus;

      const userData = await usersData.get(event.senderID);
      const newMoney = (userData.money || 0) + totalReward;
      await usersData.set(event.senderID, { money: newMoney });

      return message.reply(
        getLang("win", zone.name, loadout, kills, totalReward, newMoney)
      );
    } else {
      const kills = Math.floor(Math.random() * Math.max(1, Math.floor(zone.maxKills / 2)));
      const cause = deathCauses[Math.floor(Math.random() * deathCauses.length)];

      return message.reply(
        getLang("lose", zone.name, loadout, kills, cause)
      );
    }
  }
};
