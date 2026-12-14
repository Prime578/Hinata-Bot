const axios = require("axios");

module.exports = {
  config: {
    name: "freefire",
    aliases: ["ff", "ffinfo"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    description: {
      en: "Check Free Fire player stats by UID or play a quick Bermuda match",
      bn: "UID দিয়ে Free Fire প্লেয়ার ইনফো দেখুন অথবা দ্রুত ম্যাচ খেলুন"
    },
    category: "game",
    guide: {
      en: "{pn} <uid> [region]\n{pn} play",
      bn: "{pn} <uid> [region]\n{pn} play"
    }
  },

  langs: {
    en: {
      searching: "🔍 Fetching Free Fire profile for UID: %1...",
      notFound: "❌ Could not find player UID `%1` (or the Free Fire API is currently offline).\n💡 Try `%2ff play` to play an instant match!",
      syntax: "🔥 𝗙𝗥𝗘𝗘 𝗙𝗜𝗥𝗘 𝗖𝗢𝗠𝗠𝗔𝗡𝗗\n━━━━━━━━━━━━━━━━━━\n• Check Profile: %1ff <UID> [region]\n  (Regions: bd, ind, sg, br, us, eu)\n• Play Match: %1ff play"
    },
    bn: {
      searching: "🔍 UID: %1 এর Free Fire প্রোফাইল খোঁজা হচ্ছে...",
      notFound: "❌ UID `%1` পাওয়া যায়নি (অথবা API বর্তমানে অফলাইন)।\n💡 ম্যাচ খেলতে `%2ff play` লিখুন!",
      syntax: "🔥 𝗙𝗥𝗘𝗘 𝗙𝗜𝗥𝗘 𝗖𝗢𝗠𝗠𝗔𝗡𝗗\n━━━━━━━━━━━━━━━━━━\n• প্রোফাইল দেখুন: %1ff <UID> [রিজিয়ন]\n  (রিজিয়ন: bd, ind, sg, br, us, eu)\n• ম্যাচ খেলুন: %1ff play"
    }
  },

  onStart: async function ({ args, message, event, usersData, prefix, getLang }) {
    const sub = (args[0] || "").toLowerCase();

    if (!sub) {
      return message.reply(getLang("syntax", prefix));
    }

    // 1. Mini Bermuda Match Mode (Always works)
    if (sub === "play" || sub === "match") {
      const drops = ["Clock Tower", "Peak", "Bimasakti Strip", "Pochinok", "Factory", "Mars Electric"];
      const guns = ["MP40 Cobra", "M1887 One-Punch", "AK47 Blue Flame", "AWM", "Woodpecker", "SCAR Titan"];

      const drop = drops[Math.floor(Math.random() * drops.length)];
      const gun = guns[Math.floor(Math.random() * guns.length)];
      const kills = Math.floor(Math.random() * 14);
      const rank = kills >= 8 ? 1 : Math.floor(Math.random() * 15) + 2;
      const reward = rank === 1 ? 500 + kills * 50 : kills * 30;

      const userData = await usersData.get(event.senderID);
      await usersData.set(event.senderID, {
        money: (userData.money || 0) + reward,
        data: userData.data
      });

      const status = rank === 1 ? "🏆 BOOYAH! (#1)" : `💀 Eliminated (#${rank})`;

      return message.reply(
        `🔥 𝗙𝗥𝗘𝗘 𝗙𝗜𝗥𝗘 — 𝗕𝗘𝗥𝗠𝗨𝗗𝗔\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `📍 Drop Zone : ${drop}\n` +
        `🔫 Main Gun  : ${gun}\n` +
        `🎯 Kills     : ${kills}\n` +
        `📊 Result    : ${status}\n` +
        `💰 Reward    : +$${reward}`
      );
    }

    // 2. UID Lookup Mode
    const uid = args[0];
    const region = (args[1] || "bd").toLowerCase();

    if (!/^\d+$/.test(uid)) {
      return message.reply(getLang("syntax", prefix));
    }

    const waitMsg = await message.reply(getLang("searching", uid));

    try {
      const res = await axios.get(`https://vercel.app`, {
        params: { uid, region },
        timeout: 10000
      });

      const data = res.data?.basicInfo || res.data?.data || res.data;
      if (!data || (!data.nickname && !data.name)) {
        if (waitMsg?.messageID) message.unsend(waitMsg.messageID);
        return message.reply(getLang("notFound", uid, prefix));
      }

      const name = data.nickname || data.name || "Unknown";
      const level = data.level || "N/A";
      const likes = data.liked || data.likes || 0;
      const rank = data.rank || data.brRank || "N/A";
      const csRank = data.csRank || "N/A";
      const guild = res.data?.clanBasicInfo?.clanName || data.guild || "None";

      if (waitMsg?.messageID) message.unsend(waitMsg.messageID);

      return message.reply(
        `🔥 𝗙𝗥𝗘𝗘 𝗙𝗜𝗥𝗘 𝗣𝗟𝗔𝗬𝗘𝗥 𝗜𝗡𝗙𝗢\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `👤 Name     : ${name}\n` +
        `🆔 UID      : ${uid} (${region.toUpperCase()})\n` +
        `⭐ Level    : ${level}\n` +
        `❤️ Likes    : ${likes}\n` +
        `🏆 BR Rank  : ${rank}\n` +
        `⚔️ CS Rank  : ${csRank}\n` +
        `🛡️ Guild    : ${guild}`
      );
    } catch (err) {
      if (waitMsg?.messageID) message.unsend(waitMsg.messageID);
      return message.reply(getLang("notFound", uid, prefix));
    }
  }
};
