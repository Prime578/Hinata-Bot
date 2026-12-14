module.exports = {
  config: {
    name: "jinwoo",
    aliases: ["sungjinwoo", "sololeveling", "monarch", "arise"],
    version: "1.0.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Sung Jin-Woo Solo Leveling Shadow Monarch System"
    },
    longDescription: {
      en: "Awaken your Hunter Rank, raid dungeons, extract Shadow Soldiers, and duel other Hunters"
    },
    category: "game",
    guide: {
      en: "{pn} awaken\n{pn} raid\n{pn} status [@mention]\n{pn} battle @mention <bet>"
    }
  },

  onStart: async function ({ event, args, message, usersData, commandName }) {
    const { senderID, mentions } = event;
    const subCmd = (args[0] || "").toLowerCase();

    const skills = [
      { name: "Mutilation 🗡️🩸", min: 35, max: 50 },
      { name: "Ruler's Authority 🖐️🌌", min: 40, max: 60 },
      { name: "Shadow Exchange ⚡🌑", min: 45, max: 65 },
      { name: "Dagger Rush: Kamish's Wrath ⚔️🔥", min: 55, max: 75 },
      { name: "Dragon's Fear 🐉💀", min: 50, max: 70 },
      { name: "Monarch's Domain: Shadow Army Swarm 👑🖤", min: 65, max: 85 }
    ];

    // 1. HUNTER REAWAKENING
    if (subCmd === "awaken" || subCmd === "rank") {
      const userData = await usersData.get(senderID);
      const data = userData.data || {};

      if (data.slRank) {
        return message.reply(
          `💠 𝗦𝗬𝗦𝗧𝗘𝗠 𝗡𝗢𝗧𝗜𝗙𝗜𝗖𝗔𝗧𝗜𝗢𝗡 💠\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `⚠️ You have already awakened!\n` +
          `🎖️ Hunter Rank: ${data.slRank}\n` +
          `⚔️ Class: ${data.slClass}\n` +
          `👥 Shadow Soldiers: ${data.slShadows || 0}`
        );
      }

      const roll = Math.random() * 100;
      let rank, hunterClass;

      if (roll <= 12) {
        rank = "National Level / Shadow Monarch 👑🖤";
        hunterClass = "Necromancer (Player)";
      } else if (roll <= 30) {
        rank = "S-Rank Hunter 🔥⚡";
        hunterClass = "Assassin";
      } else if (roll <= 55) {
        rank = "A-Rank Hunter ⚔️✨";
        hunterClass = "Fighter";
      } else if (roll <= 80) {
        rank = "B-Rank Hunter 🛡️";
        hunterClass = "Mage";
      } else {
        rank = "E-Rank Hunter (Double Dungeon Survivor) 💀";
        hunterClass = "Player";
      }

      data.slRank = rank;
      data.slClass = hunterClass;
      data.slLevel = 1;
      data.slShadows = rank.includes("Monarch") ? 3 : 0;

      await usersData.set(senderID, {
        money: userData.money || 0,
        data
      });

      return message.reply(
        `💠 𝗦𝗬𝗦𝗧𝗘𝗠 — 𝗣𝗟𝗔𝗬𝗘𝗥 𝗔𝗪𝗔𝗞𝗘𝗡𝗘𝗗 💠\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🎉 [You have qualified to be a Player.]\n` +
        `🎖️ Rank: ${rank}\n` +
        `⚔️ Job Class: ${hunterClass}\n` +
        `📈 Level: 1`
      );
    }

    // 2. STATUS WINDOW
    if (subCmd === "status" || subCmd === "profile" || subCmd === "stats") {
      const targetID = Object.keys(mentions)[0] || senderID;
      const targetData = await usersData.get(targetID);
      const data = targetData.data || {};
      const name = targetData.name || "Unknown Hunter";

      return message.reply(
        `💠 𝗦𝗧𝗔𝗧𝗨𝗦 𝗪𝗜𝗡𝗗𝗢𝗪 💠\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `👤 Name: ${name}\n` +
        `🎖️ Rank: ${data.slRank || "Unawakened (Use /jinwoo awaken)"}\n` +
        `⚔️ Job: ${data.slClass || "None"}\n` +
        `📈 Level: ${data.slLevel || 1}\n` +
        `👥 Shadow Army: ${data.slShadows || 0} Soldiers`
      );
    }

    // 3. DUNGEON RAID & SHADOW EXTRACTION
    if (subCmd === "raid" || subCmd === "dungeon" || subCmd === "train") {
      const userData = await usersData.get(senderID);
      const data = userData.data || {};

      const gates = [
        { name: "C-Rank Lizard Dungeon 🦎", reward: 120, boss: "Giant Arachnid" },
        { name: "B-Rank Red Gate (Ice Elves) ❄️", reward: 170, boss: "Baruka" },
        { name: "A-Rank High Orc Gate 👹", reward: 220, boss: "Kargalgan (Tusk)" },
        { name: "S-Rank Jeju Island Raid 🐜", reward: 300, boss: "Ant King (Beru)" },
        { name: "Demon Castle Floor 100 🏰🔥", reward: 350, boss: "Demon King Baran" }
      ];

      const gate = gates[Math.floor(Math.random() * gates.length)];
      const newBal = (userData.money || 0) + gate.reward;

      data.slLevel = (data.slLevel || 1) + 1;

      // 45% chance to extract a shadow soldier
      let ariseMsg = `💨 Shadow Extraction failed...`;
      if (Math.random() <= 0.45) {
        data.slShadows = (data.slShadows || 0) + 1;
        ariseMsg = `🖤 "𝗔𝗥𝗜𝗦𝗘!" — Extracted [${gate.boss}] into your Shadow Army! (+1 Shadow)`;
      }

      await usersData.set(senderID, {
        money: newBal,
        data
      });

      return message.reply(
        `🌀 𝗗𝗨𝗡𝗚𝗘𝗢𝗡 𝗖𝗟𝗘𝗔𝗥𝗘𝗗 🌀\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🚪 Gate: ${gate.name}\n` +
        `💀 Boss Defeated: ${gate.boss}\n` +
        `${ariseMsg}\n` +
        `📈 Level Up: Lv.${data.slLevel}\n` +
        `💰 Essence Stones Sold: +$${gate.reward}\n` +
        `💵 Balance: $${newBal}`
      );
    }

    // 4. 1V1 HUNTER DUEL
    if (subCmd === "battle" || subCmd === "duel" || Object.keys(mentions).length > 0) {
      const mentionIDs = Object.keys(mentions);
      if (mentionIDs.length === 0) {
        return message.reply(`⚔️ Tag a Hunter to duel!\nUsage: /${commandName} battle @user <bet>`);
      }

      const targetID = mentionIDs[0];
      if (targetID === senderID) {
        return message.reply("❌ You cannot battle your own Shadow!");
      }

      const betArg = args.find(a => !isNaN(a) && Number(a) > 0);
      const bet = betArg ? parseInt(betArg) : 100;

      if (bet < 50) {
        return message.reply("❌ Minimum duel wager is $50!");
      }

      const p1Data = await usersData.get(senderID);
      const p2Data = await usersData.get(targetID);

      if ((p1Data.money || 0) < bet) {
        return message.reply(`❌ Not enough money! Your balance: $${p1Data.money || 0}`);
      }
      if ((p2Data.money || 0) < bet) {
        return message.reply(`❌ Your opponent doesn't have $${bet} for this duel!`);
      }

      const p1Name = p1Data.name || "Hunter 1";
      const p2Name = p2Data.name || mentions[targetID].replace("@", "");

      // Bonus HP based on Shadow Army count (up to +30 HP)
      const p1Bonus = Math.min(30, (p1Data.data?.slShadows || 0) * 3);
      const p2Bonus = Math.min(30, (p2Data.data?.slShadows || 0) * 3);

      let p1HP = 150 + p1Bonus;
      let p2HP = 150 + p2Bonus;

      let log = `⚔️ 𝗛𝗨𝗡𝗧𝗘𝗥 𝗔𝗦𝗦𝗢𝗖𝗜𝗔𝗧𝗜𝗢𝗡 𝗗𝗨𝗘𝗟 ⚔️\n` +
                `🖤 ${p1Name} (${p1HP} HP) vs ${p2Name} (${p2HP} HP)\n` +
                `💰 Prize Pool: $${bet * 2}\n` +
                `━━━━━━━━━━━━━━━━━━\n`;

      let round = 1;
      while (p1HP > 0 && p2HP > 0 && round <= 6) {
        const s1 = skills[Math.floor(Math.random() * skills.length)];
        const dmg1 = Math.floor(Math.random() * (s1.max - s1.min + 1)) + s1.min;
        p2HP = Math.max(0, p2HP - dmg1);

        log += `\n🔸 Turn ${round}:\n`;
        log += `• ${p1Name} activated ${s1.name} (-${dmg1} HP) → ${p2Name}: ${p2HP} HP\n`;

        if (p2HP <= 0) break;

        const s2 = skills[Math.floor(Math.random() * skills.length)];
        const dmg2 = Math.floor(Math.random() * (s2.max - s2.min + 1)) + s2.min;
        p1HP = Math.max(0, p1HP - dmg2);

        log += `• ${p2Name} activated ${s2.name} (-${dmg2} HP) → ${p1Name}: ${p1HP} HP\n`;
        round++;
      }

      const winnerID = p1HP >= p2HP ? senderID : targetID;
      const loserID = winnerID === senderID ? targetID : senderID;
      const winnerName = winnerID === senderID ? p1Name : p2Name;

      const winUser = await usersData.get(winnerID);
      const loseUser = await usersData.get(loserID);

      const winData = winUser.data || {};
      winData.slLevel = (winData.slLevel || 1) + 1;

      await usersData.set(winnerID, { money: (winUser.money || 0) + bet, data: winData });
      await usersData.set(loserID, { money: Math.max(0, (loseUser.money || 0) - bet), data: loseUser.data });

      log += `\n━━━━━━━━━━━━━━━━━━\n` +
             `👑 𝗩𝗜𝗖𝗧𝗢𝗥: ${winnerName}\n` +
             `💵 Won: +$${bet}\n` +
             `📈 Level Up: Lv.${winData.slLevel}`;

      return message.reply(log);
    }

    // DEFAULT MENU
    return message.reply(
      `🖤 𝗦𝗨𝗡𝗚 𝗝𝗜𝗡-𝗪𝗢𝗢 & 𝗦𝗢𝗟𝗢 𝗟𝗘𝗩𝗘𝗟𝗜𝗡𝗚 🖤\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `💠 /${commandName} awaken (Awaken your Hunter Rank)\n` +
      `🌀 /${commandName} raid (Clear Gates & "Arise" Shadows)\n` +
      `📊 /${commandName} status [@tag] (View System Window)\n` +
      `⚔️ /${commandName} battle @tag <bet> (1v1 Hunter Duel)`
    );
  }
};
