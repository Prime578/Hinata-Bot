const axios = require("axios");

module.exports = {
  config: {
    name: "naruto",
    aliases: ["shinobi", "ninja"],
    version: "1.0.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Naruto Shinobi Battle & Character Info"
    },
    longDescription: {
      en: "Battle other players with Naruto jutsus to win money or search Naruto characters"
    },
    category: "game",
    guide: {
      en: "{pn} battle @mention <bet>\n{pn} train\n{pn} info <character name>"
    }
  },

  onStart: async function ({ api, event, args, message, usersData, commandName }) {
    const { senderID, threadID, mentions } = event;
    const subCmd = (args[0] || "").toLowerCase();

    const jutsus = [
      { name: "Rasengan 🌀", min: 35, max: 55 },
      { name: "Chidori ⚡", min: 35, max: 55 },
      { name: "Shadow Clone Barrage 👥", min: 20, max: 35 },
      { name: "Fireball Jutsu 🔥", min: 25, max: 40 },
      { name: "Amaterasu 🖤🔥", min: 45, max: 65 },
      { name: "Eight Gates: Evening Elephant 🐉", min: 50, max: 70 },
      { name: "Sage Art: Massive Rasenshuriken 🌪️", min: 55, max: 75 }
    ];

    // 1. TRAIN MODE (Earn free Chakra & Money)
    if (subCmd === "train") {
      const reward = Math.floor(Math.random() * 150) + 100;
      const userData = await usersData.get(senderID);
      await usersData.set(senderID, {
        money: (userData.money || 0) + reward,
        data: userData.data
      });

      const locations = ["Mount Myoboku 🐸", "Hidden Leaf Forest 🍃", "Valley of the End 🗿", "Ichiraku Ramen 🍜"];
      const loc = locations[Math.floor(Math.random() * locations.length)];

      return message.reply(
        `🍃 𝗦𝗛𝗜𝗡𝗢𝗕𝗜 𝗧𝗥𝗔𝗜𝗡𝗜𝗡𝗚 🍃\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `📍 Location: ${loc}\n` +
        `⚡ Chakra Control improved!\n` +
        `💰 Mission Reward: +$${reward}\n` +
        `💵 Current Balance: $${(userData.money || 0) + reward}`
      );
    }

    // 2. CHARACTER INFO LOOKUP
    if (subCmd === "info" || subCmd === "char") {
      const query = args.slice(1).join(" ");
      if (!query) {
        return message.reply(`❌ Please enter a character name.\nExample: /${commandName} info Itachi`);
      }

      try {
        const res = await axios.get(`https://onrender.com{encodeURIComponent(query)}`);
        const char = res.data?.characters?.[0];

        if (!char) {
          return message.reply(`❌ Shinobi "${query}" not found in the Bingo Book!`);
        }

        const village = char.personal?.affiliation?.[0] || "Unknown";
        const clan = char.personal?.clan || "None";
        const rank = char.rank?.ninjaRank?.["Part II"] || char.rank?.ninjaRank?.["Part I"] || "Unknown";
        const topJutsu = char.jutsu?.slice(0, 4).join(", ") || "Classified";

        const msgText =
          `📜 𝗦𝗛𝗜𝗡𝗢𝗕𝗜 𝗕𝗜𝗡𝗚𝗢 𝗕𝗢𝗢𝗞 📜\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `👤 Name: ${char.name}\n` +
          `🏯 Affiliation: ${village}\n` +
          `🧬 Clan: ${clan}\n` +
          `🎖️ Rank: ${rank}\n` +
          `🔥 Signature Jutsus: ${topJutsu}`;

        if (char.images && char.images[0]) {
          const imgStream = await axios.get(char.images[0], { responseType: "stream" });
          imgStream.data.path = "naruto.jpg";
          return message.reply({ body: msgText, attachment: imgStream.data });
        }

        return message.reply(msgText);
      } catch (e) {
        return message.reply("⚠️ Could not fetch character data right now. Try again later.");
      }
    }

    // 3. 1V1 SHINOBI BATTLE
    if (subCmd === "battle" || subCmd === "fight" || Object.keys(mentions).length > 0) {
      const mentionIDs = Object.keys(mentions);
      if (mentionIDs.length === 0) {
        return message.reply(`⚔️ Tag someone to challenge!\nUsage: /${commandName} battle @user <bet>`);
      }

      const targetID = mentionIDs[0];
      if (targetID === senderID) {
        return message.reply("❌ You cannot battle your own Shadow Clone!");
      }

      // Extract bet amount (default $100, min $50)
      const betArg = args.find(a => !isNaN(a) && Number(a) > 0);
      const bet = betArg ? parseInt(betArg) : 100;

      if (bet < 50) {
        return message.reply("❌ Minimum battle wager is $50!");
      }

      const p1Data = await usersData.get(senderID);
      const p2Data = await usersData.get(targetID);

      if ((p1Data.money || 0) < bet) {
        return message.reply(`❌ You don't have enough money! Your balance: $${p1Data.money || 0}`);
      }
      if ((p2Data.money || 0) < bet) {
        return message.reply(`❌ Your opponent doesn't have $${bet} to accept this wager!`);
      }

      const p1Name = p1Data.name || "Shinobi 1";
      const p2Name = p2Data.name || mentions[targetID].replace("@", "");

      let p1HP = 150;
      let p2HP = 150;
      let battleLog = `⚔️ 𝗦𝗛𝗜𝗡𝗢𝗕𝗜 𝗗𝗨𝗘𝗟 ⚔️\n` +
                      `🥷 ${p1Name} vs ${p2Name}\n` +
                      `💰 Prize Pool: $${bet * 2}\n` +
                      `━━━━━━━━━━━━━━━━━━\n`;

      let round = 1;
      while (p1HP > 0 && p2HP > 0 && round <= 6) {
        const j1 = jutsus[Math.floor(Math.random() * jutsus.length)];
        const dmg1 = Math.floor(Math.random() * (j1.max - j1.min + 1)) + j1.min;
        p2HP = Math.max(0, p2HP - dmg1);

        battleLog += `\n🔸 Round ${round}:\n`;
        battleLog += `• ${p1Name} used ${j1.name} (-${dmg1} HP) → ${p2Name}: ${p2HP} HP\n`;

        if (p2HP <= 0) break;

        const j2 = jutsus[Math.floor(Math.random() * jutsus.length)];
        const dmg2 = Math.floor(Math.random() * (j2.max - j2.min + 1)) + j2.min;
        p1HP = Math.max(0, p1HP - dmg2);

        battleLog += `• ${p2Name} used ${j2.name} (-${dmg2} HP) → ${p1Name}: ${p1HP} HP\n`;
        round++;
      }

      const winnerID = p1HP >= p2HP ? senderID : targetID;
      const loserID = winnerID === senderID ? targetID : senderID;
      const winnerName = winnerID === senderID ? p1Name : p2Name;

      // Update balances
      const winUser = await usersData.get(winnerID);
      const loseUser = await usersData.get(loserID);

      await usersData.set(winnerID, { money: (winUser.money || 0) + bet, data: winUser.data });
      await usersData.set(loserID, { money: Math.max(0, (loseUser.money || 0) - bet), data: loseUser.data });

      battleLog += `\n━━━━━━━━━━━━━━━━━━\n` +
                   `🏆 𝗪𝗜𝗡𝗡𝗘𝗥: ${winnerName}\n` +
                   `💵 Won: +$${bet}`;

      return message.reply(battleLog);
    }

    // DEFAULT HELP MENU
    return message.reply(
      `🍥 𝗡𝗔𝗥𝗨𝗧𝗢 𝗦𝗛𝗜𝗡𝗢𝗕𝗜 𝗦𝗬𝗦𝗧𝗘𝗠 🍥\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `⚔️ /${commandName} battle @tag <bet>\n` +
      `🍃 /${commandName} train (Earn chakra & cash)\n` +
      `📜 /${commandName} info <name> (Bingo Book)`
    );
  }
};
