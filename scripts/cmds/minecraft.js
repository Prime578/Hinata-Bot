const fs = require("fs");
const path = require("path");

const DATA_PATH = path.join(__dirname, "cache", "minecraft_data.json");

function loadData() {
  try {
    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    if (!fs.existsSync(DATA_PATH)) fs.writeFileSync(DATA_PATH, "{}");
    return JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
  } catch {
    return {};
  }
}

function saveData(data) {
  try {
    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
  } catch (e) {}
}

const PICKAXES = [
  { name: "Wooden Pickaxe", cost: 0, mult: 1.0, emoji: "🪵" },
  { name: "Stone Pickaxe", cost: 500, mult: 1.5, emoji: "🪨" },
  { name: "Iron Pickaxe", cost: 2000, mult: 2.2, emoji: "⛓️" },
  { name: "Diamond Pickaxe", cost: 6000, mult: 3.5, emoji: "💎" },
  { name: "Netherite Pickaxe", cost: 15000, mult: 5.0, emoji: "🔥" }
];

const ORES = [
  { name: "Cobblestone", value: 30, weight: 40, emoji: "🪨" },
  { name: "Coal", value: 60, weight: 28, emoji: "⚫" },
  { name: "Iron Ore", value: 130, weight: 16, emoji: "⚪" },
  { name: "Gold Ore", value: 250, weight: 9, emoji: "🟡" },
  { name: "Diamond", value: 600, weight: 5, emoji: "💎" },
  { name: "Ancient Debris", value: 1500, weight: 2, emoji: "🟫" }
];

const MOBS = [
  { name: "Zombie", reward: 220, winChance: 0.75, emoji: "🧟" },
  { name: "Skeleton", reward: 300, winChance: 0.65, emoji: "💀" },
  { name: "Creeper", reward: 450, winChance: 0.50, emoji: "🧨" },
  { name: "Enderman", reward: 750, winChance: 0.35, emoji: "👾" }
];

function getPlayer(db, uid, name) {
  if (!db[uid]) {
    db[uid] = { name: name || "Steve", pickaxe: 0, xp: 0, mined: 0, kills: 0, lastMine: 0 };
  }
  if (name) db[uid].name = name;
  return db[uid];
}

function rollOre() {
  const total = ORES.reduce((sum, o) => sum + o.weight, 0);
  let r = Math.random() * total;
  for (const ore of ORES) {
    if (r < ore.weight) return ore;
    r -= ore.weight;
  }
  return ORES[0];
}

module.exports = {
  config: {
    name: "minecraft",
    aliases: ["mc", "mine"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    description: { en: "Play a Minecraft mining and survival mini-game" },
    category: "game",
    guide: { en: "{pn} mine | fight | upgrade | profile" }
  },

  onStart: async function ({ args, event, message, usersData, prefix, commandName }) {
    const uid = String(event.senderID);
    const userData = await usersData.get(uid);
    const db = loadData();
    const player = getPlayer(db, uid, userData.name);
    const sub = (args[0] || "").toLowerCase();

    // 1. MINE
    if (sub === "mine" || sub === "m") {
      const now = Date.now();
      const cooldown = 15000;
      if (now - player.lastMine < cooldown) {
        const wait = Math.ceil((cooldown - (now - player.lastMine)) / 1000);
        return message.reply(`⏳ You're tired! Wait **${wait}s** before mining again.`);
      }

      const pick = PICKAXES[player.pickaxe];
      const ore = rollOre();
      const earned = Math.round(ore.value * pick.mult);

      player.lastMine = now;
      player.mined += 1;
      player.xp += 10;
      saveData(db);

      const newBal = (userData.money || 0) + earned;
      await usersData.set(uid, { money: newBal, data: userData.data });

      return message.reply(
        `⛏️ 𝗠𝗜𝗡𝗘𝗖𝗥𝗔𝗙𝗧 𝗠𝗜𝗡𝗜𝗡𝗚\n━━━━━━━━━━━━━━━━━━\n` +
        `• Tool: ${pick.emoji} ${pick.name} (${pick.mult}x)\n` +
        `• Found: ${ore.emoji} **${ore.name}**\n` +
        `• Sold for: **$${earned.toLocaleString()}**\n` +
        `• New Balance: **$${newBal.toLocaleString()}**`
      );
    }

    // 2. FIGHT MOB
    if (sub === "fight" || sub === "hunt") {
      const mob = MOBS[Math.floor(Math.random() * MOBS.length)];
      const won = Math.random() < Math.min(0.9, mob.winChance + player.pickaxe * 0.04);

      if (won) {
        player.kills += 1;
        player.xp += 25;
        saveData(db);

        const newBal = (userData.money || 0) + mob.reward;
        await usersData.set(uid, { money: newBal, data: userData.data });

        return message.reply(
          `⚔️ 𝗠𝗢𝗕 𝗕𝗔𝗧𝗧𝗟𝗘 — 𝗩𝗜𝗖𝗧𝗢𝗥𝗬!\n━━━━━━━━━━━━━━━━━━\n` +
          `• Enemy: ${mob.emoji} ${mob.name}\n` +
          `• Loot Earned: **+$${mob.reward.toLocaleString()}**\n` +
          `• Total Kills: **${player.kills}**`
        );
      } else {
        const penalty = Math.min(userData.money || 0, 100);
        const newBal = (userData.money || 0) - penalty;
        await usersData.set(uid, { money: newBal, data: userData.data });

        return message.reply(
          `💀 𝗠𝗢𝗕 𝗕𝗔𝗧𝗧𝗟𝗘 — 𝗗𝗘𝗙𝗘𝗔𝗧!\n━━━━━━━━━━━━━━━━━━\n` +
          `• You were slain by ${mob.emoji} **${mob.name}**!\n` +
          `• Lost: **-$${penalty.toLocaleString()}**`
        );
      }
    }

    // 3. UPGRADE PICKAXE
    if (sub === "upgrade" || sub === "up") {
      const nextIdx = player.pickaxe + 1;
     
