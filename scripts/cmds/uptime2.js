const fs = require("fs-extra");
const path = require("path");
const os = require("os");
const { createCanvas } = require("canvas");

module.exports = {
  config: {
    name: "uptime2",
    aliases: ["up2", "status2"],
    version: "2.1",
    author: "👑Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Bot Uptime & System Dashboard"
    },
    longDescription: {
      en: "Displays real-time bot and server statistics on a sleek neon dashboard image."
    },
    category: "system",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ message, event }) {
    const startTime = Date.now();

    try {
      // Format Uptime Helper
      const formatUptime = (seconds) => {
        const d = Math.floor(seconds / 86400);
        const h = Math.floor((seconds % 86400) / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        return `${d}d ${h}h ${m}m ${s}s`;
      };

      // System & Bot Stats
      const botUptime = formatUptime(process.uptime());
      const sysUptime = formatUptime(os.uptime());
      const ping = Date.now() - startTime;

      const totalMem = os.totalmem() / 1024 / 1024 / 1024;
      const freeMem = os.freemem() / 1024 / 1024 / 1024;
      const usedMem = totalMem - freeMem;
      const memPercent = Math.min(100, Math.round((usedMem / totalMem) * 100));

      const cpus = os.cpus();
      const cpuModel = cpus[0] ? cpus[0].model.split("@")[0].trim() : "Unknown CPU";
      const cpuCores = cpus.length;
      const loadAvg = os.loadavg()[0];
      const cpuPercent = Math.min(100, Math.max(5, Math.round((loadAvg / cpuCores) * 100)));

      // High-Res Canvas Setup
      const width = 850;
      const height = 490;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // Helper for Rounded Rectangles
      function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      }

      // 1. Deep Cyber Gradient Background
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, "#050814");
      bgGrad.addColorStop(0.5, "#0b1124");
      bgGrad.addColorStop(1, "#111936");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Ambient Corner Glows
      const glow1 = ctx.createRadialGradient(120, 90, 10, 120, 90, 260);
      glow1.addColorStop(0, "rgba(0, 243, 255, 0.14)");
      glow1.addColorStop(1, "rgba(0, 243, 255, 0)");
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, width, height);

      const glow2 = ctx.createRadialGradient(width - 120, height - 90, 10, width - 120, height - 90, 260);
      glow2.addColorStop(0, "rgba(168, 85, 247, 0.14)");
      glow2.addColorStop(1, "rgba(168, 85, 247, 0)");
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, width, height);

      // 3. Subtle Tech Grid
      ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 42) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 42) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // 4. Outer Glowing Border
      ctx.save();
      ctx.shadowColor = "rgba(0, 243, 255, 0.45)";
      ctx.shadowBlur = 15;
      ctx.strokeStyle = "#00f3ff";
      ctx.lineWidth = 2.5;
      roundRect(18, 18, width - 36, height - 36, 20);
      ctx.stroke();
      ctx.restore();

      // 5. Header Section
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText("⚡ SYSTEM & BOT MONITOR", 45, 68);

      // Online Status Pill Badge
      ctx.fillStyle = "rgba(0, 255, 136, 0.12)";
      roundRect(width - 175, 42, 130, 36, 18);
      ctx.fill();
      ctx.strokeStyle = "#00ff88";
      ctx.lineWidth = 1.5;
      roundRect(width - 175, 42, 130, 36, 18);
      ctx.stroke();

      ctx.save();
      ctx.shadowColor = "#00ff88";
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(width - 150, 60, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#00ff88";
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#00ff88";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText("ONLINE", width - 134, 66);

      // Header Gradient Divider
      const lineGrad = ctx.createLinearGradient(45, 0, width - 45, 0);
      lineGrad.addColorStop(0, "#00f3ff");
      lineGrad.addColorStop(0.5, "#a855f7");
      lineGrad.addColorStop(1, "rgba(168, 85, 247, 0.1)");
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(45, 92);
      ctx.lineTo(width - 45, 92);
      ctx.stroke();

 
