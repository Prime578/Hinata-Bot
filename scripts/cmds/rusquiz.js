const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const REWARD_MONEY = 100;
const REWARD_EXP = 50;

// Add direct image links (.jpg / .png / .webp) to the `image` fields
const quizData = [
  {
    name: "Comatozze",
    hint: "Russian model, alternative/goth aesthetic",
    image: "https://i.imgur.com/example_comatozze.jpg"
  },
  {
    name: "Eva Elfie",
    hint: "Born in Omsk, Russia • Popular YouTuber & model",
    image: "https://i.imgur.com/example_eva.jpg"
  },
  {
    name: "Jia Lissa",
    hint: "Born in Izhevsk, Russia • Redhead",
    image: "https://i.imgur.com/example_jia.jpg"
  },
  {
    name: "Sweetie Fox",
    hint: "Born in Yekaterinburg, Russia • Known for cosplay",
    image: "https://i.imgur.com/example_sweetie.jpg"
  },
  {
    name: "Liya Silver",
    hint: "Born in Saint Petersburg, Russia",
    image: "https://i.imgur.com/example_liya.jpg"
  },
  {
    name: "Lana Rhoades",
    hint: "US-born model • Replace with another Russian model if needed",
    image: "https://i.imgur.com/example_lana.jpg"
  }
];

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

module.exports = {
  config: {
    name: "rusquiz",
    aliases: ["rquiz", "russianquiz"],
    version: "1.3",
    author: "Ry Samir",
    countDown: 5,
    role: 2,
    shortDescription: {
      en: "Russian model multiple-choice quiz",
      bn: "রাশিয়ান মডেল MCQ কুইজ গেম"
    },
    longDescription: {
      en: "Guess the Russian model from the photo by replying A, B, C, or D.",
      bn: "ছবি দেখে A, B, C, অথবা D রিপ্লাই করে কুইজ জিতুন।"
    },
    category: "game",
    guide: {
      en: "{pn} — start a quiz\nReply with A, B, C, D or 'skip'.",
      bn: "{pn} — কুইজ শুরু করুন\nA, B, C, D অথবা 'skip' লিখে রিপ্লাই দিন।"
    }
  },

  onStart: async function ({ message, event, commandName }) {
    const cacheDir = path.join(__dirname, "cache");
    const cachePath = path.join(cacheDir, `rusquiz_${event.senderID}_${Date.now()}.jpg`);

    try {
      await fs.ensureDir(cacheDir);

      const correctItem = quizData[Math.floor(Math.random() * quizData.length)];
      const wrongPool = quizData
        .filter((q) => q.name.toLowerCase() !== correctItem.name.toLowerCase())
        .map((q) => q.name);

      const wrongChoices = shuffle(wrongPool).slice(0, 3);
      const options = shuffle([correctItem.name, ...wrongChoices]);
      const letters = ["A", "B", "C", "D"];
      const correctLetter = letters[options.indexOf(correctItem.name)];

      const res = await axios.get(correctItem.image, {
        responseType: "arraybuffer",
        timeout: 15000,
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      });

      await fs.writeFile(cachePath, Buffer.from(res.data));

      const optionsText = options
        .map((opt, idx) => `┃ ${letters[idx]}. ${opt}`)
        .join("\n");

      const text =
        `╭━━━〔 🇷🇺 𝗥𝗨𝗦𝗦𝗜𝗔𝗡 𝗤𝗨𝗜𝗭 〕━━━╮\n` +
        `┃ 💡 𝗛𝗶𝗻𝘁: ${correctItem.hint}\n` +
        `┃ 🏆 𝗥𝗲𝘄𝗮𝗿𝗱: $${REWARD_MONEY} & ${REWARD_EXP} EXP\n` +
        `┣━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `${optionsText}\n` +
        `╰━━━━━━━━━━━━━━━━━━━━━━━╯\n` +
        `👉 Reply with **A**, **B**, **C**, or **D** (or "skip").`;

      message.reply(
        {
          body: text,
          attachment: fs.createReadStream(cachePath)
        },
        (err, info) => {
          fs.unlink(cachePath).catch(() => {});
          if (err) {
            console.error("RUSQUIZ SEND ERROR:", err);
            return;
          }

          global.GoatBot.onReply.set(info.messageID, {
            commandName,
            messageID: info.messageID,
            author: event.senderID,
            correctLetter: correctLetter.toLowerCase(),
            displayName: correctItem.name
          });
        }
      );
    } catch (error) {
      fs.unlink(cachePath).catch(() => {});
      console.error("RUSQUIZ ERROR:", error.message);
      return message.reply("❌ Image load korte somossa hocche. Direct image URL check koro.");
    }
  },

  onReply: async function ({ message, event, Reply, usersData }) {
    const { author, correctLetter, displayName, messageID } = Reply;
    const rawInput = (event.body || "").trim().toLowerCase();

    if (!rawInput) return;

    if (event.senderID !== author) {
      return message.reply("⚠️ Je quiz start koreche sudhu sei reply dite parbe!");
    }

    if (rawInput === "skip") {
      global.GoatBot.onReply.delete(messageID);
      return message.reply(
        `⏭️ Skipped! Correct answer chilo: **${correctLetter.toUpperCase()}. ${displayName}**.`
      );
    }

    if (!["a", "b", "c", "d"].includes(rawInput) && rawInput !== displayName.toLowerCase()) {
      return message.reply("⚠️ Please reply with **A**, **B**, **C**, or **D** (or `skip`).");
    }

    global.GoatBot.onReply.delete(messageID);

    const isCorrect =
      rawInput === correctLetter || rawInput === displayName.toLowerCase();

    if (isCorrect) {
      const userData = await usersData.get(event.senderID);
      await usersData.set(event.senderID, {
        money: (userData.money || 0) + REWARD_MONEY,
        exp: (userData.exp || 0) + REWARD_EXP,
        data: userData.data
      });

      return message.reply(
        `✅ **Sothik uttor!** (${correctLetter.toUpperCase()})\n` +
        `👤 Name: **${displayName}**\n` +
        `🎁 You got **+$${REWARD_MONEY}** & **+${REWARD_EXP} EXP**!`
      );
    } else {
      return message.reply(
        `❌ **Vul uttor!**\n` +
        `✅ Correct answer chilo: **${correctLetter.toUpperCase()}. ${displayName}**`
      );
    }
  }
};
