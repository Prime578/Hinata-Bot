const axios = require("axios");

module.exports = {
  config: {
    name: "cybersec",
    aliases: ["hackprank", "trace", "cyberscan"],
    version: "2.0",
    author: "👑Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Fun Cyber Trace & Social Prank Scanner" },
    longDescription: { en: "Run a hilarious fake cyber scan & OSINT trace on your friends!" },
    category: "fun",
    guide: {
      en: "{pn} @mention or reply to a friend\n{pn} ip <ip_address>"
    }
  },

  onStart: async function ({ message, event, args, usersData }) {
    try {
      // Option 1: Real Fun IP Geolocation Lookup (using axios only)
      if (args[0] && args[0].toLowerCase() === "ip") {
        const ip = args[1] || "8.8.8.8";
        const res = await axios.get(`http://ip-api.com{encodeURIComponent(ip)}`).catch(() => null);
        if (!res || res.data.status !== "success") {
          return message.reply("❌ Invalid IP address! Example: `cybersec ip 8.8.8.8`");
        }
        const d = res.data;
        return message.reply(
          `🌐 𝗖𝘆𝗯𝗲𝗿𝗦𝗲𝗰 𝗜𝗣 𝗧𝗿𝗮𝗰𝗲𝗿\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `🎯 𝗜𝗣: ${d.query}\n` +
          `🏳️ 𝗖𝗼𝘂𝗻𝘁𝗿𝘆: ${d.country} (${d.countryCode})\n` +
          `🏙️ 𝗖𝗶𝘁𝘆: ${d.city}, ${d.regionName}\n` +
          `📡 𝗜𝗦𝗣: ${d.isp}\n` +
          `👑 𝗗𝗲𝘃: Ry Samir`
        );
      }

      // Option 2: Fun Social Friend Cyber Scanner (Prank)
      let targetID = event.senderID;
      if (event.messageReply) {
        targetID = event.messageReply.senderID;
      } else if (Object.keys(event.mentions).length > 0) {
        targetID = Object.keys(event.mentions)[0];
      }

      let targetName = "Target User";
      try {
        targetName = await usersData.getName(targetID);
      } catch (e) {
        if (Object.values(event.mentions)[0]) {
          targetName = Object.values(event.mentions)[0].replace("@", "");
        }
      }

      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

      const fakeIPs = [
        "192.168.0.420 (Neighbor's WiFi)",
        "10.0.0.69 (Local Tea Stall)",
        "172.16.254.1 (Mom's Hotspot)",
        "127.0.0.1 (Under The Blanket)"
      ];

      const passwords = [
        "iloveyou123",
        "ami_onek_sundor",
        "12345678",
        "password_vule_gechi",
        "free_wifi_dao"
      ];

      const browserHistory = [
        "How to impress crush in 5 minutes",
        "Free diamond topup trick 100% working",
        "Why am I still single?",
        "How to become a hacker without coding",
        "Best biryani shop near me"
      ];

      const threats = [
        "99.9% — Dangerous Level Overthinking",
        "87% — Chronic Late Replier",
        "100% — Certified Meme Stealer",
        "92% — Secretly Stalking Crush's Profile"
      ];

      const msg =
        `👾 𝗖𝗬𝗕𝗘𝗥𝗦𝗘𝗖 𝗦𝗢𝗖𝗜𝗔𝗟 𝗦𝗖𝗔𝗡 👾\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `🎯 𝗧𝗮𝗿𝗴𝗲𝘁: ${targetName}\n` +
        `🆔 𝗨𝗜𝗗: ${targetID}\n` +
        `📡 𝗧𝗿𝗮𝗰𝗲𝗱 𝗜𝗣: ${pick(fakeIPs)}\n` +
        `🔑 𝗟𝗲𝗮𝗸𝗲𝗱 𝗣𝗮𝘀𝘀: "${pick(passwords)}"\n` +
        `🌐 𝗧𝗼𝗽 𝗦𝗲𝗮𝗿𝗰𝗵: "${pick(browserHistory)}"\n` +
        `⚠️ 𝗧𝗵𝗿𝗲𝗮𝘁 𝗟𝗲𝘃𝗲𝗹: ${pick(threats)}\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `😂 [100% For Fun & Entertainment]\n` +
        `👑 𝗗𝗲𝘃: Ry Samir`;

      return message.reply(msg);
    } catch (err) {
      return message.reply(`❌ Error: ${err.message}`);
    }
  }
};
