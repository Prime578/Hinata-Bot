"use strict";

const questions = [
  {
    q: "🇧🇩 What is the national flower of Bangladesh?\n(বাংলাদেশের জাতীয় ফুল কী?)",
    options: ["A. Rose (গোলাপ)", "B. Water Lily (শাপলা)", "C. Sunflower (সূর্যমুখী)", "D. Marigold (গাঁদা)"],
    answer: "B"
  },
  {
    q: "🇧🇩 In which year did Bangladesh gain independence?\n(বাংলাদেশ কত সালে স্বাধীনতা লাভ করে?)",
    options: ["A. 1952", "B. 1969", "C. 1971", "D. 1975"],
    answer: "C"
  },
  {
    q: "🇧🇩 What is the longest natural sea beach in the world located in Bangladesh?\n(বাংলাদেশে অবস্থিত বিশ্বের দীর্ঘতম প্রাকৃতিক সমুদ্র সৈকত কোনটি?)",
    options: ["A. Kuakata (কুয়াকাটা)", "B. Patenga (পতেঙ্গা)", "C. Cox's Bazar (কক্সবাজার)", "D. Saint Martin (সেন্টমার্টিন)"],
    answer: "C"
  },
  {
    q: "🇧🇩 Which river is the longest in Bangladesh?\n(বাংলাদেশের দীর্ঘতম নদী কোনটি?)",
    options: ["A. Padma (পদ্মা)", "B. Jamuna (যমুনা)", "C. Meghna (মেঘনা)", "D. Surma (সুরমা)"],
    answer: "C"
  },
  {
    q: "🇧🇩 Who wrote the national anthem of Bangladesh, 'Amar Shonar Bangla'?\n(বাংলাদেশের জাতীয় সংগীত 'আমার সোনার বাংলা' কে রচনা করেন?)",
    options: ["A. Kazi Nazrul Islam", "B. Rabindranath Tagore", "C. Jibanananda Das", "D. Jasimuddin"],
    answer: "B"
  },
  {
    q: "🇧🇩 What is the national fruit of Bangladesh?\n(বাংলাদেশের জাতীয় ফল কী?)",
    options: ["A. Mango (আম)", "B. Litchi (লিচু)", "C. Jackfruit (কাঁঠাল)", "D. Banana (কলা)"],
    answer: "C"
  },
  {
    q: "🇧🇩 What is the national animal of Bangladesh?\n(বাংলাদেশের জাতীয় পশু কী?)",
    options: ["A. Royal Bengal Tiger", "B. Spotted Deer", "C. Asian Elephant", "D. One-horned Rhino"],
    answer: "A"
  },
  {
    q: "🇧🇩 Which mangrove forest in Bangladesh is a UNESCO World Heritage Site?\n(বাংলাদেশের কোন ম্যানগ্রোভ বন ইউনেস্কো বিশ্ব ঐতিহ্যের অন্তর্ভুক্ত?)",
    options: ["A. Lawachara", "B. Ratargul", "C. Sundarbans (সুন্দরবন)", "D. Madhupur"],
    answer: "C"
  },
  {
    q: "🇧🇩 When is International Mother Language Day observed?\n(আন্তর্জাতিক মাতৃভাষা দিবস কবে পালিত হয়?)",
    options: ["A. 26 March", "B. 16 December", "C. 21 February", "D. 14 April"],
    answer: "C"
  },
  {
    q: "🇧🇩 What is the currency of Bangladesh?\n(বাংলাদেশের মুদ্রার নাম কী?)",
    options: ["A. Rupee", "B. Taka", "C. Rupiah", "D. Ringgit"],
    answer: "B"
  },
  {
    q: "🇧🇩 Who is the architect of the Jatiya Sangsad Bhaban (National Parliament House)?\n(জাতীয় সংসদ ভবনের স্থপতি কে?)",
    options: ["A. Fazlur Rahman Khan", "B. Louis Kahn", "C. Muzharul Islam", "D. Hamidur Rahman"],
    answer: "B"
  },
  {
    q: "🇧🇩 Which district of Bangladesh is famous for 'Nakshi Kantha' and 'Chomchom'?\n(কোন জেলা নকশিকাঁথা ও চমচমের জন্য বিখ্যাত?)",
    options: ["A. Bogura (বগুড়া)", "B. Cumilla (কুমিল্লা)", "C. Tangail (টাঙ্গাইল)", "D. Sylhet (সিলেট)"],
    answer: "C"
  }
];

module.exports = {
  config: {
    name: "bdquiz",
    aliases: ["banglaquiz", "bangladeshquiz"],
    version: "1.1",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Play a Bangladesh GK quiz",
      bn: "বাংলাদেশ সাধারণ জ্ঞান কুইজ খেলুন"
    },
    longDescription: {
      en: "Answer Bangladesh general knowledge questions and win rewards.",
      bn: "বাংলাদেশ সম্পর্কিত সাধারণ জ্ঞান প্রশ্নের উত্তর দিন এবং পুরস্কার জিতুন।"
    },
    category: "game",
    guide: {
      en: "{pn}",
      bn: "{pn}"
    }
  },

  onStart: async function ({ message, event, commandName }) {
    const item = questions[Math.floor(Math.random() * questions.length)];
    const reward = 500;

    const body =
      `╭━━〔 🇧🇩 𝗕𝗔𝗡𝗚𝗟𝗔𝗗𝗘𝗦𝗛 𝗤𝗨𝗜𝗭 〕━━╮\n` +
      `┃\n` +
      `┃ ❓ ${item.q}\n` +
      `┃\n` +
      `┃ ${item.options.join("\n┃ ")}\n` +
      `┃\n` +
      `┣━━━━━━━━━━━━━━━━━━━━━━━\n` +
      `┃ 💰 Reward: $${reward}\n` +
      `┃ ⏳ Time: 30 seconds\n` +
      `┃ ✍️ Reply with A, B, C, or D\n` +
      `╰━━━━━━━━━━━━━━━━━━━━━━━╯`;

    const info = await message.reply(body);
    if (!info || !info.messageID) return;

    const timeout = setTimeout(() => {
      if (global.GoatBot.onReply.has(info.messageID)) {
        global.GoatBot.onReply.delete(info.messageID);
        message.reply(`⏰ Time's up! The correct answer was ${item.answer}.`);
      }
    }, 30000);

    global.GoatBot.onReply.set(info.messageID, {
      commandName,
      messageID: info.messageID,
      author: event.senderID,
      answer: item.answer,
      reward,
      timeout
    });
  },

  onReply: async function ({ message, event, Reply, usersData }) {
    if (event.senderID !== Reply.author) {
      return message.reply("⚠️ Only the person who started this quiz can answer it!");
    }

    const userAns = (event.body || "").trim().toUpperCase();
    if (!["A", "B", "C", "D"].includes(userAns)) {
      return message.reply("⚠️ Please reply with A, B, C, or D only.");
    }

    clearTimeout(Reply.timeout);
    global.GoatBot.onReply.delete(Reply.messageID);

    if (userAns === Reply.answer) {
      const userData = await usersData.get(event.senderID);
      const currentMoney = userData.money || 0;
      await usersData.set(event.senderID, {
        money: currentMoney + Reply.reward,
        data: userData.data
      });

      return message.reply(
        `🎉 সঠিক উত্তর! (Correct Answer!)\n` +
        `✅ Answer: ${Reply.answer}\n` +
        `💰 You won $${Reply.reward}!`
      );
    } else {
      return message.reply(
        `❌ ভুল উত্তর! (Wrong Answer!)\n` +
        `✅ সঠিক উত্তর ছিল: ${Reply.answer}`
      );
    }
  }
};
