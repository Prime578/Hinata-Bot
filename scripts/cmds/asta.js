module.exports = {
  config: {
    name: "asta",
    aliases: ["blackclover", "grimoire", "antimagic"],
    version: "1.0.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Asta Anti-Magic Battle & Grimoire System"
    },
    longDescription: {
      en: "Train your Anti-Magic, claim a Grimoire, and battle other Magic Knights for money"
    },
    category: "game",
    guide: {
      en: "{pn} battle @mention <bet>\n{pn} train\n{pn} grimoire"
    }
  },

  onStart: async function ({ event, args, message, usersData, commandName }) {
    const { senderID, mentions } = event;
    const subCmd = (args[0] || "").toLowerCase();

    const spells = [
      { name: "Black Slash ⚔️🖤", min: 35, max: 55 },
      { name: "Demon-Slayer Sword: Black Hurricane 🌪️", min: 40, max: 60 },
      { name: "Demon-Dweller: Black Meteorite ☄️", min: 45, max: 65 },
      { name: "Demon-Destroyer: Causality Break 🛡️", min: 30, max: 50 },
      { name: "Black Divider 🗡️⚡", min: 50, max: 70 },
      { name: "Devil Union: Infinite Slash Equinox 😈🔥", min: 60, max: 80 }
    ];

    // 1. GRIMOIRE & SQUAD SELECTOR
    if (subCmd === "grimoire" || subCmd === "squad") {
      const userData = await usersData.get(senderID);
      const data = userData.data || {};

      if (data.bcGrimoire) {
        return message.reply(
          `📕 𝗬𝗢𝗨𝗥 𝗚𝗥𝗜𝗠𝗢𝗜𝗥𝗘 𝗦𝗧𝗔𝗧𝗨𝗦 📕\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `🍀 Grimoire: ${data.bcGrimoire}\n` +
          `🛡️ Magic Squad: ${data.bcSquad}\n` +
          `⚡ Attribute: ${data.bcAttribute}`
        );
      }

      const roll = Math.random() * 100;
      let grimoire, attribute;

      if (roll <= 10) {
        grimoire = "5-Leaf Clover Grimoire 🖤🍀 (Devil Host)";
        attribute = "Anti-Magic";
      } else if (roll <= 30) {
        grimoire = "4-Leaf Clover Grimoire ✨🍀 (Chosen by Mana)";
        attribute = "Wind / Light Magic";
      } else {
        grimoire = "3-Leaf Clover Grimoire 🍀";
        const attrs = ["Fire Magic 🔥", "Water Magic 💧", "Dark Magic 🌑", "Spatial Magic 🌀", "Steel Magic ⚔️"];
        attribute = attrs[Math.floor(Math.random() * attrs.length)];
      }

      const squads = [
        "Black Bulls 🐂🖤",
        "Golden Dawn 🌅✨",
        "Silver Eagles 🦅🤍",
        "Crimson Lion Kings 🦁🔥",
        "Blue Rose Knights 🌹💙"
      ];
      const squad = squads[Math.floor(Math.random() * squads.length)];

      data.bcGrimoire = grimoire;
      data.bcSquad = squad;
      data.bcAttribute = attribute;

      await usersData.set(senderID, {
        money: userData.money || 0,
        data
      });

      return message.reply(
        `📖 𝗚𝗥𝗜𝗠𝗢𝗜𝗥𝗘 𝗔𝗖𝗖𝗘𝗣𝗧𝗔𝗡𝗖𝗘 𝗖𝗘𝗥𝗘𝗠𝗢𝗡𝗬 📖\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🎉 A Grimoire chose you!\n` +
        `🍀 Type: ${grimoire}\n` +
        `⚡ Attribute: ${attribute}\n` +
        `🛡️ Assigned Squad: ${squad}`
      );
    }

    // 2. ANTI-MAGIC WORKOUT / TRAINING
    if (subCmd === "train") {
      const reward = Math.floor(Math.random() * 160) + 100;
      const userData = await usersData.get(senderID);
      const newBal = (userData.money || 0) + reward;

      await usersData.set(senderID, {
        money: newBal,
        data: userData.data
      });

      const workouts = [
        "1,000 One-Handed Pushups 💪",
        "Demon-Slayer Sword Swings in Hage Village 🗡️",
        "Volcano Mana Skin Training 🌋",
        "Nacht's Devil Binding Ritual 😈"
      ];
      const task = workouts[Math.floor(Math.random() * workouts.length)];

      return message.reply(
        `🖤 𝗔𝗡𝗧𝗜-𝗠𝗔𝗚𝗜𝗖 𝗧𝗥𝗔𝗜𝗡𝗜𝗡𝗚 🖤\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🏋️ Drill: ${task}\n` +
        `🔥 "My magic is never giving up!"\n` +
        `💰 Squad Pay: +$${reward}\n` +
        `💵 Current Balance: $${newBal}`
      );
    }

    // 3. 1V1 MAGIC KNIGHT DUEL
    if (subCmd === "battle" || subCmd === "duel" || Object.keys(mentions).length > 0) {
      const mentionIDs = Object.keys(mentions);
      if (mentionIDs.length === 0) {
        return message.reply(`⚔️ Tag a Magic Knight to duel!\nUsage: /${commandName} battle @user <bet>`);
      }

      const targetID = mentionIDs[0];
      if (targetID === senderID) {
        return message.reply("❌ You can't duel yourself!");
      }

      const betArg = args.find(a => !isNaN(a) && Number(a) > 0);
      const bet = betArg ? parseInt(betArg) : 100;

      if (bet < 50) {
        return message.reply("❌ Minimum duel wager is $50!");
      }

      const p1Data = await usersData.get(senderID);
      const p2Data = await usersData.get(targetID);

      if ((p1Data.money || 0) < bet) {
        return message.reply(`❌ Not enough Yul! Your balance: $${p1Data.money || 0}`);
      }
      if ((p2Data.money || 0) < bet) {
        return message.reply(`❌ Your opponent doesn't have $${bet} for this duel!`);
      }

      const p1Name = p1Data.name || "Magic Knight 1";
      const p2Name = p2Data.name || mentions[targetID].replace("@", "");

      // Slight bonus HP if player claimed a 5-leaf grimoire
      let p1HP = p1Data.data?.bcGrimoire?.includes("5-Leaf") ? 170 : 150;
      let p2HP = p2Data.data?.bcGrimoire?.includes("5-Leaf") ? 170 : 150;

      let log = `⚔️ 𝗥𝗢𝗬𝗔𝗟 𝗞𝗡𝗜𝗚𝗛𝗧𝗦 𝗘𝗫𝗔𝗠 𝗗𝗨𝗘𝗟 ⚔️\n` +
                `🍀 ${p1Name} vs ${p2Name}\n` +
                `💰 Wager Pool: $${bet * 2}\n` +
                `━━━━━━━━━━━━━━━━━━\n`;

      let round = 1;
      while (p1HP > 0 && p2HP > 0 && round <= 6) {
        const s1 = spells[Math.floor(Math.random() * spells.length)];
        const dmg1 = Math.floor(Math.random() * (s1.max - s1.min + 1)) + s1.min;
        p2HP = Math.max(0, p2HP - dmg1);

        log += `\n🔸 Turn ${round}:\n`;
        log += `• ${p1Name} unleashed ${s1.name} (-${dmg1} HP) → ${p2Name}: ${p2HP} HP\n`;

        if (p2HP <= 0) break;

        const s2 = spells[Math.floor(Math.random() * spells.length)];
        const dmg2 = Math.floor(Math.random() * (s2.max - s2.min + 1)) + s2.min;
        p1HP = Math.max(0, p1HP - dmg2);

        log += `• ${p2Name} unleashed ${s2.name} (-${dmg2} HP) → ${p1Name}: ${p1HP} HP\n`;
        round++;
      }

      const winnerID = p1HP >= p2HP ? senderID : targetID;
      const loserID = winnerID === senderID ? targetID : senderID;
      const winnerName = winnerID === senderID ? p1Name : p2Name;

      const winUser = await usersData.get(winnerID);
      const loseUser = await usersData.get(loserID);

      await usersData.set(winnerID, { money: (winUser.money || 0) + bet, data: winUser.data });
      await usersData.set(loserID, { money: Math.max(0, (loseUser.money || 0) - bet), data: loseUser.data });

      log += `\n━━━━━━━━━━━━━━━━━━\n` +
             `👑 𝗪𝗜𝗡𝗡𝗘𝗥: ${winnerName}\n` +
             `💵 Prize Won: +$${bet}`;

      return message.reply(log);
    }

    // DEFAULT MENU
    return message.reply(
      `🍀 𝗔𝗦𝗧𝗔 & 𝗕𝗟𝗔𝗖𝗞 𝗖𝗟𝗢𝗩𝗘𝗥 𝗦𝗬𝗦𝗧𝗘𝗠 🍀\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `📖 /${commandName} grimoire (Claim your Grimoire & Squad)\n` +
      `⚔️ /${commandName} battle @tag <bet> (1v1 Duel)\n` +
      `🏋️ /${commandName} train (Earn Anti-Magic cash)`
    );
  }
};
