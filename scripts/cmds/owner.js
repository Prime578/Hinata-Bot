/cmd install owner.js "use strict";

const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const os = require("os");

const VIDEO_URL = "https://files.catbox.moe/wrymh5.mp4";

function formatUptime(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${d}d ${h}h ${m}m ${s}s`;
}

module.exports = {
  config: {
    name: "owner",
    aliases: ["dev", "prodev", "prodeveloper", "owner", "admininfo"],
    version: "3.5",
    author: "👑Ry Samir",
    countDown: 5,
    role: 0,
    description: {
      bn: "বট ওনার 👑Ry Samir এর সম্পূর্ণ প্রোফাইল, সোশ্যাল লিংক, ভিডিও এবং সিস্টেম স্ট্যাটাস দেখুন",
      en: "View Bot Owner 👑Ry Samir full profile, social links, video, and live stats"
    },
    category: "info",
    guide: {
      bn: "{pn}",
      en: "{pn}"
    }
  },

  langs: {
    bn: {
      loading: "⚡ | বট ওনার 👑Ry Samir এর প্রোফাইল লোড হচ্ছে..."
    },
    en: {
      loading: "⚡ | Loading Bot Owner 👑Ry Samir profile..."
    }
  },

  onStart: async function ({ message, threadsData, usersData, getLang }) {
    const startTime = Date.now();
    const waitMsg = await message.reply(getLang("loading"));

    let ownerInfo = "";

    try {
      const allUsers = await usersData.getAll();
      const allThreads = await threadsData.getAll();
      const totalCmds = global.GoatBot?.commands?.size || 0;
      const uptime = formatUptime(process.uptime());

      const totalMem = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);
      const usedMem = ((os.totalmem() - os.freemem()) / 1024 / 1024 / 1024).toFixed(2);
      const botRam = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
      const cpuModel = os.cpus()[0]?.model?.split("@")[0]?.trim() || "High-Speed Core";
      const ping = Date.now() - startTime;

      const now = new Date();
      const bdTime = now.toLocaleTimeString("en-US", {
        timeZone: "Asia/Dhaka",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      });
      const bdDate = now.toLocaleDateString("en-GB", {
        timeZone: "Asia/Dhaka",
        day: "2-digit",
        month: "short",
        year: "numeric"
      });

      ownerInfo = `👑 𝐁𝐎𝐓 𝐎𝐖𝐍𝐄𝐑 𝐈𝐍𝐅𝐎

✦ 𝐎𝐰𝐧𝐞𝐫 : 👑Ry Samir
✦ 𝐑𝐞𝐥𝐢𝐠𝐢𝐨𝐧 : Islam ☪️
✦ 𝐅𝐫𝐨𝐦 : Dhaka-Tangail, BD 🇧🇩
✦ 𝐀𝐠𝐞 : 15+
✦ 𝐇𝐨𝐛𝐛𝐲 : Student & Coding 📚💻
✦ 𝐑𝐞𝐥𝐚𝐭𝐢𝐨𝐧𝐬𝐡𝐢𝐩 : Single 💔
✦ 𝐁𝐨𝐭 𝐍𝐚𝐦𝐞 : Samir Chat Bot👑
✦ 𝐒𝐭𝐚𝐭𝐮𝐬 : 🟢 Online & Active

🌐 𝐒𝐎𝐂𝐈𝐀𝐋 & 𝐂𝐎𝐍𝐓𝐀𝐂𝐓
📘 𝐅𝐚𝐜𝐞𝐛𝐨𝐨𝐤 : https://facebook.com/ry.samir
💬 𝐖𝐡𝐚𝐭𝐬𝐀𝐩𝐩 : 0161×××××××2
✈️ 𝐓𝐞𝐥𝐞𝐠𝐫𝐚𝐦 : @Nothing
📸 𝐈𝐧𝐬𝐭𝐚𝐠𝐫𝐚𝐦 : ry samir

📊 𝐋𝐈𝐕𝐄 𝐁𝐎𝐓 𝐒𝐓𝐀𝐓𝐒
❖ 𝐓𝐨𝐭𝐚𝐥 𝐔𝐬𝐞𝐫𝐬 : ${allUsers.length}
❖ 𝐓𝐨𝐭𝐚𝐥 𝐆𝐫𝐨𝐮𝐩𝐬 : ${allThreads.length}
❖ 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬 : ${totalCmds} Loaded
❖ 𝐁𝐨𝐭 𝐔𝐩𝐭𝐢𝐦𝐞 : ${uptime}
❖ 𝐁𝐨𝐭 𝐏𝐢𝐧𝐠 : ${ping}ms

⚙️ 𝐒𝐘𝐒𝐓𝐄𝐌 & 𝐓𝐈𝐌𝐄
◈ 𝐂𝐏𝐔 : ${cpuModel}
◈ 𝐑𝐀𝐌 : ${botRam} MB (${usedMem}/${totalMem} GB)
◈ 𝐍𝐨𝐝𝐞 : ${process.version} (${os.platform()})
◈ 𝐓𝐢𝐦𝐞 : ${bdTime} (BST)
◈ 𝐃𝐚𝐭𝐞 : ${bdDate}`;

      const cacheDir = path.join(__dirname, "cache");
      const videoPath = path.join(cacheDir, `owner_${Date.now()}.mp4`);
      await fs.ensureDir(cacheDir);

      const response = await axios.get(VIDEO_URL, {
        responseType: "arraybuffer",
        timeout: 30000,
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      });

      await fs.writeFile(videoPath, Buffer.from(response.data));

      await message.reply({
        body: ownerInfo,
        attachment: fs.createReadStream(videoPath)
      });

      if (waitMsg?.messageID) {
        message.unsend(waitMsg.messageID).catch(() => {});
      }

      setTimeout(() => {
        fs.unlink(videoPath).catch(() => {});
      }, 15000);

    } catch (error) {
      console.error("owner cmd error:", error.message);
      if (waitMsg?.messageID) {
        message.unsend(waitMsg.messageID).catch(() => {});
      }
      await message.reply(
        ownerInfo || `👑 𝐎𝐰𝐧𝐞𝐫 : 👑Ry Samir\n☪️ 𝐑𝐞𝐥𝐢𝐠𝐢𝐨𝐧 : Islam\n🤖 𝐁𝐨𝐭 𝐍𝐚𝐦𝐞 : Samir Chat Bot👑\n📍 𝐅𝐫𝐨𝐦 : Dhaka-Tangail\n🎂 𝐀𝐠𝐞 : 15+\n📚 𝐇𝐨𝐛𝐛𝐲 : Student\n💔 𝐑𝐞𝐥𝐚𝐭𝐢𝐨𝐧𝐬𝐡𝐢𝐩 : Single\n💬 𝐖𝐡𝐚𝐭𝐬𝐀𝐩𝐩 : 0161×××××××2\n📘 𝐅𝐁 : https://facebook.com/ry.samir\n✈️ 𝐓𝐆 : @Nothing\n📸 𝐈𝐆 : ry samir`
      );
    }
  }
};
