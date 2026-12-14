const fs = require("fs-extra");
const path = require("path");
const os = require("os");

let createCanvas;
try { createCanvas = require("canvas").createCanvas; } catch (e) { createCanvas = null; }

module.exports = {
  config: {
    name: "uptime3",
    aliases: ["up3", "status3"],
    version: "3.2",
    author: "👑Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Pro System Telemetry Dashboard" },
    longDescription: { en: "Displays bot, database, and server stats on a sleek dashboard." },
    category: "system",
    guide: { en: "{pn}" }
  },

  onStart: async function ({ message, event, usersData, threadsData }) {
    const startTime = Date.now();
    try {
      const fmt = (s) => `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h ${Math.floor((s % 3600) / 60)}m ${Math.floor(s % 60)}s`;
      let users = "N/A", groups = "N/A";
      try {
        if (usersData?.getAll) users = (await usersData.getAll()).length.toLocaleString();
        if (threadsData?.getAll) groups = (await threadsData.getAll()).length.toLocaleString();
      } catch (e) {}

      const prefix = global.GoatBot?.config?.prefix || "!";
      const botName = global.GoatBot?.config?.nickNameBot || "GoatBot Pro";
      const cmds = global.GoatBot?.commands?.size || "N/A";
      const botUp = fmt(process.uptime());
      const sysUp = fmt(os.uptime());

      const totalMem = os.totalmem() / 1073741824;
      const usedMem = totalMem - (os.freemem() / 1073741824);
      const memPct = Math.min(100, Math.round((usedMem / totalMem) * 100));
      const heapMB = (process.memoryUsage().heapUsed / 1048576).toFixed(1);

      const cpus = os.cpus();
      const cpuModel = cpus[0] ? cpus[0].model.replace(/\(R\)|\(TM\)|CPU|@/gi, "").trim() : "Unknown CPU";
      const cpuCores = cpus.length || 1;
      const cpuPct = Math.min(100, Math.max(4, Math.round(((os.loadavg()[0] || 0.1) / cpuCores) * 100)));
      const ping = Date.now() - startTime;

      const textBody = `⚡ 𝗦𝘆𝘀𝘁𝗲𝗺 𝗧𝗲𝗹𝗲𝗺𝗲𝘁𝗿𝘆 𝘃𝟯.𝟮\n━━━━━━━━━━━━━━━━━━\n⏱️ 𝗕𝗼𝘁 𝗨𝗽𝘁𝗶𝗺𝗲: ${botUp}\n🖥️ 𝗦𝗲𝗿𝘃𝗲𝗿 𝗨𝗽𝘁𝗶𝗺𝗲: ${sysUp}\n📶 𝗣𝗶𝗻𝗴: ${ping}ms\n🧠 𝗥𝗔𝗠: ${usedMem.toFixed(2)}/${totalMem.toFixed(2)} GB (${memPct}%)\n⚙️ 𝗖𝗣𝗨: ${cpuPct}% (${cpuCores} Cores)\n👥 𝗨𝘀𝗲𝗿𝘀: ${users} | 🏘️ 𝗚𝗿𝗼𝘂𝗽𝘀: ${groups}\n👑 𝗗𝗲𝘃: Ry Samir`;

      if (!createCanvas) return message.reply(textBody);

      const W = 900, H = 560;
      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d");

      const box = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      };

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#050814");
      bg.addColorStop(1, "#0f172a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "#00f5d4";
      ctx.lineWidth = 2;
      box(16, 16, W - 32, H - 32, 20);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText("🚀 SYSTEM TELEMETRY v3.2", 44, 65);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "15px sans-serif";
      ctx.fillText(`${botName}  •  Prefix: [ ${prefix} ]  •  Commands: ${cmds}`, 44, 90);

      ctx.fillStyle = "rgba(0, 255, 136, 0.15)";
      box(W - 190, 42, 145, 38, 19);
      ctx.fill();
      ctx.strokeStyle = "#00ff88";
      ctx.stroke();
      ctx.fillStyle = "#00ff88";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText("● ONLINE", W - 165, 66);

      const cards = [
        { t: "BOT UPTIME", v: botUp, s: `Heap: ${heapMB} MB`, c: "#00f5d4", x: 44 },
        { t: "SERVER UPTIME", v: sysUp, s: `${os.platform().toUpperCase()} (${os.arch()})`, c: "#a855f7", x: 324 },
        { t: "LATENCY PING", v: `${ping} ms`, s: ping < 100 ? "Ultra Fast" : "Stable", c: "#00ff88", x: 604 }
      ];

      cards.forEach((c) => {
        ctx.fillStyle = "rgba(30, 41, 59, 0.65)";
        box(c.x, 120, 252, 112, 14);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.stroke();

        ctx.fillStyle = c.c;
        box(c.x + 18, 120, 50, 4, 2);
        ctx.fill();

        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText(c.t, c.x + 18, 150);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 22px sans-serif";
        ctx.fillText(c.v, c.x + 18, 185);

        ctx.fillStyle = c.c;
        ctx.font = "13px sans-serif";
        ctx.fillText(c.s, c.x + 18, 212);
      });

      ctx.fillStyle = "rgba(30, 41, 59, 0.55)";
      box(44, 254, 500, 215, 14);
      ctx.fill();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(`RAM USAGE: ${usedMem.toFixed(2)} / ${totalMem.toFixed(2)} GB (${memPct}%)`, 66, 
