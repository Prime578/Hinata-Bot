module.exports = {
  config: {
    name: "luffy",
    aliases: ["onepiece", "pirate", "gear5"],
    version: "1.0.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Luffy One Piece Pirate Battle & Devil Fruit System"
    },
    longDescription: {
      en: "Eat a Devil Fruit, train your Haki, raise your Bounty, and battle other pirates for Berries"
    },
    category: "game",
    guide: {
      en: "{pn} battle @mention <bet>\n{pn} train\n{pn} fruit\n{pn} bounty"
    }
  },

  onStart: async function ({ event, args, message, usersData, commandName }) {
    const { senderID, mentions } = event;
    const subCmd = (args[0] || "").toLowerCase();

    const attacks = [
      { name: "Gomu Gomu no Jet Pistol 👊💨", min: 30, max: 45 },
      { name: "Gomu Gomu no Red Hawk 🔥👊", min: 40, max: 55 },
      { name: "Gear 4: Kong Gun 🦍💥", min: 45, max: 65 },
      { name: "Gear 4: King Cobra 🐍⚡", min: 50, max: 70 },
      { name: "Conqueror's Haki Coating: Roc Gatling 🖤⚡", min: 55, max: 75 },
      { name: "Gear 5: Bajrang Gun ☀️✊", min: 65, max: 85 }
    ];

    // 1. DEVIL FRUIT & CREW ROLL
    if (subCmd === "fruit" || subCmd === "devilfruit") {
      const userData = await usersData.get(senderID);
      const data = userData.data || {};

      if (data.opFruit) {
        return message.reply(
          `🏴‍☠️ 𝗬𝗢𝗨𝗥 𝗣𝗜𝗥𝗔𝗧𝗘 𝗣𝗥𝗢𝗙𝗜𝗟𝗘 🏴‍☠️\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `🍈 Devil Fruit: ${data.opFruit}\n` +
          `⛵ Crew: ${data.opCrew}\n` +
          `💰 Bounty: ฿${(data.opBounty || 1000000).toLocaleString()}`
        );
      }

      const roll = Math.random() * 100;
      let fruit;

      if (roll <= 10) {
        fruit = "Hito Hito no Mi, Model: Nika (Mythical Zoan) ☀️🤍";
      } else if (roll <= 30) {
        fruit = "Ope Ope no Mi (Paramecia) 💙🏥";
      } else if (roll <= 50) {
        fruit = "Mera Mera no Mi (Logia) 🔥👊";
      } else if (roll <= 75) {
        fruit = "Gura Gura no Mi (Paramecia) 🌊💥";
      } else {
        fruit = "Gomu Gomu no Mi (Rubber) 👒";
      }

      const crews = [
        "Straw Hat Pirates 👒",
        "Red Hair Pirates 🦰",
        "Heart Pirates 💛",
        "Whitebeard Pirates 🌙",
        "Beast Pirates 🐉"
      ];
      const crew = crews[Math.floor(Math.random() * crews.length)];

      data.opFruit = fruit;
      data.opCrew = crew;
      data.opBounty = 30000000;

      await usersData.set(senderID, {
        money: userData.money || 0,
        data
      });

      return message.reply(
        `🍈 𝗗𝗘𝗩𝗜𝗟 𝗙𝗥𝗨𝗜𝗧 𝗔𝗪𝗔𝗞𝗘𝗡𝗘𝗗 🍈\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🏴‍☠️ You ate: ${fruit}\n` +
        `⛵ Joined: ${crew}\n` +
        `📜 Starting Bounty: ฿30,000,000`
      );
    }

    // 2. BOUNTY POSTER CHECK
    if (subCmd === "bounty" || subCmd === "wanted") {
      const targetID = Object.keys(mentions)[0] || senderID;
      const targetData = await usersData.get(targetID);
      const data = targetData.data || {};
      const name = targetData.name || "Unknown Pirate";

      return message.reply(
        `📜 𝗪𝗔𝗡𝗧𝗘𝗗 — 𝗗𝗘𝗔𝗗 𝗢𝗥 𝗔𝗟𝗜𝗩𝗘 📜\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🏴‍☠️ Pirate: ${name}\n` +
        `🍈 Fruit: ${data.opFruit || "None (Use /luffy fruit)"}\n` +
        `⛵ Crew: ${data.opCrew || "Rookie"}\n` +
        `💰 Bounty: ฿${(data.opBounty || 0).toLocaleString()}`
      );
    }

    // 3. HAKI & MEAT TRAINING
    if (subCmd === "train") {
      const reward = Math.floor(Math.random() * 160) + 100;
      const bountyGain = Math.floor(Math.random() * 5000000) + 2000000;

      const userData = await usersData.get(senderID);
      const data = userData.data || {};
      data.opBounty = (data.opBounty || 0) + bountyGain;

      const newBal = (userData.money || 0) + reward;

      await usersData.set(senderID, {
        money: newBal,
        data
      });

      const drills = [
        "Ryou Haki Training in Udon Prison ⛓️",
        "Eating 500 lbs of Sea King Meat 🍖",
        "Dodging Rayleigh's Blindfolded Strikes 🕶️",
        "Defeating Marine Vice Admirals ⚓"
      ];
      const task = drills[Math.floor(Math.random() * drills.length)];

      return message.reply(
        `👒 𝗣𝗜𝗥𝗔𝗧𝗘 𝗧𝗥𝗔𝗜𝗡𝗜𝗡𝗚 👒\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🔥 Activity: ${task}\n` +
        `🍖 "I'm gonna be King of the Pirates!"\n` +
        `💰 Loot Earned: +$${reward}\n` +
        `📜 Bounty Increased: +฿${bountyGain.toLocaleString()}\n` +
        `💵 Balance: $${newBal}`
      );
    }

    // 4. 1V1 PIRATE CLASH
    if (subCmd === "battle" || subCmd === "fight" || Object.keys(mentions).length > 0) {
      const mentionIDs = Object.keys(mentions);
      if (mentionIDs.length === 0) {
        return message.reply(`⚔️ Tag a pirate to clash!\nUsage: /${commandName} battle @user <bet>`);
      }

      const targetID = mentionIDs[0];
      if (targetID === senderID) {
        return message.reply("❌ You can't fight your own crewmate!");
      }

      const betArg = args.find(a => !isNaN(a) && Number(a) > 0);
      const bet = betArg ? parseInt(betArg) : 100;

      if (bet < 50) {
        return message.reply("❌ Minimum wager is $50!");
      }

      const p1Data = await usersData.get(senderID);
      const p2Data = await usersData.get(targetID);

      if ((p1Data.money || 0) < bet) {
        return message.reply(`❌ Not enough money! Your balance: $${p1Data.money || 0}`);
      }
      if ((p2Data.money || 0) < bet) {
        return message.reply(`❌ Your opponent doesn't have $${bet} for this clash!`);
      }

      const p1Name = p1Data.name || "Pirate 1";
      const p2Name = p2Data.name || mentions[targetID].replace("@", "");

      // Nika fruit grants +25 HP
      let p1HP = p1Data.data?.opFruit?.includes("Nika") ? 175 : 150;
      let p2HP = p2Data.data?.opFruit?.includes("Nika") ? 175 : 150;

      let log = `🏴‍☠️ 𝗚𝗥𝗔𝗡𝗗 𝗟𝗜𝗡𝗘 𝗖𝗟𝗔𝗦𝗛 🏴‍☠️\n` +
                `👒 ${p1Name} vs ${p2Name}\n` +
                `💰 Treasure Pool: $${bet * 2}\n` +
                `━━━━━━━━━━━━━━━━━━\n`;

      let round = 1;
      while (p1HP > 0 && p2HP > 0 && round <= 6) {
        const a1 = attacks[Math.floor(Math.random() * attacks.length)];
        const dmg1 = Math.floor(Math.random() * (a1.max - a1.min + 1)) + a1.min;
        p2HP = Math.max(0, p2HP - dmg1);

        log += `\n🔸 Clash ${round}:\n`;
        log += `• ${p1Name} used ${a1.name} (-${dmg1} HP) → ${p2Name}: ${p2HP} HP\n`;

        if (p2HP <= 0) break;

        const a2 = attacks[Math.floor(Math.random() * attacks.length)];
        const dmg2 = Math.floor(Math.random() * (a2.max - a2.min + 1)) + a2.min;
        p1HP = Math.max(0, p1HP - dmg2);

        log += `• ${p2Name} used ${a2.name} (-${dmg2} HP) → ${p1Name}: ${p1HP} HP\n`;
        round++;
      }

      const winnerID = p1HP >= p2HP ? senderID : targetID;
      const loserID = winnerID === senderID ? targetID : senderID;
      const winnerName = winnerID === senderID ? p1Name : p2Name;

      const winUser = await usersData.get(winnerID);
      const loseUser = await usersData.get(loserID);

      const winData = winUser.data || {};
      winData.opBounty = (winData.opBounty || 0) + 15000000;

      await usersData.set(winnerID, { money: (winUser.money || 0) + bet, data: winData });
      await usersData.set(loserID, { money: Math.max(0, (loseUser.money || 0) - bet), data: loseUser.data });

      log += `\n━━━━━━━━━━━━━━━━━━\n` +
             `👑 𝗩𝗜𝗖𝗧𝗢𝗥: ${winnerName}\n` +
             `💵 Treasure Won: +$${bet}\n` +
             `📜 Bounty Up: +฿15,000,000`;

      return message.reply(log);
    }

    // DEFAULT MENU
    return message.reply(
      `👒 𝗟𝗨𝗙𝗙𝗬 & 𝗢𝗡𝗘 𝗣𝗜𝗘𝗖𝗘 𝗦𝗬𝗦𝗧𝗘𝗠 👒\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `🍈 /${commandName} fruit (Eat a Devil Fruit & join a crew)\n` +
      `📜 /${commandName} bounty [@tag] (Check Wanted poster)\n` +
      `⚔️ /${commandName} battle @tag <bet> (1v1 Pirate Clash)\n` +
      `🍖 /${commandName} train (Earn cash & raise Bounty)`
    );
  }
};
