if (!process.stderr.clearLine) process.stderr.clearLine = () => {};
if (!process.stderr.cursorTo) process.stderr.cursorTo = () => {};

const os = require("os");

const fmt = s => `${Math.floor(s / 86400)}d ${Math.floor(s % 86400 / 3600)}h ${Math.floor(s % 3600 / 60)}m ${Math.floor(s % 60)}s`;
const bar = (p, l = 10) => "█".repeat(Math.max(0, Math.round(p / 100 * l))) + "░".repeat(Math.max(0, l - Math.round(p / 100 * l)));

module.exports = {
  config: {
    name: "monitor",
    aliases: ["sysinfo", "botstats", "health", "mon"],
    version: "1.3",
    author: "👑Ry Samir",
    countDown: 5,
    role: 2,
    description: { en: "Monitor bot health, ping, CPU, and memory" },
    category: "system",
    guide: { en: "{pn}" }
  },

  onStart: async function ({ message, api, event, threadsData, usersData }) {
    const start = Date.now();
    const wait = await message.reply("🔄 𝗖𝗵𝗲𝗰𝗸𝗶𝗻𝗴 𝘀𝘆𝘀𝘁𝗲𝗺 𝗵𝗲𝗮𝗹𝘁𝗵...");
    const ping = Date.now() - start;

    try {
      const totMem = os.totalmem() / 1073741824;
      const usedMem = totMem - os.freemem() / 1073741824;
      const memPct = (usedMem / totMem * 100).toFixed(1);
      const botRam = (process.memoryUsage().rss / 1048576).toFixed(2);

      const cpus = os.cpus();
      const model = cpus[0] ? cpus[0].model.trim().slice(0, 26) : "Unknown";
      const cores = cpus.length || 1;
      const cpuPct = Math.min(100, os.loadavg()[0] / cores * 100).toFixed(1);

      const users = await usersData.getAll();
      const threads = await threadsData.getAll();
      const cmds = global.GoatBot?.commands?.size || 0;
      const events = global.GoatBot?.eventCommands?.size || 0;

      const status = (ping > 800 || memPct > 90) ? "🔴 𝗛𝗶𝗴𝗵 𝗟𝗼𝗮𝗱" : (ping > 400 || memPct > 75) ? "🟡 𝗠𝗼𝗱𝗲𝗿𝗮𝘁𝗲" : "🟢 𝗢𝗽𝘁𝗶𝗺𝗮𝗹";

      const report =
        `📊 𝗕𝗢𝗧 & 𝗦𝗬𝗦𝗧𝗘𝗠 𝗠𝗢𝗡𝗜𝗧𝗢𝗥\n━━━━━━━━━━━━━━━━━━━━\n` +
        `🩺 𝗦𝘁𝗮𝘁𝘂𝘀: ${status}\n⚡ 𝗣𝗶𝗻𝗴: ${ping}ms\n` +
        `⏱️ 𝗕𝗼𝘁 𝗨𝗽𝘁𝗶𝗺𝗲: ${fmt(process.uptime())}\n🖥️ 𝗦𝘆𝘀 𝗨𝗽𝘁𝗶𝗺𝗲: ${fmt(os.uptime())}\n\n` +
        `🧠 𝗠𝗲𝗺𝗼𝗿𝘆 (𝗥𝗔𝗠):\n• 𝗕𝗼𝘁: ${botRam} MB\n• 𝗦𝘆𝘀𝘁𝗲𝗺: ${usedMem.toFixed(2)}/${totMem.toFixed(2)} GB (${memPct}%)\n• [${bar(memPct)}]\n\n` +
        `⚙️ 𝗖𝗣𝗨 & 𝗢𝗦:\n• ${model}... (${cores} Cores | ${cpuPct}%)\n• ${os.type()} (${os.arch()}) | Node ${process.version}\n\n` +
        `🗄️ 𝗗𝗮𝘁𝗮𝗯𝗮𝘀𝗲:\n• 𝗨𝘀𝗲𝗿𝘀: ${users.length} | 𝗚𝗿𝗼𝘂𝗽𝘀: ${threads.length}\n• 𝗖𝗺𝗱𝘀: ${cmds} | 𝗘𝘃𝗲𝗻𝘁𝘀: ${events}\n` +
        `━━━━━━━━━━━━━━━━━━━━\n👨‍💻 𝗗𝗲𝘃𝗲𝗹𝗼𝗽𝗲𝗿: 👑Ry Samir`;

      await api.editMessage(report, wait.messageID, event.threadID);
    } catch (e) {
      await api.editMessage(`❌ Error: ${e.message}`, wait.messageID, event.threadID);
    }
  }
};
