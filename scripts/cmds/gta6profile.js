const { createCanvas, loadImage } = require("canvas");
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "gta6profile",
    aliases: ["gtaprofile", "vcprofile", "gta6card"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: "Generate GTA 6 Vice City profile card",
    longDescription: "Generates a custom Vice City neon criminal record image card with your avatar and GTA 6 stats.",
    category: "game",
    guide: {
      en: "{pn} [@mention or reply]"
    }
  },

  onStart: async function ({ message, event, usersData, api }) {
    const { senderID, mentions, messageReply } = event;

    // Support checking own profile, @mention, or replied user
    let targetID = senderID;
    if (Object.keys(mentions).length > 0) {
      targetID = Object.keys(mentions)[0];
    } else if (messageReply) {
      targetID = messageReply.senderID;
    }

    try {
      const userData = await usersData.get(targetID);
      const name = (userData.name || "Vice City Hustler").toUpperCase();
      const money = userData.money || 0;

      // Sync with data.gta6 if user already played gta6.js, otherwise set defaults
      const data = userData.data || {};
      const gta = data.gta6 || {
        wanted: 0,
        heistsCompleted: 0,
        rep: 0,
        car: "Beat-up Sabre Turbo"
      };

      // Rank title based on Street Rep
      let rank = "STREET ROOKIE";
      if (gta.rep >= 500) rank = "VICE CITY KINGPIN";
      else if (gta.rep >= 300) rank = "CARTEL BOSS";
      else if (gta.rep >= 150) rank = "OCEAN DRIVE LEGEND";
      else if (gta.rep >= 50) rank = "CREW ENFORCER";

      // Fetch Facebook Avatar
      let avatarImg;
      try {
        const avatarUrl = `https://facebook.com{targetID}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
        const res = await axios.get(avatarUrl, { responseType: "arraybuffer" });
        avatarImg = await loadImage(Buffer.from(res.data));
      } catch {
        // Fallback placeholder if avatar fails to load
        const fallbackCanvas = createCanvas(200, 200);
        const fCtx = fallbackCanvas.getContext("2d");
        fCtx.fillStyle = "#1a0b2e";
        fCtx.fillRect(0, 0, 200, 200);
        avatarImg = fallbackCanvas;
      }

      // Create Canvas (900x500)
      const width = 900;
      const height = 500;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // 1. Vice City Sunset Gradient Background
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, "#120428");
      bgGrad.addColorStop(0.5, "#3b0a45");
      bgGrad.addColorStop(1, "#ff2a85");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Decorative Diagonal Neon Stripes
      ctx.fillStyle = "rgba(0, 245, 212, 0.08)";
      ctx.beginPath();
      ctx.moveTo(550, 0);
      ctx.lineTo(900, 0);
      ctx.lineTo(900, 500);
      ctx.lineTo(380, 500);
      ctx.closePath();
      ctx.fill();

      // Outer Neon Border
      ctx.strokeStyle = "#00f5d4";
      ctx.lineWidth = 6;
      ctx.strokeRect(15, 15, width - 30, height - 30);

      // Header Banner
      ctx.fillStyle = "rgba(10, 5, 25, 0.75)";
      ctx.fillRect(30, 30, width - 60, 75);

      ctx.font = "bold 34px Sans-Serif";
      ctx.fillStyle = "#ff4ecd";
      ctx.fillText("GRAND THEFT AUTO VI", 50, 78);

      ctx.font = "bold 22px Sans-Serif";
      ctx.fillStyle = "#00f5d4";
      ctx.textAlign = "right";
      ctx.fillText("LEONIDA DEPT. OF CORRECTIONS", width - 50, 76);
      ctx.textAlign = "left";

      // 2. Avatar Frame (Left Side)
      const avX = 60;
      const avY = 140;
      const avSize = 230;

      ctx.save();
      ctx.shadowColor = "#ff2a85";
      ctx.shadowBlur = 20;
      ctx.strokeStyle = "#ff2a85";
      ctx.lineWidth = 6;
      ctx.strokeRect(avX - 4, avY - 4, avSize + 8, avSize + 8);
      ctx.restore();

      ctx.drawImage(avatarImg, avX, avY, avSize, avSize);

      // Wanted Stars Box under Avatar
      ctx.fillStyle = "rgba(10, 5, 25, 0.85)";
      ctx.fillRect(avX - 4, avY + avSize + 18, avSize + 8, 52);

      const maxStars = 5;
      for (let i = 0; i < maxStars; i++) {
        ctx.font = "bold 28px Sans-Serif";
        ctx.fillStyle = i < gta.wanted ? "#ffd60a" : "#4a4e69";
        ctx.fillText("★", avX + 18 + i * 42, avY + avSize + 53);
      }

      // 3. Player Info & Stats (Right Side)
      const infoX = 335;

      // Player Name
      ctx.font = "bold 36px Sans-Serif";
      ctx.fillStyle = "#ffffff";
      const displayName = name.length > 18 ? name.slice(0, 18) + "..." : name;
      ctx.fillText(displayName, infoX, 172);

      // Rank Badge
      ctx.font = "bold 20px Sans-Serif";
      ctx.fillStyle = "#00f5d4";
      ctx.fillText(`RANK: ${rank}`, infoX, 205);

      // Stats Boxes
      const drawStatRow = (label, value, yPos, valColor = "#ffffff") => {
        ctx.fillStyle = "rgba(10, 5, 25, 0.65)";
        ctx.fillRect(infoX, yPos - 30, 515, 44);

        ctx.font = "bold 20px Sans-Serif";
        ctx.fillStyle = "#ff9ebb";
        ctx.fillText(label, infoX + 15, yPos);

        ctx.font = "bold 22px Sans-Serif";
        ctx.fillStyle = valColor;
        ctx.textAlign = "right";
        ctx.fillText(value, infoX + 500, yPos);
        ctx.textAlign = "left";
      };

      drawStatRow("VICE CITY CASH", `$${money.toLocaleString()}`, 260, "#4ade80");
      drawStatRow("STREET REP", `${gta.rep} PTS`, 316, "#38bdf8");
      drawStatRow("HEISTS COMPLETED", `${gta.heistsCompleted}`, 372, "#facc15");
      drawStatRow("ACTIVE RIDE", gta.car.toUpperCase(), 428, "#f472b6");

      // Save temp image and send
      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      const imgPath = path.join(cacheDir, `gta6_profile_${targetID}.png`);
      await fs.writeFile(imgPath, canvas.toBuffer("image/png"));

      return message.reply({
        body: `🌴 **VICE CITY DOSSIER — ${userData.name || "Player"}**`,
        attachment: fs.createReadStream(imgPath)
      }, () => fs.unlinkSync(imgPath));

    } catch (err) {
      console.error(err);
      return message.reply("❌ Failed to generate GTA 6 profile card. Make sure the `canvas` package is installed.");
    }
  }
};
