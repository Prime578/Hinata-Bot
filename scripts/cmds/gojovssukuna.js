if (!process.stderr.clearLine) process.stderr.clearLine = () => {};
if (!process.stderr.cursorTo) process.stderr.cursorTo = () => {};

const { getPrefix } = global.utils;
const FEE = 100, REWARD = 350, EXP = 120;

const MOVES = {
  gojo: [
    { name: "Cursed Technique Lapse: Blue", min: 18, max: 28, emoji: "🔵" },
    { name: "Cursed Technique Reversal: Red", min: 22, max: 32, emoji: "🔴" },
    { name: "Hollow Technique: Purple", min: 28, max: 40, emoji: "🟣" },
    { name: "Domain Expansion: Unlimited Void", min: 32, max: 45, emoji: "🌌" }
  ],
  sukuna: [
    { name: "Dismantle", min: 18, max: 28, emoji: "🗡️" },
    { name: "Cleave", min: 22, max: 32, emoji: "🩸" },
    { name: "Divine Flame: Fuga", min: 28, max: 40, emoji: "🔥" },
    { name: "Domain Expansion: Malevolent Shrine", min: 32, max: 45, emoji: "⛩️" }
  ]
};

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const bar = hp => { const f = Math.max(0, Math.min(10, Math.round(hp / 10))); return "█".repeat(f) + "░".repeat(10 - f); };

async function getU(usersData, uid) {
  try { return (await usersData.get(uid)) || { name: "Sorcerer", money: 0, exp: 0, data: {} }; }
  catch { return { name: "Sorcerer", money: 0, exp: 0, data: {} }; }
}

async function addU(usersData, uid, m, e = 0) {
  try {
    const u = await getU(usersData, uid);
    await usersData.set(uid, { money: Math.max(0, (u.money || 0) + m), exp: Math.max(0, (u.exp || 0) + e), data: u.data || {} });
  } catch {}
}

module.exports = {
  config: {
    name: "gojovsukuna", aliases: ["gvs", "gojosukuna", "shinjuku"], version: "1.2", author: "Ry Samir",
    countDown: 5, role: 0, category: "game",
    description: { en: "Gojo vs Sukuna Domain Clash battle" },
    guide: { en: "{pn} [gojo|sukuna] | @mention/reply for 1v1" }
  },

  onStart: async function ({ message, event, args, usersData, commandName }) {
    const { senderID, threadID, mentions, messageReply } = event;
    const prefix = getPrefix(threadID);
    const oppID = Object.keys(mentions || {})[0] || messageReply?.senderID || null;

    if (oppID) {
      if (oppID === senderID) return message.reply("⚠️ Nijer sathe nije fight kora jabe na!");
      const p1 = await getU(usersData, senderID), p2 = await getU(usersData, oppID);
      if ((p1.money || 0) < FEE) return message.reply(`❌ Tomar kache kompokkhe $${FEE} lagbe!`);
      if ((p2.money || 0) < FEE) return message.reply(`❌ ${p2.name || "Opponent"} er kache $${FEE} nei!`);

      const body = `⚔️ 𝗦𝗛𝗜𝗡𝗝𝗨𝗞𝗨 𝗦𝗛𝗢𝗪𝗗𝗢𝗪𝗡 (1v1) ⚔️\n━━━━━━━━━━━━━━━━━━\n🔵 𝗚𝗼𝗷𝗼: ${p1.name}\n⛩️ 𝗦𝘂𝗸𝘂𝗻𝗮: ${p2.name}\n💰 𝗕𝗲𝘁: $${FEE} each\n━━━━━━━━━━━━━━━━━━\n👉 ${p2.name}, accept korte **"accept"** likhe reply dao!`;
      return message.reply(body, (err, info) => {
        if (!err) global.GoatBot.onReply.set(info.messageID, { commandName, messageID: info.messageID, type: "pvp", p1ID: senderID, p1Name: p1.name || "Gojo", p2ID: oppID, p2Name: p2.name || "Sukuna" });
      });
    }

    const side = (args[0] || "").toLowerCase();
    if (side !== "gojo" && side !== "sukuna") {
      return message.reply(`⚡ 𝗚𝗢𝗝𝗢 𝗩𝗦 𝗦𝗨𝗞𝗨𝗡𝗔 ⚡\n• Solo: \`${prefix}gojovsukuna gojo\` ba \`sukuna\`\n• 1v1 PvP: \`${prefix}gojovsukuna @mention\`\n💰 Entry: $${FEE} | 🏆 Win: +$${REWARD} & +${EXP} EXP`);
    }

    const player = await getU(usersData, senderID);
    if ((player.money || 0) < FEE) return message.reply(`❌ Battle korar jonno $${FEE} lagbe!`);
    await addU(usersData, senderID, -FEE, 0);

    const aiSide = side === "gojo" ? "sukuna" : "gojo";
    let pHp = 100, aHp = 100, logs = [];
    for (let r = 1; r <= 4 && pHp > 0 && aHp > 0; r++) {
      const pm = pick(MOVES[side]), pd = rand(pm.min, pm.max);
      aHp = Math.max(0, aHp - pd);
      logs.push(`R${r}: ${pm.emoji} Tumi **${pm.name}** (-${pd} HP)`);
      if (aHp <= 0) break;
      const am = pick(MOVES[aiSide]), ad = rand(am.min, am.max);
      pHp = Math.max(0, pHp - ad);
      logs.push(`R${r}: ${am.emoji} Bot **${am.name}** (-${ad} HP)`);
    }

    const won = pHp >= aHp;
    if (won) await addU(usersData, senderID, REWARD, EXP);
    return message.reply(
      `⚡ 𝗚𝗢𝗝𝗢 𝗩𝗦 𝗦𝗨𝗞𝗨𝗡𝗔 — 𝗥𝗘𝗦𝗨𝗟𝗧 ⚡\n━━━━━━━━━━━━━━━━━━\n` +
      `${side === "gojo" ? "🤞 Gojo" : "⛩️ Sukuna"} (You): ${pHp}/100 HP [${bar(pHp)}]\n` +
      `${aiSide === "gojo" ? "🤞 Gojo" : "⛩️ Sukuna"} (Bot): ${aHp}/100 HP [${bar(aHp)}]\n━━━━━━━━━━━━━━━━━━\n` +
      `${logs.join("\n")}\n━━━━━━━━━━━━━━━━━━\n` +
      (won ? `🏆 𝗩𝗜𝗖𝗧𝗢𝗥𝗬! +$${REWARD} & +${EXP} EXP` : `💀 𝗗𝗘𝗙𝗘𝗔𝗧! (-$${FEE})`)
    );
  },

  onReply: async function ({ message, event, Reply, usersData }) {
    if (Reply.type !== "pvp" || event.senderID !== Reply.p2ID) return;
    const ans = (event.body || "").trim().toLowerCase();
    if (ans === "decline" || ans === "no") {
      global.GoatBot.onReply.delete(Reply.messageID);
      return message.r
