const { getPrefix } = global.utils;

const ENTRY_FEE = 100;
const WIN_REWARD = 350;
const WIN_EXP = 120;

const MOVES = {
  gojo: [
    { name: "Cursed Technique Lapse: Blue", dmg:, emoji: "🔵" },
    { name: "Cursed Technique Reversal: Red", dmg:, emoji: "🔴" },
    { name: "Hollow Technique: Purple", dmg:, emoji: "🟣" },
    { name: "Domain Expansion: Unlimited Void", dmg:, emoji: "🌌" }
  ],
  sukuna: [
    { name: "Dismantle", dmg:, emoji: "🗡️" },
    { name: "Cleave", dmg:, emoji: "🩸" },
    { name: "Divine Flame: Fuga", dmg:, emoji: "🔥" },
    { name: "Domain Expansion: Malevolent Shrine", dmg:, emoji: "⛩️" }
  ]
};

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function makeHpBar(hp, max = 100) {
  const filled = Math.max(0, Math.min(10, Math.round((hp / max) * 10)));
  return "█".repeat(filled) + "░".repeat(10 - filled);
}

async function getUserSafe(usersData, uid) {
  try {
    const data = await usersData.get(uid);
    return data || { name: "Sorcerer", money: 0, exp: 0, data: {} };
  } catch {
    return { name: "Sorcerer", money: 0, exp: 0, data: {} };
  }
}

async function addReward(usersData, uid, moneyDelta, expDelta = 0) {
  try {
    const user = await getUserSafe(usersData, uid);
    await usersData.set(uid, {
      money: Math.max(0, (user.money || 0) + moneyDelta),
      exp: Math.max(0, (user.exp || 0) + expDelta),
      data: user.data || {}
    });
  } catch (e) {
    console.error("GOJOVSUKUNA USERDATA ERROR:", e.message);
  }
}

module.exports = {
  config: {
    name: "gojovsukuna",
    aliases: ["gvs", "gojosukuna", "shinjuku"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Gojo vs Sukuna Domain Clash battle",
      bn: "গোজো বনাম সুকুনা ব্যাটল গেম"
    },
    longDescription: {
      en: "Fight solo as Gojo or Sukuna, or challenge a friend to a 1v1 Shinjuku Showdown.",
      bn: "একাকী গোজো বা সুকুনা হয়ে লড়ুন অথবা বন্ধুকে ১v১ চ্যালেঞ্জ দিন।"
    },
    category: "game",
    guide: {
      en: "{pn} [gojo|sukuna] — Solo battle\n{pn} @mention / reply — 1v1 PvP battle",
      bn: "{pn} [gojo|sukuna] — সোলো ব্যাটল\n{pn} @mention / reply — ১v১ ব্যাটল"
    }
  },

  onStart: async function ({ message, event, args, usersData, commandName }) {
    const { senderID, threadID, mentions, messageReply } = event;
    const prefix = getPrefix(threadID);

    // Check if PvP opponent is mentioned or replied to
    let opponentID = null;
    if (Object.keys(mentions || {}).length > 0) {
      opponentID = Object.keys(mentions)[0];
    } else if (messageReply && messageReply.senderID) {
      opponentID = messageReply.senderID;
    }

    // ================= 1v1 PVP MODE =================
    if (opponentID) {
      if (opponentID === senderID) {
        return message.reply("⚠️ Nijer sathe nije fight kora jabe na! Onno kauke mention ba reply dao.");
      }

      const challenger = await getUserSafe(usersData, senderID);
      const opponent = await getUserSafe(usersData, opponentID);

      if ((challenger.money || 0) < ENTRY_FEE) {
        return message.reply(`❌ Tomar kache kompokkhe $${ENTRY_FEE} thakte hobe battle korar jonno!`);
      }
      if ((opponent.money || 0) < ENTRY_FEE) {
        return message.reply(`❌ ${opponent.name || "Opponent"} er kache $${ENTRY_FEE} nei!`);
      }

      const body =
        `⚔️ 𝗦𝗛𝗜𝗡𝗝𝗨𝗞𝗨 𝗦𝗛𝗢𝗪𝗗𝗢𝗪𝗡 (1v1) ⚔️\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `🔵 𝗦𝗮𝘁𝗼𝗿𝘂 𝗚𝗼𝗷𝗼: ${challenger.name || "Player 1"}\n` +
        `⛩️ 𝗥𝘆𝗼𝗺𝗲𝗻 𝗦𝘂𝗸𝘂𝗻𝗮: ${opponent.name || "Player 2"}\n` +
        `💰 𝗘𝗻𝘁𝗿𝘆 𝗕𝗲𝘁: $${ENTRY_FEE} each\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `👉 ${opponent.name || "Opponent"}, battle accept korte ei message-e **"accept"** likhe reply dao (ar reject korte **"decline"**)!`;

      return message.reply(body, (err, info) => {
        if (err) return;
        global.GoatBot.onReply.set(info.messageID, {
          commandName,
          messageID: info.messageID,
          type: "pvp_invite",
          challengerID: senderID,
          challengerName: challenger.name || "Gojo",
          opponentID,
          opponentName: opponent.name || "Sukuna"
        });
      });
    }

    // ================= SOLO VS AI MODE =================
    const choice = (args[0] || "").toLowerCase();
    if (choice !== "gojo" && choice !== "sukuna") {
      return message.reply(
        `⚡ 𝗚𝗢𝗝𝗢 𝗩𝗦 𝗦𝗨𝗞𝗨𝗡𝗔 ⚡\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `• Solo Fight: \`${prefix}gojovsukuna gojo\` ba \`${prefix}gojovsukuna sukuna\`\n` +
        `• 1v1 PvP: \`${prefix}gojovsukuna @mention\` (ba reply)\n` +
        `💰 Entry: $${ENTRY_FEE} | 🏆 Win: +$${WIN_REWARD} & +${WIN_EXP} EXP`
      );
    }

    const player = await getUserSafe(usersData, senderID);
    if ((player.money || 0) < ENTRY_FEE) {
      return message.reply(`❌ Battle korar jonno kompokkhe $${ENTRY_FEE} lagbe!`);
    }

    await addReward(usersData, senderID, -ENTRY_FEE, 0);

    const playerSide = choice;
    const aiSide = choice === "gojo" ? "sukuna" : "gojo";

    const playerTitle = playerSide === "gojo" ? "🤞 Satoru Gojo" : "⛩️ Ryomen Sukuna";
    const aiTitle = aiSide === "gojo" ? "🤞 Satoru Gojo (BOT)" : "⛩️ Ryomen Sukuna (BOT)";

    let pHp = 100;
    let aHp = 100;
    const logs = [];
    let round = 1;

    while (pHp > 0 && aHp > 0 && round <= 4) {
      const pMove = pick(MOVES[playerSide]);
      const pDmg = randInt(pMove.dmg[0], pMove.dmg[1]);
      aHp = Math.max(0, aHp - pDmg);
      logs.push(`R${round}: ${pMove.emoji} Tumi **${pMove.name}** diye **-${pDmg} HP** damage dile!`);

      if (aHp <= 0) break;

      const aMove = pick(MOVES[aiSide]);
      const aDmg = randInt(aMove.dmg[0], aMove.dmg[1]);
      pHp = Math.max(0, pHp - aDmg);
      logs.push(`R${round}: ${aMove.emoji} Enemy **${aMove.name}** diye **-${aDmg} HP** damage dilo!`);

      round++;
    }

    const playerWon = pHp >= aHp;
    let resultLine = "";

    if (playerWon) {
      await addReward(usersData, senderID, WIN_REWARD, WIN_EXP);
      resultLine = `🏆 𝗩𝗜𝗖𝗧𝗢𝗥𝗬! Tumi jitso!\n🎁 Reward: **+$${WIN_REWARD}** & **+${WIN_EXP} EXP**`;
    } else {
      resultLine = `💀 𝗗𝗘𝗙𝗘𝗔𝗧! Tumi here geso (-$${ENTRY_FEE}).`;
    }

    const report =
      `⚡ 𝗚𝗢𝗝𝗢 𝗩𝗦 𝗦𝗨𝗞𝗨𝗡𝗔 — 𝗥𝗘𝗦𝗨𝗟𝗧 ⚡\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `${playerTitle}: ${pHp}/100 HP\n` +
      `[${makeHpBar(pHp)}]\n\n` +
      `${aiTitle}: ${aHp}/100 HP\n` +
      `[${makeHpBar(aHp)}]\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `📜 𝗕𝗮𝘁𝘁𝗹𝗲 𝗟𝗼𝗴:\n${logs.join("\n")}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `${resultLine}`;

    return message.reply(report);
  },

  onReply: async function ({ message, event, Reply, usersData }) {
    if (Reply.type !== "pvp_invite") return;

    const { challengerID, challengerName, opponentID, opponentName, messageID } = Reply;
    const input = (event.body || "").trim().toLowerCase();

    if (event.senderID !== opponentID) {
      return message.reply("⚠️ Sudhu challenged person ei reply dite parbe!");
    }

    if (input === "decline" || input === "no") {
      global.GoatBot.onReply.delete(messageID);
      return message.reply(`❌ **${opponentName}** challenge decline koreche.`);
    }

    if (input !== "accept" && input !== "yes") return;

    global.GoatBot.onReply.delete(messageID);

    const p1 = await getUserSafe(usersData, challengerID);
    const p2 = await getUserSafe(usersData, opponentID);

    if ((p1.money || 0) < ENTRY_FEE || (p2.money || 0) < ENTRY_FEE) {
      return message.reply(`❌ Dujoner kachei $${ENTRY_FEE} thakte hobe battle shuru korar jonno!`);
    }

    await addReward(usersData, challengerID, -ENTRY_FEE, 0);
    await addReward(usersData, opponentID, -ENTRY_FEE, 0);

    let gojoHp = 100;
    let sukunaHp = 100;
    const logs = [];
    let round = 1;

    while (gojoHp > 0 && sukunaHp > 0 && round <= 4) {
      const gMove = pick(MOVES.gojo);
      const gDmg = randInt(gMove.dmg[0], gMove.dmg[1]);
      sukunaHp = Math.max(0, sukunaHp - gDmg);
      logs.push(`R${round}: ${gMove.emoji} **${challengerName} (Gojo)** used *${gMove.name}* (-${gDmg} HP)`);

      if (sukunaHp <= 0) break;

      const sMove = pick(MOVES.sukuna);
      const sDmg = randInt(sMove.dmg[0], sMove.dmg[1]);
      gojoHp = Math.max(0, gojoHp - sDmg);
      logs.push(`R${round}: ${sMove.emoji} **${opponentName} (Sukuna)** used *${sMove.name}* (-${sDmg} HP)`);

      round++;
    }

    const gojoWins = gojoHp >= sukunaHp;
    const winnerID = gojoWins ? challengerID : opponentID;
    const winnerName = gojoWins ? `${challengerName} (Satoru Gojo)` : `${opponentName} (Ryomen Sukuna)`;
    const pot = ENTRY_FEE * 2 + 150;

    await addReward(usersData, winnerID, pot, WIN_EXP);

    const pvpReport =
      `🔥 𝗦𝗛𝗜𝗡𝗝𝗨𝗞𝗨 1v1 𝗥𝗘𝗦𝗨𝗟𝗧 🔥\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🤞 **${challengerName} (Gojo):** ${gojoHp}/100 HP\n` +
      `[${makeHpBar(gojoHp)}]\n\n` +
      `⛩️ **${opponentName} (Sukuna):** ${sukunaHp}/100 HP\n` +
      `[${makeHpBar(sukunaHp)}]\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `📜 𝗖𝗹𝗮𝘀𝗵 𝗛𝗶𝗴𝗵𝗹𝗶𝗴𝗵𝘁𝘀:\n${logs.join("\n")}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `👑 𝗪𝗜𝗡𝗡𝗘𝗥: **${winnerName}**\n` +
      `💰 Prize: **+$${pot}** & **+${WIN_EXP} EXP**`;

    return message.reply(pvpReport);
  }
};
