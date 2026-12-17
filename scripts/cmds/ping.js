const os = require("os"),
  https = require("https");

const nowMs = () => Number(process.hrtime.bigint()) / 1e6;

function checkHost(hostname, path = "/") {
  return new Promise(res => {
    const t0 = nowMs();
    const req = https.request({ hostname, port: 443, path, method: "HEAD", timeout: 4000 }, r => {
      r.resume();
      res(Math.round(nowMs() - t0));
    });
    req.on("error", () => res(-1));
    req.on("timeout", () => { req.destroy(); res(-1); });
    req.end();
  });
}

function loopLag() {
  return new Promise(res => {
    const t0 = nowMs();
    setImmediate(() => res(+(nowMs() - t0).toFixed(2)));
  });
}

const fmtUp = s => {
  const d = Math.floor(s / 86400),
    h = Math.floor((s % 86400) / 3600),
    m = Math.floor((s % 3600) / 60),
    sec = Math.floor(s % 60);
  return `${d ? d + "d " : ""}${h}h ${m}m ${sec}s`;
};

const grade = ms =>
  ms < 0 ? "OFFLINE 🔴" :
  ms < 150 ? "ULTRA FAST ⚡" :
  ms < 350 ? "GOOD 🟢" :
  ms < 800 ? "MODERATE 🟡" : "SLOW 🔴";

const makeBar = (percent, size = 10) => {
  const filled = Math.min(size, Math.max(0, Math.round((percent / 100) * size)));
  return "█".repeat(filled) + "░".repeat(size - filled);
};

module.exports = {
  config: {
    name: "ping",
    aliases: ["latency", "ms", "net", "status"],
    version: "26.3",
    author: "Ry Samir",
    countDown: 2,
    role: 0,
    category: "system",
    shortDescription: { en: "Advanced real-time bot & server ping" },
    guide: { en: "{pn}" }
  },

  onStart: async function ({ api, event, message, threadsData, usersData }) {
    try {
      const t0 = nowMs();
      const [fbMs, graphMs, lag] = await Promise.all([
        checkHost("facebook.com", "/favicon.ico"),
        checkHost("https://facebook.com", "/"),
        loopLag()
      ]);
      const botMs = Math.max(1, Math.round(nowMs() - t0));

      const rss = (process.memoryUsage().rss / 1048576).toFixed(1);
      const heapUsed = (process.memoryUsage().heapUsed / 1048576).toFixed(1);
      const heapTotal = (process.memoryUsage().heapTotal / 1048576).toFixed(1);
      const totalMem = os.totalmem() / 1073741824;
      const freeMem = os.freemem() / 1073741824;
      const usedMem = totalMem - freeMem;
      const ramPercent = ((usedMem / totalMem) * 100).toFixed(1);

      const cpus = os.cpus() || [];
      const cpuModel = cpus[0]?.model ? cpus[0].model.replace(/\(R\)|\(TM\)|CPU|@.*$/gi, "").trim() : "Unknown CPU";
      const load = os.loadavg ? os.loadavg()[0].toFixed(2) : "0.00";
      const sysUptime = fmtUp(os.uptime());
      const botUptime = fmtUp(process.uptime());

      const totalThreads = global.db?.allThreadData?.length || (threadsData ? (await threadsData.getAll()).length : "N/A");
      const totalUsers = global.db?.allUserData?.length || (usersData ? (await usersData.getAll()).length : "N/A");
      const totalCmds = global.GoatBot?.commands?.size || "N/A";
      const prefix = global.GoatBot?.config?.prefix || "/";

      const al = global.antiLogoutV26?.on ? "ON 🛡️" : "OFF ⚪";
      const sm = global.safeModeState?.on ? "ON 🟢" : "OFF ⚪";
      const ka = global.keepAliveState?.running && !global.keepAliveState?.manualOff ? "ON 💓" : "OFF ⚪";
      const tb = global.turboBoostV26?.active ? global.turboBoostV26.mode.toUpperCase() + " ⚡" : "OFF ⚪";

      const text =
        `╭───〔 ⚡ 𝗦𝗬𝗦𝗧𝗘𝗠 & 𝗡𝗘𝗧𝗪𝗢𝗥𝗞 𝗣𝗜𝗡𝗚 〕───╮\n` +
        `│\n` +
        `├─📡 𝗟𝗔𝗧𝗘𝗡𝗖𝗬 & 𝗡𝗘𝗧𝗪𝗢𝗥𝗞\n` +
        `│  ├─ 🤖 Bot Process : ${botMs} ms (${grade(botMs)})\n` +
        `│  ├─ 🌐 FB Web Host : ${fbMs >= 0 ? fbMs + " ms (" + grade(fbMs) + ")" : "Timeout 🔴"}\n` +
        `│  ├─ 🔗 FB Graph API: ${graphMs >= 0 ? graphMs + " ms (" + grade(graphMs) + ")" : "Timeout 🔴"}\n` +
        `│  └─ ⚙️ Event Loop  : ${lag} ms\n` +
        `│\n` +
        `├─🖥️ 𝗦𝗘𝗥𝗩𝗘𝗥 & 𝗛𝗔𝗥𝗗𝗪𝗔𝗥𝗘\n` +
        `│  ├─ 🧠 CPU   : ${cpuModel}\n` +
        `│  ├─ 📊 Load  : ${load} (${cpus.length || 1} Cores)\n` +
        `│  ├─ 💾 SysRAM: ${usedMem.toFixed(2)}/${totalMem.toFixed(2)} GB (${ramPercent}%)\n` +
        `│  │         [${makeBar(ramPercent)}]\n` +
        `│  ├─ 📦 BotRAM: ${rss} MB (Heap: ${heapUsed}/${heapTotal} MB)\n` +
        `│  └─ 💻 OS    : ${os.type()} ${os.arch()} (${process.version})\n` +
        `│\n` +
        `├─⏱️ 𝗨𝗣𝗧𝗜𝗠𝗘 & 𝗕𝗢𝗧 𝗦𝗧𝗔𝗧𝗦\n` +
        `│  ├─ 🚀 Bot Uptime : ${botUptime}\n` +
        `│  ├─ 🖥️ Sys Uptime : ${sysUptime}\n` +
        `│  ├─ 👥 Database   : ${totalThreads} Threads | ${totalUsers} Users\n` +
        `│  └─ 🧩 Commands   : ${totalCmds} Loaded (Prefix: ${prefix})\n` +
        `│\n` +
        `├─🛡️ 𝗩𝟮𝟲 𝗖𝗢𝗥𝗘 𝗠𝗢𝗗𝗨𝗟𝗘𝗦\n` +
        `│  ├─ AntiLock : ${al}  │  SafeMode : ${sm}\n` +
        `│  └─ KeepAlive: ${ka}  │  Boost    : ${tb}\n` +
        `│\n` +
        `╰───〔 👑 𝗔𝘂𝘁𝗵𝗼𝗿: 𝗥𝘆 𝗦𝗮𝗺𝗶𝗿 〕───╯`;

      if (message && typeof message.reply === "function") return await message.reply(text);
      return api.sendMessage(text, event.threadID, event.messageID);
    } catch (err) {
      const errMsg = `❌ Ping Error: ${err.message}`;
      if (message && typeof message.reply === "function") return message.reply(errMsg);
      return api.sendMessage(errMsg, event.threadID, event.messageID);
    }
  }
};
