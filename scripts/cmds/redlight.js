const activeGames = new Map();

module.exports = {
  config: {
    name: "redlight",
    aliases: ["rlgl", "squidgame"],
    version: "1.0.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Play Red Light, Green Light to win money"
    },
    longDescription: {
      en: "Squid Game style Red Light, Green Light. Reach 100m without moving on a Red Light!"
    },
    category: "game",
    guide: {
      en: "{pn} <bet amount>\nExample: {pn} 500"
    }
  },

  onStart: async function ({ message, event, args, usersData }) {
    const { senderID, threadID } = event;
    const gameKey = `${threadID}_${senderID}`;

    if (activeGames.has(gameKey)) {
      return message.reply("⚠️ You already have an active Red Light, Green Light game! Reply to your game message to play.");
    }

    const bet = parseInt(args[0]);
    if (isNaN(bet) || bet < 50) {
      return message.reply("❌ Please enter a valid bet amount (minimum 50$).");
    }

    const userData = await usersData.get(senderID);
    const userMoney = userData.money || 0;

    if (userMoney < bet) {
      return message.reply(`❌ You don't have enough money! Your balance: ${userMoney}$`);
    }

    // Deduct bet upfront
    await usersData.set(senderID, {
      money: userMoney - bet,
      data: userData.data
    });

    const gameState = {
      bet,
      distance: 0,
      target: 100,
      light: "GREEN",
      turn: 1
    };

    const startMsg = await message.reply(
      `🚦 𝗥𝗘𝗗 𝗟𝗜𝗚𝗛𝗧, 𝗚𝗥𝗘𝗘𝗡 𝗟𝗜𝗚𝗛𝗧 🚦\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `💰 Bet: ${bet}$\n` +
      `🏁 Goal: ${gameState.target}m | Current: 0m\n` +
      `💡 Current Signal: 🟢 GREEN LIGHT!\n\n` +
      `👉 Reply with:\n` +
      `• "run" (Sprint: +20m to +35m, high risk)\n` +
      `• "walk" (Steady: +10m to +18m, low risk)\n` +
      `• "stop" (Stay still: 0m, 100% safe)`
    );

    global.GoatBot.onReply.set(startMsg.messageID, {
      commandName: this.config.name,
      messageID: startMsg.messageID,
      author: senderID,
      gameKey
    });

    activeGames.set(gameKey, gameState);
  },

  onReply: async function ({ message, event, Reply, usersData }) {
    const { senderID, body } = event;
    if (senderID !== Reply.author) return;

    const game = activeGames.get(Reply.gameKey);
    if (!game) {
      return message.reply("❌ This game session has expired.");
    }

    const action = body.trim().toLowerCase();
    if (!["run", "walk", "stop"].includes(action)) {
      return message.reply("⚠️ Invalid move! Reply with **run**, **walk**, or **stop**.");
    }

    // Remove old reply listener
    global.GoatBot.onReply.delete(Reply.messageID);

    // Determine if the doll turns around (Red Light chance)
    const redLightChance = action === "run" ? 0.45 : action === "walk" ? 0.25 : 0.35;
    const isRedLight = Math.random() < redLightChance;

    if (isRedLight && action !== "stop") {
      activeGames.delete(Reply.gameKey);
      return message.reply(
        `🔴 𝗥𝗘𝗗 𝗟𝗜𝗚𝗛𝗧! 🔫\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `💀 The doll caught you moving while trying to **${action}**!\n` +
        `📏 Distance reached: ${game.distance}m / ${game.target}m\n` +
        `💸 You lost your bet of **${game.bet}$**!`
      );
    }

    let moved = 0;
    if (action === "run") {
      moved = Math.floor(Math.random() * 16) + 20; // 20 - 35m
    } else if (action === "walk") {
      moved = Math.floor(Math.random() * 9) + 10; // 10 - 18m
    }

    game.distance += moved;
    game.turn += 1;

    // Check Win Condition
    if (game.distance >= game.target) {
      activeGames.delete(Reply.gameKey);
      const reward = game.bet * 2;
      const userData = await usersData.get(senderID);
      await usersData.set(senderID, {
        money: (userData.money || 0) + reward,
        data: userData.data
      });

      return message.reply(
        `🏆 𝗬𝗢𝗨 𝗦𝗨𝗥𝗩𝗜𝗩𝗘𝗗! 🏆\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🎉 You crossed the ${game.target}m finish line!\n` +
        `💰 Winnings: **+${reward}$** (2x Bet)\n` +
        `💵 New Balance: ${(userData.money || 0) + reward}$`
      );
    }

    // Continue Game
    const statusText = isRedLight
      ? `🔴 RED LIGHT! Good thing you stopped in time!`
      : `🟢 GREEN LIGHT! You moved +${moved}m safely.`;

    const nextMsg = await message.reply(
      `🚦 𝗥𝗘𝗗 𝗟𝗜𝗚𝗛𝗧, 𝗚𝗥𝗘𝗘𝗡 𝗟𝗜𝗚𝗛𝗧 (Turn ${game.turn})\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `${statusText}\n` +
      `📏 Progress: **${game.distance}m / ${game.target}m**\n\n` +
      `👉 Reply with **run**, **walk**, or **stop**:`
    );

    global.GoatBot.onReply.set(nextMsg.messageID, {
      commandName: this.config.name,
      messageID: nextMsg.messageID,
      author: senderID,
      gameKey
    });
  }
};
