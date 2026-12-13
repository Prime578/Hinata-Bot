const os = require("os"), fs = require("fs"), path = require("path");

module.exports = {
  config: {
    name: "uptime2", aliases: ["up2"], version: "1.2", author: "Ry Samir",
    countDown: 10, role: 0, category: "system",
    shortDescription: "Tall animated dashboard GIF", guide: "{pn}"
  },

  onStart: async function ({ message }) {
    const { createCanvas } = require("canvas");
    const GIF = require("gifencoder");
    const W = 540, H = 960, N = 16;
    const up = process.uptime(), tot = os.totalmem();
    const D = {
      d: Math.floor(up / 86400), h: Math.floor(up % 86400 / 3600), m: Math.floor(up % 3600 / 60),
      ram: Math.round((1 - os.freemem() / tot) * 100),
      mem: ((tot - os.freemem()) / 1073741824).toFixed(2) + "/" + (tot / 1073741824).toFixed(2) + " GB",
      load: Math.min(99, Math.round(os.loadavg()[0] * 10)),
      time: new Date().toLocaleTimeString("en-GB")
    };
    const out = path.join(__dirname, "up2_" + Date.now() + ".gif");
    const x = createCanvas(W, H).getContext("2d");
    const enc = new GIF(W, H);
    const done = new Promise(r => enc.createReadStream().pipe(fs.createWriteStream(out)).on("finish", r));
    enc.start(); enc.setRepeat(0); enc.setDelay(100); enc.setQuality(30);

    const box = (Y, h, col, title) => {
      x.save(); x.shadowColor = col; x.shadowBlur = 12; x.strokeStyle = col; x.lineWidth = 1.5;
      x.fillStyle = "rgba(8,16,40,.85)"; x.fillRect(20, Y, 500, h); x.strokeRect(20, Y, 500, h); x.restore();
      txt(title, 40, Y + 32, 16, "#fff");
    };
    const txt = (s, X, Y, z, col, al = "left") => { x.fillStyle = col; x.font = `bold ${z}px sans-serif`; x.textAlign = al; x.fillText(s, X, Y); };
    const arc = (X, Y, r, a, b, col, lw) => {
      x.save(); x.shadowColor = col; x.shadowBlur = 10; x.strokeStyle = col; x.lineWidth = lw;
      x.beginPath(); x.arc(X, Y, r, a, b); x.stroke(); x.restore();
    };

    for (let i = 0; i < N; i++) {
      const t = i / N * Math.PI * 2;
      x.fillStyle = "#050b1e"; x.fillRect(0, 0, W, H);
      txt("GHOSH CONTROL SYSTEM", 20, 40, 22, "#fff");
      txt("ONLINE", 520, 40, 14, "#22d3ee", "right");

      box(65, 280, "#22d3ee", "SYSTEM OVERVIEW");
      arc(270, 185, 65, 0, 7, "#12305a", 8);
      arc(270, 185, 65, t, t + 4.5, "#22d3ee", 8);
      txt("BOT UPTIME", 270, 175, 10, "#9bb", "center");
      txt(D.d + "D " + D.h + "H", 270, 202, 24, "#fff", "center");
      txt("RAM " + D.ram + "%", 40, 298, 13, "#22d3ee");
      txt(D.mem, 500, 298, 12, "#fff", "right");
      x.fillStyle = "#12305a"; x.fillRect(40, 312, 460, 8);
      x.fillStyle = "#22d3ee"; x.fillRect(40, 312, 4.6 * D.ram, 8);

      box(360, 240, "#22d3ee", "GLOBAL NETWORK");
      const P = [];
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * 6.28 + t * (k % 2 ? 1 : -1) * .6, r = 60 + k % 3 * 45;
        P.push([270 + Math.cos(a) * r, 470 + Math.sin(a) * r * .5]);
      }
      x.strokeStyle = "#22d3ee88"; x.lineWidth = 1;
      P.forEach((p, k) => { const q = P[(k + 3) % 9]; x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.stroke(); });
      P.forEach((p, k) => { x.fillStyle = k % 3 ? "#22d3ee" : "#a855f7"; x.beginPath(); x.arc(p[0], p[1], 5, 0, 7); x.fill(); });
      x.strokeStyle = "#a855f7"; x.lineWidth = 2; x.beginPath();
      for (let k = 0; k <= 460; k += 4) x.lineTo(40 + k, 570 + Math.sin(k / 14 + t * 2) * 6);
      x.stroke();

      box(615, 230, "#a855f7", "SECURITY STATUS");
      arc(270, 725, 55 + Math.sin(t * 2) * 3, 0, 7, "#a855f7", 3);
      arc(270, 725, 40, -t, -t + 2, "#22d3ee", 3);
      txt("PROTECTED", 270, 815, 22, "#34d399", "center");
      txt("ALL SYSTEMS OPERATIONAL", 270, 835, 10, "#7aa", "center");

      box(860, 80, "#22d3ee", "");
      txt("TIME " + D.time, 40, 895, 14, "#fff");
      txt("UP " + D.d + "d " + D.h + "h " + D.m + "m", 190, 895, 14, "#fff");
      txt("LOAD " + D.load + "%", 350, 895, 14, "#fff");
      txt("Author: Ry Samir", 500, 925, 11, "#7aa", "right");
      enc.addFrame(x);
    }
    enc.finish(); await done;
    await message.reply({ body: "📊 Uptime: " + D.d + "d " + D.h + "h " + D.m + "m | RAM " + D.ram + "%", attachment: fs.createReadStream(out) });
    fs.unlink(out, () => {});
  }
};
