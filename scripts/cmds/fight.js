const { createCanvas, loadImage } = require("canvas");
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const TOKEN = "6628568379|c1e620fa708a1d5696fb991c1bde5662";
const pic = uid => `https://graph.facebook.com/${uid}/picture?width=512&height=512&access_token=${TOKEN}`;
const rnd = (a, b) => Math.random() * (b - a) + a;
const pick = a => a[Math.floor(Math.random() * a.length)];

const MOVES = [
  "Dragon Fist", "Thunder Slash", "Shadow Palm", "Galaxy Kick",
  "Spirit Bomb", "Flame Dragon Punch", "Lightning Combo", "Moonlight Strike",
  "Demon Slayer Cut", "Rasengan Smash", "Final Flash", "Meteor Barrage"
];

const STORY = [
  "{w} vanished in a blur and landed a crushing hit on {l}! 💥",
  "The ground shook as {w} unleashed {m} on {l}! 🔥",
  "{l} tried to dodge, but {w} was faster than lightning! ⚡",
  "With a roar, {w} broke through {l}'s guard using {m}! 🌪️",
  "{w} powered up and ended the battle with one perfect blow! ✨"
];

function burst(ctx, cx, cy, spikes, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer * rnd(0.85, 1.1) : inner;
    const a = (Math.PI / spikes) * i;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
}

function avatar(ctx, img, cx, cy, r, color, tilt) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.shadowColor = color;
  ctx.shadowBlur = 40;
  ctx.beginPath();
  ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  if (img) ctx.drawImage(img, -r, -r, r * 2, r * 2);
  else { ctx.fillStyle = "#444"; ctx.fillRect(-r, -r, r * 2, r * 2); }
  ctx.restore();
}

function hpBar(ctx, x, y, w, pct, color, rtl) {
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(x - 4, y - 4, w + 8, 34);
  ctx.fillStyle = "#222";
  ctx.fillRect(x, y, w, 26);
  ctx.fillStyle = color;
  const fw = w * pct;
  ctx.fillRect(rtl ? x + w - fw : x, y, fw, 26);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 26);
}

async function draw(p1, p2, winnerIs1) {
  const W = 1000, H = 600;
  const c = createCanvas(W, H);
  const ctx = c.getContext("2d");

  // background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0b1d51");
  bg.addColorStop(0.5, "#2b0a3d");
  bg.addColorStop(1, "#7a0c0c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // speed lines
  for (let i = 0; i < 170; i++) {
    const a = rnd(0, Math.PI * 2);
    const r1 = rnd(130, 300), r2 = r1 + rnd(150, 600);
    ctx.strokeStyle = `rgba(255,255,255,${rnd(0.08, 0.5)})`;
    ctx.lineWidth = rnd(1, 4);
    ctx.beginPath();
    ctx.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1);
    ctx.lineTo(W / 2 + Math.cos(a) * r2, H / 2 + Math.sin(a) * r2);
    ctx.stroke();
  }

  // team glow
  const gl = ctx.createRadialGradient(230, 300, 20, 230, 300, 320);
  gl.addColorStop(0, "rgba(0,200,255,0.35)"); gl.addColorStop(1, "rgba(0,200,255,0)");
  ctx.fillStyle = gl; ctx.fillRect(0, 0, W / 2, H);
  const gr = ctx.createRadialGradient(770, 300, 20, 770, 300, 320);
  gr.addColorStop(0, "rgba(255,50,50,0.35)"); gr.addColorStop(1, "rgba(255,50,50,0)");
  ctx.fillStyle = gr; ctx.fillRect(W / 2, 0, W / 2, H);

  // slash across the screen
  ctx.save();
  ctx.shadowColor = "#fff"; ctx.shadowBlur = 25;
  ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(80, 560); ctx.lineTo(920, 40); ctx.stroke();
  ctx.restore();

  // avatars
  const [i1, i2] = await Promise.all([p1.img, p2.img]);
  avatar(ctx, i1, 230, 310, 135, "#00d5ff", -0.12);
  avatar(ctx, i2, 770, 310, 135, "#ff3b3b", 0.12);

  // loser KO tint
  const lx = winnerIs1 ? 770 : 230;
  ctx.save();
  ctx.fillStyle = "rgba(120,0,0,0.45)";
  ctx.beginPath(); ctx.arc(lx, 310, 135, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // impact burst + VS
  ctx.save();
  ctx.shadowColor = "#ffcc00"; ctx.shadowBlur = 40;
  burst(ctx, W / 2, 300, 14, 120, 62);
  ctx.fillStyle = "#ffe600"; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = "#ff6a00"; ctx.stroke();
  ctx.restore();
  ctx.font = "bold 74px Arial";
  ctx.textAlign = "center";
  ctx.lineWidth = 8; ctx.strokeStyle = "#000";
  ctx.strokeText("VS", W / 2, 325);
  ctx.fillStyle = "#fff";
  ctx.fillText("VS", W / 2, 325);

  // sound effects
  const sfx = ["BAM!", "BOOM!", "DON!", "ZUDOON!", "POW!", "SLASH!"];
  const spots = [[150, 120, -0.3], [830, 130, 0.3], [420, 500, 0.15], [640, 90, -0.15], [90, 480, 0.25], [900, 500, -0.25]];
  spots.forEach(([x, y, rot], i) => {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.font = `bold ${rnd(34, 52)}px Impact, Arial`;
    ctx.lineWidth = 7; ctx.strokeStyle = "#000";
    ctx.strokeText(sfx[i], 0, 0);
    ctx.fillStyle = i % 2 ? "#ff4d4d" : "#ffe600";
    ctx.fillText(sfx[i], 0, 0);
    ctx.restore();
  });

  // title
  ctx.font = "bold 40px Arial";
  ctx.lineWidth = 6; ctx.strokeStyle = "#000";
  ctx.strokeText("ANIME BATTLE", W / 2, 95);
  ctx.fillStyle = "#fff"; ctx.fillText("ANIME BATTLE", W / 2, 95);

  // HP bars
  hpBar(ctx, 40, 25, 380, winnerIs1 ? rnd(0.45, 0.8) : 0.06, "#00d5ff", false);
  hpBar(ctx, 580, 25, 380, winnerIs1 ? 0.06 : rnd(0.45, 0.8), "#ff3b3b", true);

  // names
  const fit = (t, n = 14) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
  ctx.font = "bold 34px Arial";
  ctx.lineWidth = 6; ctx.strokeStyle = "#000";
  [[fit(p1.name), 230, "#00d5ff"], [fit(p2.name), 770, "#ff6b6b"]].forEach(([t, x, col]) => {
    ctx.strokeText(t, x, 505); ctx.fillStyle = col; ctx.fillText(t, x, 505);
  });

  // winner / KO labels
  ctx.font = "bold 44px Impact, Arial";
  const wx = winnerIs1 ? 230 : 770, kx = winnerIs1 ? 770 : 230;
  ctx.strokeText("WINNER", wx, 560); ctx.fillStyle = "#ffe600"; ctx.fillText("WINNER", wx, 560);
  ctx.strokeText("K.O.", kx, 560); ctx.fillStyle = "#ff2a2a"; ctx.fillText("K.O.", kx, 560);

  return c.toBuffer("image/png");
}

module.exports = {
  config: {
    name: "fight",
    aliases: ["battle", "duel"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 8,
    role: 0,
    shortDescription: "Anime fight with someone",
    longDescription: "Mention someone (or reply to them) and watch an epic anime-style fight.",
    category: "fun",
    guide: "{pn} @mention\n{pn} @user1 @user2\nOr reply to someone's message with {pn}"
  },

  onStart: async function ({ api, event, message, usersData }) {
    const { senderID, mentions, messageReply, threadID, messageID } = event;
    const send = body => (message ? message.reply(body) : api.sendMessage(body, threadID, messageID));

    const ids = Object.keys(mentions || {});
    let id1 = senderID, id2;
    if (ids.length >= 2) { id1 = ids[0]; id2 = ids[1]; }
    else if (ids.length === 1) id2 = ids[0];
    else if (messageReply) id2 = messageReply.senderID;

    if (!id2) return send("⚔️ Mention someone to fight!\nExample: fight @user");
    if (id1 === id2) return send("😅 You can't fight yourself, pick an opponent!");

    const getName = async id => {
      if (mentions && mentions[id]) return mentions[id].replace(/^@/, "");
      try { return (await usersData.getName(id)) || "Fighter"; } catch { return "Fighter"; }
    };
    const load = async id => {
      try {
        const { data } = await axios.get(pic(id), { responseType: "arraybuffer", timeout: 15000 });
        return await loadImage(Buffer.from(data));
      } catch { return null; }
    };

    const [n1, n2] = await Promise.all([getName(id1), getName(id2)]);
    const p1 = { name: n1, img: load(id1) };
    const p2 = { name: n2, img: load(id2) };
    const winnerIs1 = Math.random() < 0.5;
    const [w, l] = winnerIs1 ? [n1, n2] : [n2, n1];
    const move = pick(MOVES);
    const dmg = Math.floor(rnd(60, 99));

    const caption =
      `⚔️ ANIME BATTLE ⚔️\n━━━━━━━━━━━━━━\n` +
      `🥊 ${n1}  VS  ${n2}\n\n` +
      `${pick(STORY).replace(/\{w\}/g, w).replace(/\{l\}/g, l).replace(/\{m\}/g, move)}\n\n` +
      `💥 Finisher: ${move}\n❤️ Damage: ${dmg}%\n🏆 Winner: ${w}\n💀 K.O.: ${l}`;

    const file = path.join(__dirname, "cache", `fight_${Date.now()}.png`);
    try {
      await fs.ensureDir(path.dirname(file));
      fs.writeFileSync(file, await draw(p1, p2, winnerIs1));
      await send({ body: caption, attachment: fs.createReadStream(file) });
    } catch (e) {
      await send(caption);
    } finally {
      fs.remove(file).catch(() => {});
    }
  }
};
