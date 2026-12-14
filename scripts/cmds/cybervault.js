if (!process.stderr.clearLine) process.stderr.clearLine = () => {};
if (!process.stderr.cursorTo) process.stderr.cursorTo = () => {};

const fs = require("fs"), path = require("path"), { createCanvas } = require("canvas");

const genCode = n => {
  const d = ["0","1","2","3","4","5","6","7","8","9"];
  for (let i = 9; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d.slice(0, n).join("");
};

async function drawHUD(st) {
  const W = 720, H = 560, cv = createCanvas(W, H), x = cv.getContext("2d");
  const col = st.status === "WIN" ? "#10b981" : st.status === "LOSE" ? "#ef4444" : "#00f0ff";
  x.fillStyle = "#060b19"; x.fillRect(0, 0, W, H);
  x.strokeStyle = col; x.lineWidth = 3; x.strokeRect(14, 14, W - 28, H - 28);
  x.fillStyle = col; x.font = "bold 24px monospace"; x.fillText(`CYBER VAULT // ${st.tier}`, 32, 52);
  x.fillStyle = "#94a3b8"; x.font = "15px monospace";
  x.fillText(`AGENT: ${st.agent.slice(0, 20)} | ATTEMPTS: ${st.history.length}/${st.max}`, 32, 80);

  let y = 125;
  for (let i = 0; i < st.max; i++) {
    const h = st.history[i];
    x.fillStyle = "rgba(15, 23, 42, 0.85)"; x.fillRect(32, y - 24, W - 64, 34);
    x.strokeStyle = h ? col : "#1e293b"; x.lineWidth = 1; x.strokeRect(32, y - 24, W - 64, 34);
    x.font = "bold 17px monospace";
    if (h) {
      x.fillStyle = "#fff"; x.fillText(`#${i + 1}  [ ${h.code.split("").join(" ")} ]`, 48, y);
      x.fillStyle = "#10b981"; x.fillText(`EXACT: ${h.exact}`, 360, y);
      x.fillStyle = "#f59e0b"; x.fillText(`SHIFT: ${h.shift}`, 510, y);
    } else {
      x.fillStyle = "#334155"; x.fillText(`#${i + 1}  [ ${"_ ".repeat(st.digits).trim()} ]   AWAITING PAYLOAD...`, 48, y);
    }
    y += 42;
  }
  const dir = path.join(__dirname, "cache"); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `cv_${Date.now()}.png`);
  fs.writeFileSync(file, cv.toBuffer("image/png"));
  return file;
}

module.exports = {
  config: {
    name: "cybervault", aliases: ["cv", "vault", "hackgame"], version: "1.1", author: "Ry Samir",
    countDown: 5, role: 0, category: "game",
    description: { en: "Neon HUD Cyber Vault hacking game with economy rewards" },
    guide: { en: "{pn} [easy | medium | hard]" }
  },

  onStart: async function ({ event, args, message, usersData, commandName }) {
    try {
      const tiers = {
        easy: { tier: "ALPHA [EASY]", digits: 3, max: 7, reward: 500, ex: "482" },
        medium: { tier: "OMEGA [MEDIUM]", digits: 4, max: 8, reward: 1200, ex: "7194" },
        hard: { tier: "NEXUS [HARD]", digits: 5, max: 9, reward: 3000, ex: "39052" }
      };
      const t = (args[0] || "medium").toLowerCase();
      if (!tiers[t]) return message.reply(`⚠️ Choose: easy, medium, or hard. Example: ${commandName} medium`);

      const cfg = tiers[t], agent = await usersData.getName(event.senderID);
      const state = { ...cfg, secret: genCode(cfg.digits), agent, history: [], status: "ACTIVE" };
      const img = await drawHUD(state);

      const sent = await message.reply({
        body: `⚡ 𝗖𝗬𝗕𝗘𝗥 𝗩𝗔𝗨𝗟𝗧 𝗕𝗥𝗘𝗔𝗖𝗛 ⚡\n━━━━━━━━━━━━━━━━━━\n👤 Agent: ${agent}\n🛡️ Tier: ${cfg.tier}\n🔢 Digits: ${cfg.digits} (Unique)\n🔋 Attempts: ${cfg.max}\n💰 Reward: $${cfg.reward}\n━━━━━━━━━━━━━━━━━━\n💬 Reply with a ${cfg.digits}-digit unique code (e.g. ${cfg.ex})!`,
        attachment: fs.createReadStream(img)
      });
      setTimeout(() => fs.unlink(img, () => {}), 5000);
      global.GoatBot.onReply.set(sent.messageID, { commandName: this.config.name, messageID: sent.messageID, author: event.senderID, state });
    } catch (e) { message.reply(`❌ Error: ${e.message}`); }
  },

  onReply: async function ({ event, Reply, message, usersData }) {
    if (String(event.senderID) !== String(Reply.author)) return message.reply("⛔ Access Denied! Not your terminal.");
    const guess = (event.body || "").trim();
    const st = Reply.state;
    if (!new RegExp(`^\\d{${st.digits}}$`).test(guess) || new Set(guess).size !== st.digits) {
      return message.reply(`⚠️ Enter exactly ${st.digits} UNIQUE digits (0-9) with no spaces!`);
    }
    if (st.history.some(h => h.code === guess)) return message.reply(`⚠️ ${guess} already tested!`);

    let exact = 0, shift = 0;
    for (let i = 0; i < st.digits; i++) {
      if (guess[i] === st.secret[i]) exact++;
      else if (st.secret.includes(guess[i])) shift++;
    }
    st.history.push({ code: guess, exact, shift });
    const left = st.max - st.history.length;

    if (exact === st.digits) {
      st.status = "WIN";
      global.GoatBot.onReply.delete(Reply.messageID);
      const u = await usersData.get(event.senderID);
      const bal = (u.money || 0) + st.reward;
      await usersData.set(event.senderID, { money: bal, data: u.data });
      const img = await drawHUD(st);
      await message.reply({
        body: `🔓 𝗔𝗖𝗖𝗘𝗦𝗦 𝗚𝗥𝗔𝗡𝗧𝗘𝗗!\n━━━━━━━━━━━━━━━━━━\n👤 Agent: ${st.agent}\n🔑 Passcode: ${st.secret}\n⚡ 
