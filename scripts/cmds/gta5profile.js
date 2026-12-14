module.exports = {
  config: {
    name: "gta5profile",
    aliases: ["gta5p", "gtaprofile", "gtastats"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    description: {
      en: "View your or another player's Los Santos (GTA 5) criminal profile",
      vi: "Xem hồ sơ GTA 5 của bạn hoặc người chơi khác"
    },
    category: "game",
    guide: {
      en: "{pn} [mention | reply | blank]"
    }
  },

  onStart: async function ({ message, event, usersData }) {
    try {
      // Determine target user (Reply > Mention > Sender)
      let targetID = event.senderID;
      if (event.messageReply) {
        targetID = event.messageReply.senderID;
      } else if (Object.keys(event.mentions).length > 0) {
        targetID = Object.keys(event.mentions)[0];
      }

      const userData = await usersData.get(targetID);
      if (!userData) {
        return message.reply("❌ | Player data not found in Los Santos database.");
      }

      const name = userData.name || "Unknown Hustler";
      const cash = userData.money || 0;
      const exp = userData.exp || 0;

      // Calculate GTA RP Level based on EXP
      const rankLevel = Math.max(1, Math.floor(Math.sqrt(exp / 10)) + 1);

      // Determine Criminal Status & Title based on Cash & Level
      let crewRole = "Street Thug";
      let residence = "2-Car Garage (Cypress Flats)";
      let ride = "Vapid Dominator";
      let wantedStars = "⭐☆☆☆☆";

      if (cash >= 10000000 || rankLevel >= 100) {
        crewRole = "Los Santos Kingpin 👑";
        residence = "Eclipse Towers Penthouse + Kosatka Sub";
        ride = "Pegassi Oppressor Mk II";
        wantedStars = "⭐⭐⭐⭐⭐";
      } else if (cash >= 2500000 || rankLevel >= 50) {
        crewRole = "CEO / Heist Mastermind 💼";
        residence = "Maze Bank West Executive Office";
        ride = "Grotti Itali GTO";
        wantedStars = "⭐⭐⭐⭐☆";
      } else if (cash >= 500000 || rankLevel >= 25) {
        crewRole = "MC Club President 🏍️";
        residence = "Vinewood Hills Stilt House";
        ride = "Pegassi Zentorno";
        wantedStars = "⭐⭐⭐☆☆";
      } else if (cash >= 50000 || rankLevel >= 10) {
        crewRole = "Wheelman / Enforcer 🔫";
        residence = "Del Perro Heights Apt 7";
        ride = "Karin Kuruma (Armored)";
        wantedStars = "⭐⭐☆☆☆";
      }

      // Generate consistent pseudo-stats from user ID
      const seed = parseInt(targetID.slice(-4)) || 1234;
      const heistsDone = Math.floor(rankLevel * 1.4) + (seed % 7);
      const kdRatio = (((seed % 250) + 50) / 100).toFixed(2);
      const mentalState = seed % 100;

      const profileCard = 
`🌴 ═══ 𝗟𝗢𝗦 𝗦𝗔𝗡𝗧𝗢𝗦 𝗣𝗥𝗢𝗙𝗜𝗟𝗘 ═══ 🌴

👤 𝗣𝗹𝗮𝘆𝗲𝗿: ${name}
🆔 𝗦𝗼𝗰𝗶𝗮𝗹 𝗜𝗗: ${targetID}
🎖️ 𝗥𝗣 𝗥𝗮𝗻𝗸: Level ${rankLevel} (${exp.toLocaleString()} RP)
💼 𝗦𝘁𝗮𝘁𝘂𝘀: ${crewRole}

💰 𝗠𝗮𝘇𝗲 𝗕𝗮𝗻𝗸: $${cash.toLocaleString()}
🚨 𝗪𝗮𝗻𝘁𝗲𝗱 𝗟𝗲𝘃𝗲𝗹: ${wantedStars}
🧠 𝗠𝗲𝗻𝘁𝗮𝗹 𝗦𝘁𝗮𝘁𝗲: ${mentalState}%

🏠 𝗦𝗮𝗳𝗲𝗵𝗼𝘂𝘀𝗲: ${residence}
🏎️ 𝗣𝗲𝗿𝘀𝗼𝗻𝗮𝗹 𝗩𝗲𝗵𝗶𝗰𝗹𝗲: ${ride}
🔫 𝗛𝗲𝗶𝘀𝘁𝘀 𝗖𝗼𝗺𝗽𝗹𝗲𝘁𝗲𝗱: ${heistsDone}
🎯 𝗞/𝗗 𝗥𝗮𝘁𝗶𝗼: ${kdRatio}

━━━━━━━━━━━━━━━━━━━━━━
👑 𝗗𝗲𝘃: Ry Samir`;

      return message.reply(profileCard);

    } catch (err) {
      console.error(err);
      return message.reply("⚠️ | Failed to connect to Maze Bank & LSPD servers.");
    }
  }
};
