module.exports = {
  config: {
    name: "mines",
    version: "2.0.1",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Play Mines betting game on Messenger"
    },
    longDescription: {
      en: "5x5 Mines betting game with multiplier and cashout"
    },
    category: "game",
    guide: {
      en: "{pn} [bet] [mines 1-24]\nExample: {pn} 100 3"
    }
  },

  onStart: async function ({ message, event, args, usersData, commandName }) {
    const { senderID } = event;
    const bet = parseInt(args[0]);
    const minesCount = args[1] ? parseInt(args[1]) : 3;
    const maxBet = 100000000;

    if (isNaN(bet) || bet < 50) {
      return message.reply("⚠️ Minimum bet is 50$. Example: /mines 100 3");
    }
    if (bet > maxBet) {
      return message.reply(`⚠️ Maximum bet limit is ${maxBet.toLocaleString()}$ (100 Million)!`);
    }
    if (isNaN(minesCount) || minesCount < 1 || minesCount > 24) {
      return message.reply("⚠️ Mines must be between 1 and 24.");
    }

    const userData = await usersData.get(senderID);
    const userMoney = userData.money || 0;

    if (userMoney < bet) {
      return message.reply(`❌ Not enough money! Your balance: ${userMoney.toLocaleString()}$`);
    }

    await usersData.set(senderID, {
      money: userMoney - bet,
      data: userData.data
    });

    const grid = Array(25).fill("gem");
    let placed = 0;
    while (placed < minesCount) {
      const idx = Math.floor(Math.random() * 25);
      if (grid[idx] !== "mine") {
        grid[idx] = "mine";
        placed++;
      }
    }

    const state = {
      commandName,
      author: senderID,
      bet,
      minesCount,
      grid,
      revealed: Array(25).fill(false),
      safeClicks: 0,
      multiplier: 1.0
    };

    const body =
      `💣 𝗠𝗜𝗡𝗘𝗦 𝗚𝗔𝗠𝗘 💣\n━━━━━━━━━━━━━━━\n` +
      `💰 Bet: ${bet.toLocaleString()}$ | 💣 Mines: ${minesCount}\n` +
      `📈 Multiplier: 1.00x\n\n` +
      `${drawBoard(state, false)}\n\n` +
      `👉 Reply 1-25 to dig or "cashout"`;

    return message.reply(body, (err, info) => {
      if (!err) {
        global.GoatBot.onReply.set(info.messageID, {
          ...state,
          messageID: info.messageID
        });
      }
    });
  },

  onReply: async function ({ message, event, Reply, usersData }) {
    if (event.senderID !== Reply.author) return;

    const { senderID } = event;
    const input = (event.body || "").trim().toLowerCase();

    if (["cashout", "cash", "stop", "out"].includes(input)) {
      if (Reply.safeClicks === 0) {
        return message.reply("⚠️ Open at least 1 tile first!");
      }

      global.GoatBot.onReply.delete(Reply.messageID);

      const payout = Math.floor(Reply.bet * Reply.multiplier);
      const userData = await usersData.get(senderID);

      await usersData.set(senderID, {
        money: (userData.money || 0) + payout,
        data: userData.data
      });

      return message.reply(
        `🎉 𝗖𝗔𝗦𝗛𝗘𝗗 𝗢𝗨𝗧! 🎉\n━━━━━━━━━━━━━━━\n` +
        `💎 Gems: ${Reply.safeClicks} | 📈 ${Reply.multiplier.toFixed(2)}x\n` +
        `💵 Won: +${payout.toLocaleString()}$\n\n${drawBoard(Reply, true)}`
      );
    }

    const picks = [...new Set(input.split(/[\s,]+/).map(n => parseInt(n)))];
    if (!picks.length || picks.some(n => isNaN(n) || n < 1 || n > 25)) {
      return message.reply(`⚠️ Reply a number between 1-25 or "cashout".`);
    }

    for (const num of picks) {
      const idx = num - 1;
      if (Reply.revealed[idx]) continue;
      Reply.revealed[idx] = true;

      if (Reply.grid[idx] === "mine") {
        global.GoatBot.onReply.delete(Reply.messageID);
        return message.reply(
          `💥 𝗕𝗢𝗢𝗠! 𝗛𝗜𝗧 𝗔 𝗠𝗜𝗡𝗘! 💥\n━━━━━━━━━━━━━━━\n` +
          `💸 Lost: -${Reply.bet.toLocaleString()}$\n\n${drawBoard(Reply, true)}`
        );
      }

      const remTiles = 25 - Reply.safeClicks;
      const remSafe = (25 - Reply.minesCount) - Reply.safeClicks;
      Reply.safeClicks += 1;
      Reply.multiplier = Number((Reply.multiplier * (remTiles / remSafe) * 0.97).toFixed(2));
      if (Reply.multiplier < 1.05) {
        Reply.multiplier = Number((1 + Reply.safeClicks * 0.1).toFixed(2));
      }
    }

    global.GoatBot.onReply.delete(Reply.messageID);

    const currentWin = Math.floor(Reply.bet * Reply.multiplier);
    const maxSafe = 25 - Reply.minesCount;

    if (Reply.safeClicks >= maxSafe) {
      const userData = await usersData.get(senderID);
      await usersData.set(senderID, {
        money: (userData.money || 0) + currentWin,
        data: userData.data
      });

      return message.reply(
        `👑 𝗕𝗢𝗔𝗥𝗗 𝗖𝗟𝗘𝗔𝗥𝗘𝗗! 👑\n━━━━━━━━━━━━━━━\n` +
        `📈 ${Reply.multiplier.toFixed(2)}x | 💵 Won: +${currentWin.toLocaleString()}$\n\n${drawBoard(Reply, true)}`
      );
    }

    const nextBody =
      `💎 𝗦𝗔𝗙𝗘! (${Reply.safeClicks}/${maxSafe})\n━━━━━━━━━━━━━━━\n` +
      `📈 Multiplier: ${Reply.multiplier.toFixed(2)}x | 💵 Cashout: ${currentWin.toLocaleString()}$\n\n` +
      `${drawBoard(Reply, false)}\n\n` +
      `👉 Reply 1-25 to dig more or "cashout"`;

    return message.reply(nextBody, (err, info) => {
      if (!err) {
        global.GoatBot.onReply.set(info.messageID, {
          ...Reply,
          messageID: info.messageID
        });
      }
    });
  }
};

function drawBoard(state, showAll) {
  const nums = [
    "01", "02", "03", "04", "05",
    "06", "07", "08", "09", "10",
    "11", "12", "13", "14", "15",
    "16", "17", "18", "19", "20",
    "21", "22", "23", "24", "25"
  ];
  let rows = [];
  for (let r = 0; r < 5; r++) {
    let row = [];
    for (let c = 0; c < 5; c++) {
      const i = r * 5 + c;
      if (state.revealed[i]) row.push(state.grid[i] === "mine" ? "💥" : "💎");
      else if (showAll) row.push(state.grid[i] === "mine" ? "💣" : "🔹");
      else row.push(`[${nums[i]}]`);
    }
    rows.push(row.join(" "));
  }
  return rows.join("\n");
}
