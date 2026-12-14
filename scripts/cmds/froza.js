const cars = [
  { name: "Nissan GT-R R35", class: "S1", speed: 88, cost: 0 },
  { name: "Toyota Supra MK4", class: "A", speed: 82, cost: 2500 },
  { name: "BMW M4 Competition", class: "S1", speed: 86, cost: 4500 },
  { name: "Porsche 911 GT3 RS", class: "S2", speed: 92, cost: 8000 },
  { name: "Lamborghini Huracán Performante", class: "S2", speed: 95, cost: 14000 },
  { name: "Ferrari SF90 Stradale", class: "X", speed: 98, cost: 22000 },
  { name: "Bugatti Chiron Super Sport", class: "X", speed: 100, cost: 35000 }
];

module.exports = {
  config: {
    name: "forza",
    aliases: ["fh5", "horizon", "race"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: "Forza Horizon Racing & Garage",
    longDescription: "Collect supercars, tune your ride, and race other drivers in Horizon Festival!",
    category: "game",
    guide: {
      en: "{pn} garage — Check your car & stats\n"
        + "{pn} shop — View available supercars\n"
        + "{pn} buy <number> — Buy a new car\n"
        + "{pn} tune — Upgrade engine power ($1,000)\n"
        + "{pn} solo — Run a Horizon speed trap for cash\n"
        + "{pn} race @mention — Challenge a player to a 1v1 street race"
    }
  },

  onStart: async function ({ message, args, event, usersData }) {
    const uid = event.senderID;
    const userData = await usersData.get(uid);
    const name = userData.name || "Driver";

    if (!userData.data) userData.data = {};
    if (!userData.data.forza) {
      userData.data.forza = {
        car: "Nissan GT-R R35",
        class: "S1",
        speed: 88,
        tuneLevel: 1,
        wins: 0,
        rep: 0
      };
      await usersData.set(uid, userData);
    }

    const fh = userData.data.forza;
    const sub = (args[0] || "garage").toLowerCase();

    // 1. GARAGE / PROFILE
    if (sub === "garage" || sub === "profile") {
      return message.reply(
        `🏎️ 𝐇𝐎𝐑𝐈𝐙𝐎𝐍 𝐆𝐀𝐑𝐀𝐆𝐄\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `👤 Driver: ${name}\n` +
        `🚘 Active Car: ${fh.car} [${fh.class}]\n` +
        `⚡ Top Rating: ${fh.speed} PI (+${fh.tuneLevel - 1} Tune)\n` +
        `🏆 Race Wins: ${fh.wins}\n` +
        `✨ Horizon Rep: ${fh.rep} XP\n` +
        `💵 Balance: $${(userData.money || 0).toLocaleString()}\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `Use: forza solo | forza shop | forza tune | forza race @user`
      );
    }

    // 2. CAR SHOP
    if (sub === "shop" || sub === "cars") {
      let list = `🏁 𝐇𝐎𝐑𝐈𝐙𝐎𝐍 𝐀𝐔𝐓𝐎𝐒𝐇𝐎𝐖\n━━━━━━━━━━━━━━━━━━\n`;
      cars.forEach((c, i) => {
        list += `${i + 1}. ${c.name} [${c.class}]\n   ⚡ Base Speed: ${c.speed} | 💵 $${c.cost.toLocaleString()}\n`;
      });
      list += `━━━━━━━━━━━━━━━━━━\nType: forza buy <number>`;
      return message.reply(list);
    }

    // 3. BUY CAR
    if (sub === "buy") {
      const index = parseInt(args[1]) - 1;
      if (isNaN(index) || !cars[index]) {
        return message.reply("❌ Invalid car number! Check `forza shop` first.");
      }
      const chosen = cars[index];
      if (fh.car === chosen.name) {
        return message.reply(`⚠️ You already have the **${chosen.name}** parked in your garage!`);
      }
      if ((userData.money || 0) < chosen.cost) {
        return message.reply(`❌ Not enough cash! You need $${chosen.cost.toLocaleString()} for the ${chosen.name}.`);
      }

      userData.money -= chosen.cost;
      fh.car = chosen.name;
      fh.class = chosen.class;
      fh.speed = chosen.speed;
      fh.tuneLevel = 1;
      await usersData.set(uid, userData);

      return message.reply(
        `🎉 𝐍𝐄𝐖 𝐂𝐀𝐑 𝐔𝐍𝐋𝐎𝐂𝐊𝐄𝐃!\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🚘 Vehicle: ${chosen.name} [${chosen.class}]\n` +
        `⚡ Speed Rating: ${chosen.speed}\n` +
        `💵 Remaining Cash: $${userData.money.toLocaleString()}`
      );
    }

    // 4. TUNE / UPGRADE
    if (sub === "tune" || sub === "upgrade") {
      const tuneCost = 1000 * fh.tuneLevel;
      if ((userData.money || 0) < tuneCost) {
        return message.reply(`❌ You need $${tuneCost.toLocaleString()} to install Tune Stage ${fh.tuneLevel + 1}.`);
      }
      if (fh.tuneLevel >= 10) {
        return message.reply(`🔥 Your **${fh.car}** is already at Max Twin-Turbo Tune (Stage 10)!`);
      }

      userData.money -= tuneCost;
      fh.tuneLevel += 1;
      fh.speed += 3;
      await usersData.set(uid, userData);

      return message.reply(
        `🔧 𝐓𝐔𝐍𝐈𝐍𝐆 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄!\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🚘 Car: ${fh.car}\n` +
        `📈 Tune Stage: ${fh.tuneLevel}/10\n` +
        `⚡ New Speed Rating: ${fh.speed}\n` +
        `💵 Paid: $${tuneCost.toLocaleString()}`
      );
    }

    // 5. SOLO SPEED TRAP / SPRINT
    if (sub === "solo" || sub === "sprint") {
      const topSpeed = Math.floor(fh.speed * 2.1 + Math.random() * 45);
      const prize = Math.floor(300 + fh.speed * 5 + Math.random() * 400);
      const repGain = Math.floor(25 + Math.random() * 35);

      userData.money = (userData.money || 0) + prize;
      fh.rep += repGain;
      await usersData.set(uid, userData);

      return message.reply(
        `📸 𝐇𝐎𝐑𝐈𝐙𝐎𝐍 𝐒𝐏𝐄𝐄𝐃 𝐓𝐑𝐀𝐏\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🚘 Car: ${fh.car}\n` +
        `💨 Clocked Speed: ${topSpeed} MPH\n` +
        `💵 Prize Money: +$${prize.toLocaleString()}\n` +
        `✨ Horizon Rep: +${repGain} XP`
      );
    }

    // 6. 1V1 STREET RACE
    if (sub === "race" || sub === "duel") {
      const mentionID = Object.keys(event.mentions || {})[0];
      if (!mentionID) {
        return message.reply("⚠️ Mention a driver to challenge! Example: `forza race @user`");
      }
      if (mentionID === uid) {
        return message.reply("❌ You can't race against yourself!");
      }

      const targetData = await usersData.get(mentionID);
      const targetName = targetData.name || "Rival";
      if (!targetData.data) targetData.data = {};
      if (!targetData.data.forza) {
        targetData.data.forza = {
          car: "Nissan GT-R R35",
          class: "S1",
          speed: 88,
          tuneLevel: 1,
          wins: 0,
          rep: 0
        };
      }

      const opp = targetData.data.forza;
      const myScore = fh.speed + Math.floor(Math.random() * 25);
      const oppScore = opp.speed + Math.floor(Math.random() * 25);
      const reward = 1200;

      if (myScore >= oppScore) {
        fh.wins += 1;
        fh.rep += 60;
        userData.money = (userData.money || 0) + reward;
        await usersData.set(uid, userData);
        await usersData.set(mentionID, targetData);

        return message.reply(
          `🏁 𝐒𝐓𝐑𝐄𝐄𝐓 𝐑𝐀𝐂𝐄 𝐑𝐄𝐒𝐔𝐋𝐓\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `🏆 Winner: ${name} (${fh.car})\n` +
          `🥈 Runner-up: ${targetName} (${opp.car})\n` +
          `📊 Performance: ${myScore} vs ${oppScore}\n` +
          `💵 Prize Won: +$${reward.toLocaleString()} & +60 XP`
        );
      } else {
        opp.wins += 1;
        opp.rep += 60;
        targetData.money = (targetData.money || 0) + reward;
        await usersData.set(uid, userData);
        await usersData.set(mentionID, targetData);

        return message.reply(
          `🏁 𝐒𝐓𝐑𝐄𝐄𝐓 𝐑𝐀𝐂𝐄 𝐑𝐄𝐒𝐔𝐋𝐓\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `🏆 Winner: ${targetName} (${opp.car})\n` +
          `🥈 Runner-up: ${name} (${fh.car})\n` +
          `📊 Performance: ${oppScore} vs ${myScore}\n` +
          `💵 ${targetName} won +$${reward.toLocaleString()} & +60 XP!`
        );
      }
    }

    return message.reply("❓ Unknown option. Use `forza garage`, `forza shop`, `forza buy`, `forza tune`, `forza solo`, or `forza race @mention`.");
  }
};
