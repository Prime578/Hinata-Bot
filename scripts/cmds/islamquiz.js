"use strict";

const QUESTIONS = [
  {
    q: "How many Surahs are there in the Holy Quran?",
    options: ["110", "112", "114", "116"],
    answer: 2
  },
  {
    q: "Which is the longest Surah in the Holy Quran?",
    options: ["Surah Al-Imran", "Surah Al-Baqarah", "Surah An-Nisa", "Surah Al-Maidah"],
    answer: 1
  },
  {
    q: "What is the first month of the Islamic Hijri calendar?",
    options: ["Ramadan", "Safar", "Muharram", "Rajab"],
    answer: 2
  },
  {
    q: "In which city was Prophet Muhammad (ﷺ) born?",
    options: ["Madinah", "Makkah", "Jerusalem", "Taif"],
    answer: 1
  },
  {
    q: "How many pillars of Islam are there?",
    options: ["4", "5", "6", "7"],
    answer: 1
  },
  {
    q: "Which Angel brought revelations from Allah to the Prophets?",
    options: ["Angel Mikail (AS)", "Angel Israfil (AS)", "Angel Jibril (AS)", "Angel Azrail (AS)"],
    answer: 2
  },
  {
    q: "Which Surah is known as the 'Heart of the Quran'?",
    options: ["Surah Al-Fatiha", "Surah Al-Mulk", "Surah Ar-Rahman", "Surah Ya-Sin"],
    answer: 3
  },
  {
    q: "Which Prophet built the Ark to survive the great flood?",
    options: ["Prophet Ibrahim (AS)", "Prophet Nuh (AS)", "Prophet Musa (AS)", "Prophet Yunus (AS)"],
    answer: 1
  },
  {
    q: "What is the Night of Power in Ramadan called?",
    options: ["Laylat al-Miraj", "Laylat al-Qadr", "Laylat al-Bara'at", "Ashura"],
    answer: 1
  },
  {
    q: "Which cave did Prophet Muhammad (ﷺ) receive his first revelation in?",
    options: ["Cave of Thawr", "Cave of Hira", "Cave of Uhud", "Cave of Safa"],
    answer: 1
  },
  {
    q: "How many daily obligatory (Fard) prayers are there in Islam?",
    options: ["3", "4", "5", "6"],
    answer: 2
  },
  {
    q: "Which Prophet was swallowed by a giant fish/whale?",
    options: ["Prophet Yusuf (AS)", "Prophet Yunus (AS)", "Prophet Isa (AS)", "Prophet Dawud (AS)"],
    answer: 1
  },
  {
    q: "What is the shortest Surah in the Holy Quran?",
    options: ["Surah Al-Ikhlas", "Surah An-Nas", "Surah Al-Kawthar", "Surah Al-Asr"],
    answer: 2
  },
  {
    q: "Who was the first Caliph of Islam after Prophet Muhammad (ﷺ)?",
    options: ["Umar ibn Al-Khattab (RA)", "Uthman ibn Affan (RA)", "Ali ibn Abi Talib (RA)", "Abu Bakr As-Siddiq (RA)"],
    answer: 3
  },
  {
    q: "In which direction do Muslims face when performing Salah?",
    options: ["East", "Towards Madinah", "Towards the Kaaba in Makkah", "North"],
    answer: 2
  }
];

const LETTERS = ["A", "B", "C", "D"];
const REWARD = 500;
const TIMEOUT_MS = 30000;

module.exports = {
  config: {
    name: "islamquiz",
    aliases: ["iquiz", "islamicquiz", "quizislam"],
    version: "1.1",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    description: {
      bn: "ইসলামিক কুইজ খেলুন এবং কয়েন জিতুন",
      en: "Play an Islamic knowledge quiz and earn coins"
    },
    category: "game",
    guide: {
      bn: "{pn}",
      en: "{pn}"
    }
  },

  onStart: async function ({ message, event, commandName }) {
    const item = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];

    const optionText = item.options
      .map((opt, idx) => `   ${LETTERS[idx]}. ${opt}`)
      .join("\n");

    const body =
      `🕌 𝗜𝗦𝗟𝗔𝗠𝗜𝗖 𝗤𝗨𝗜𝗭 🕌\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `❓ ${item.q}\n\n` +
      `${optionText}\n\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `⏳ Reply with A, B, C, or D within 30 seconds!\n` +
      `💰 Reward: +${REWARD} coins`;

    const info = await message.reply(body);
    if (!info || !info.messageID) return;

    const timer = setTimeout(() => {
      if (global.GoatBot.onReply.has(info.messageID)) {
        global.GoatBot.onReply.delete(info.messageID);
        message.reply(
          `⏰ Time's up!\nThe correct answer was: ${LETTERS[item.answer]}. ${item.options[item.answer]}`
        );
      }
    }, TIMEOUT_MS);

    global.GoatBot.onReply.set(info.messageID, {
      commandName,
      messageID: info.messageID,
      author: event.senderID,
      answerIndex: item.answer,
      answerText: `${LETTERS[item.answer]}. ${item.options[item.answer]}`,
      timer
    });
  },

  onReply: async function ({ message, event, Reply, usersData }) {
    if (event.senderID !== Reply.author) {
      return message.reply("⚠️ Only the person who started this quiz can answer it!");
    }

    const input = (event.body || "").trim().toUpperCase();
    const choiceIndex = LETTERS.indexOf(input);

    if (choiceIndex === -1) {
      return message.reply("⚠️ Please reply with a valid option: A, B, C, or D.");
    }

    clearTimeout(Reply.timer);
    global.GoatBot.onReply.delete(Reply.messageID);

    if (choiceIndex === Reply.answerIndex) {
      try {
        const userData = await usersData.get(event.senderID);
        const currentMoney = userData?.money || 0;
        await usersData.set(event.senderID, {
          money: currentMoney + REWARD
        });
      } catch (e) {
        console.error("islamquiz money error:", e);
      }

      return message.reply(
        `✅ 𝗠𝗔𝗦𝗛𝗔'𝗔𝗟𝗟𝗔𝗛! 𝗖𝗢𝗥𝗥𝗘𝗖𝗧!\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `🎯 Answer: ${Reply.answerText}\n` +
        `💰 Reward: +${REWARD} coins added to your balance!`
      );
    } else {
      return message.reply(
        `❌ 𝗪𝗥𝗢𝗡𝗚 𝗔𝗡𝗦𝗪𝗘𝗥!\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        `💡 The correct answer was: ${Reply.answerText}`
      );
    }
  }
};
