const fs = require("fs-extra");
const os = require("os");
const path = require("path");

const tmpDir = path.join(__dirname, "tmp");
const flagFile = path.join(tmpDir, "reboot.json");

function formatUptime(totalSeconds) {
  totalSeconds = Math.floor(totalSeconds);
  const d = Math.floor(totalSeconds / 86400);
  const h = Math.floor((totalSeconds % 86400) / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${d}d ${h}h ${m}m ${s}s`;
}

function mb(bytes) {
  return (bytes / 1024 / 1024).toFixed(1);
}

function getStats() {
  const mem = process.memoryUsage();
  return {
    ram: `${mb(mem.rss)} MB`,
    heap: `${mb(mem.heapUsed)} / ${mb(mem.heapTotal)} MB`,
    system: `${mb(os.totalmem() - os.freemem())} / ${mb(os.totalmem())} MB`,
    node: process.version,
    platform: `${os.type()} ${os.arch()}`,
    cpu: os.cpus()[0] ? os.cpus()[0].model.trim() : "Unknown",
    pid: process.pid
  };
}

function getCommandCount() {
  try {
    return global.GoatBot.commands.size;
  } catch {
    return null;
  }
}

module.exports = {
  config: {
    name: "reboot",
    aliases: ["restart", "rs"],
    version: "1.1",
    author: "Ry Samir",
    countDown: 5,
    role: 2,
    description: {
      en: "Reboot the bot and show detailed status"
    },
    category: "owner",
    guide: {
      en: "{pn}"
    }
  },

  // Runs when the bot starts: confirm the reboot in the chat that requested it
  onLoad: async function ({ api }) {
    try {
      if (!fs.existsSync(flagFile)) return;

      const data = fs.readJsonSync(flagFile);
      fs.unlinkSync(flagFile);

      const s = getStats();
      const seconds = ((Date.now() - data.startedAt) / 1000).toFixed(2);
      const cmds = getCommandCount();
      const now = new Date().toLocaleString("en-GB", { timeZone: data.timeZone });

      const text =
        "✅ | Bot rebooted successfully!\n" +
        "━━━━━━━━━━━━━━━━━━\n" +
        `⏰ Time taken: ${seconds}s\n` +
        `📅 Back online: ${now}\n` +
        `👤 Requested by: ${data.requester}\n` +
        `🕒 Previous uptime: ${data.prevUptime}\n` +
        (cmds !== null ? `📦 Commands loaded: ${cmds}\n` : "") +
        `🆔 Old PID: ${data.pid} ➜ New PID: ${s.pid}\n` +
        `💾 RAM now: ${s.ram} (was ${data.prevRam})\n` +
        `🟢 Node: ${s.node}`;

      await api.sendMessage(text, data.threadID);
    } catch (err) {
      console.error("[reboot.js] onLoad error:", err);
    }
  },

  onStart: async function ({ message, event, usersData }) {
    try {
      const s = getStats();
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

      let requester = event.senderID;
      try {
        if (usersData && usersData.getName) {
          requester = (await usersData.getName(event.senderID)) || requester;
        }
      } catch {}

      const prevUptime = formatUptime(process.uptime());

      fs.ensureDirSync(tmpDir);
      fs.writeJsonSync(flagFile, {
        threadID: event.threadID,
        startedAt: Date.now(),
        requester,
        prevUptime,
        prevRam: s.ram,
        pid: s.pid,
        timeZone
      });

      const text =
        "🔄 | Rebooting the bot, please wait...\n" +
        "━━━━━━━━━━━━━━━━━━\n" +
        `👤 Requested by: ${requester}\n` +
        `🕒 Uptime: ${prevUptime}\n` +
        `💾 RAM: ${s.ram}\n` +
        `🧠 Heap: ${s.heap}\n` +
        `🖥️ System RAM: ${s.system}\n` +
        `⚙️ CPU: ${s.cpu}\n` +
        `🌐 Platform: ${s.platform}\n` +
        `🟢 Node: ${s.node}\n` +
        `🆔 PID: ${s.pid}`;

      await message.reply(text);

      // Exit code 2 tells GoatBot-style launchers to restart the process
      process.exit(2);
    } catch (err) {
      console.error("[reboot.js] error:", err);
      message.reply("❌ | Failed to reboot the bot.");
    }
  }
};
