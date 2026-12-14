const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "facebook",
    aliases: ["fb", "fbinfo", "fbprofile"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "View Facebook profile info and avatar"
    },
    longDescription: {
      en: "Fetch Facebook profile details, UID, username, and profile picture for yourself, a mentioned user, or a replied message."
    },
    category: "info",
    guide: {
      en: "{pn} [mention / reply / UID]"
    }
  },

  onStart: async function ({ api, event, args, usersData, message }) {
    try {
      let targetID;

      if (event.type === "message_reply") {
        targetID = event.messageReply.senderID;
      } else if (Object.keys(event.mentions).length > 0) {
        targetID = Object.keys(event.mentions)[0];
      } else if (args[0] && !isNaN(args[0])) {
        targetID = args[0];
      } else {
        targetID = event.senderID;
      }

      const waitMsg = await message.reply("⏳ Fetching Facebook profile info...");

      // Fetch user info from Facebook API
      const userInfo = await api.getUserInfo(targetID);
      const user = userInfo[targetID];

      if (!user) {
        await api.unsendMessage(waitMsg.messageID);
        return message.reply("❌ Could not retrieve Facebook profile details for this user.");
      }

      const name = user.name || "Unknown User";
      const vanity = user.vanity ? `@${user.vanity}` : "Not Set";
      const profileUrl = user.profileUrl || `https://facebook.com{targetID}`;
      const genderMap = {
        1: "Female",
        2: "Male"
      };
      const gender = genderMap[user.gender] || "Unknown / Custom";
      const isFriend = user.isFriend ? "Yes ✅" : "No ❌";
      const isBirthday = user.isBirthday ? "Yes 🎂" : "No";

      // Fetch HD Profile Picture via Facebook Graph
      const avatarUrl = `https://facebook.com{targetID}/picture?width=720&height=720&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      const imgPath = path.join(cacheDir, `fb_${targetID}_${Date.now()}.jpg`);

      const response = await axios.get(avatarUrl, { responseType: "arraybuffer" });
      await fs.writeFile(imgPath, Buffer.from(response.data, "binary"));

      const msgBody = 
`╭──「 𝐅𝐀𝐂𝐄𝐁𝐎𝐎𝐊 𝐏𝐑𝐎𝐅𝐈𝐋𝐄 」──╮
│ 👤 𝐍𝐚𝐦𝐞: ${name}
│ 🆔 𝐔𝐈𝐃: ${targetID}
│ 🔗 𝐔𝐬𝐞𝐫𝐧𝐚𝐦𝐞: ${vanity}
│ ⚧ 𝐆𝐞𝐧𝐝𝐞𝐫: ${gender}
│ 🤝 𝐁𝐨𝐭 𝐅𝐫𝐢𝐞𝐧𝐝: ${isFriend}
│ 🎉 𝐁𝐢𝐫𝐭𝐡𝐝𝐚𝐲 𝐓𝐨𝐝𝐚𝐲: ${isBirthday}
│ 🌐 𝐋𝐢𝐧𝐤: ${profileUrl}
╰──────────────────────╯`;

      await api.unsendMessage(waitMsg.messageID);

      return message.reply(
        {
          body: msgBody,
          attachment: fs.createReadStream(imgPath)
        },
        () => {
          if (fs.existsSync(imgPath)) {
            fs.unlinkSync(imgPath);
          }
        }
      );

    } catch (error) {
      console.error("Facebook CMD Error:", error);
      return message.reply(`❌ Error fetching Facebook info: ${error.message}`);
    }
  }
};
