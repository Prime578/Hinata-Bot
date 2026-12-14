module.exports = {
  config: {
    name: "callofduty",
    aliases: ["cod", "warzone", "codm"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 10,
    role: 0,
    shortDescription: {
      en: "Play a Call of Duty Battle Royale drop mini-game"
    },
    longDescription: {
      en: "Drop into Verdansk/Isolated, choose your landing zone, and earn virtual money"
    },
    category: "game",
    guide: {
      en: "{pn} <bet amount>"
    }
  },

  onStart: async function ({ message, event, args, usersData, commandName }) {
    const { senderID } = event;
    const bet = parseInt(args[0]);

    if (!bet || isNaN(bet) || bet < 50) {
      return message.reply("🪖 Usage: .callofduty <bet amount>\nMinimum bet is $50.");
    }

    const userData = await usersData.get(senderID);
    const currentMoney = userData.money || 0;

    if (currentMoney < bet) {
      return message.reply(`❌ Not enough balance! You currently have $${currentMoney.toLocaleString()}.`);
    }

    await usersData.set(senderID, {
      money: currentMoney - bet,
      data: userData.data
    });

    const msg =
      `🚁 𝗖𝗔𝗟𝗟 𝗢𝗙 𝗗𝗨𝗧𝗬: 𝗪𝗔𝗥𝗭𝗢𝗡𝗘\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `💰 Entry Bet: $${bet.toLocaleString()}\n\n` +
      `Choose your drop zone by replying with 1, 2, or 3:\n` +
      `1️⃣ Superstore (High Risk • 3x Payout)\n` +
      `2️⃣ Military Base (Medium Risk • 2x Payout)\n` +
      `3️⃣ Farmland (Low Risk • 1.5x Payout)`;

    return message.reply(msg, (err, info) => {
      if (!err) {
        global.GoatBot.onReply.set(info.messageID, {
          commandName,
          messageID: info.messageID,
          author: senderID,
          bet
        });
      }
    });
  },

  onReply: async function ({ message, event, Reply, usersData }) {
    const { senderID, body } = event;
    if (senderID !== Reply.author) return;

    const choice = body.trim();
    if (!["1", "2", "3"].includes(choice)) {
      return message.reply("⚠️ Reply with 1, 2, or 3 to select your drop zone.");
    }

    global.GoatBot.onReply.delete(Reply.messageID);

    const zones = {
      "1": { name: "Superstore", winChance: 0.35, multiplier: 3 },
      "2": { name: "Military Base", winChance: 0.55, multiplier: 2 },
      "3": { name: "Farmland", winChance: 0.75, multiplier: 1.5 }
    };

    const selected = zones[choice];
    const survived = Math.random() < selected.winChance;
    const userData = await usersData.get(senderID);

    if (survived) {
      const winnings = Math.floor(Reply.bet * selected.multiplier);
      const newBalance = (userData.money || 0) + winnings;

      await usersData.set(senderID, {
        money: newBalance,
        data: userData.data
      });

      const winLines = [
        "🎯 Squad wiped! You secured the loadout drop.",
        "🔥 Called in a Precision Airstrike and cleared the zone!",
        "🏆 Warzone Victory! Chopper extracted you safely."
      ];
      const line = winLines[Math.floor(Math.random() * winLines.length)];

      return message.reply(
        `✅ 𝗠𝗜𝗦𝗦𝗜𝗢𝗡 𝗔𝗖𝗖𝗢𝗠𝗣𝗟𝗜𝗦𝗛𝗘𝗗\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `📍 Drop Zone: ${selected.name}\n` +
        `${line}\n\n` +
        `💵 Won: +$${winnings.toLocaleString()} (${selected.multiplier}x)\n` +
        `💳 Balance: $${newBalance.toLocaleString()}`
      );
    } else {
      const lossLines = [
        "💀 Sniped from the rooftop right after landing!",
        "💥 Eliminated in the Gulag. Better luck next drop.",
        "☠️ Caught in the gas storm with no gas mask."
      ];
      const line = lossLines[Math.floor(Math.random() * lossLines.length)];

      return message.reply(
        `❌ 𝗞𝗜𝗔 (𝗞𝗶𝗹𝗹𝗲𝗱 𝗜𝗻 𝗔𝗰𝘁𝗶𝗼𝗻)\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `📍 Drop Zone: ${selected.name}\n` +
        `${line}\n\n` +
        `💸 Lost: -$${Reply.bet.toLocaleString()}\n` +
        `💳 Balance: $${(userData.money || 0).toLocaleString()}`
      );
    }
  }
};
