module.exports = {
  config: {
    name: "basorrat",
    aliases: ["basor", "bashor", "darkbasor"],
    version: "1.3",
    author: "Ry Samir",
    countDown: 5,
    role: 2, // শুধুমাত্র Bot Admin (Role 2) ব্যবহার করতে পারবে
    shortDescription: {
      en: "Funny, savage & naughty-sweet basor rat conversation",
      bn: "ফানি, স্যাভেজ ও দুষ্টু-মিষ্টি বাসর রাতের কথোপকথন"
    },
    longDescription: {
      en: "Generate funny, savage, and plot-twist wedding night dialogues between two mentioned users.",
      bn: "দুজন ইউজারকে মেনশন বা রিপ্লাই করে মজার, স্যাভেজ ও দুষ্টু-মিষ্টি বাসর রাতের কথোপকথন দেখান।"
    },
    category: "fun",
    guide: {
      en: "{pn} @jamai @bou (or reply to someone & tag another)",
      bn: "{pn} @জামাই @বউ (অথবা কাউকে রিপ্লাই করে আরেকজনকে মেনশন দিন)"
    }
  },

  onStart: async function ({ message, event, usersData, api }) {
    const { senderID, threadID, mentions, messageReply, isGroup } = event;
    const prefix = (global.Hinata?.config?.prefix || global.GoatBot?.config?.prefix || "/");
    const mentionIDs = Object.keys(mentions);

    let jamaiID = null;
    let bouID = null;

    if (messageReply && mentionIDs.length >= 1) {
      jamaiID = messageReply.senderID;
      bouID = mentionIDs[0];
    } else if (mentionIDs.length >= 2) {
      jamaiID = mentionIDs[0];
      bouID = mentionIDs[1];
    } else if (mentionIDs.length === 1) {
      jamaiID = senderID;
      bouID = mentionIDs[0];
    } else if (isGroup) {
      const threadInfo = await api.getThreadInfo(threadID);
      const members = threadInfo.participantIDs.filter(
        (id) => id !== api.getCurrentUserID()
      );
      if (members.length >= 2) {
        const shuffled = members.sort(() => 0.5 - Math.random());
        jamaiID = shuffled[0];
        bouID = shuffled[1];
      }
    }

    if (!jamaiID || !bouID || jamaiID === bouID) {
      return message.reply(
        `🖤 𝗕𝗔𝗦𝗢𝗥 𝗥𝗔𝗧 𝗦𝗬𝗦𝗧𝗘𝗠 🖤\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `⚠️ দয়া করে জামাই এবং বউ দুজনকে মেনশন করুন!\n` +
        `💡 উদাহরণ: ${prefix}basorrat @jamai @bou`
      );
    }

    const jamaiName = await usersData.getName(jamaiID);
    const bouName = await usersData.getName(bouID);

    // ১৮টি ফানি, স্যাভেজ ও দুষ্টু-মিষ্টি টুইস্ট কথোপকথন
    const mixedDialogues = [
      `🤵 ${jamaiName}: "বউ, আজকে সারারাত জাগার প্রস্তুতি নিয়ে এসেছি!"\n` +
      `👰 ${bouName}: "কেন, কী হবে?"\n` +
      `🤵 ${jamaiName}: "আজকে সারারাত WiFi-এর পাসওয়ার্ড খুঁজব! 💀"`,

      `🤵 ${jamaiName}: "বউ, সব প্রস্তুতি নিয়ে এসেছি!"\n` +
      `👰 ${bouName}: "কীসের প্রস্তুতি?"\n` +
      `🤵 ${jamaiName}: "বালিশ, কম্বল আর মশার কয়েল! আজকে ঘুমের যুদ্ধ হবে! 😂"`,

      `🤵 ${jamaiName}: "আজকে সারারাত তোমার সাথে থাকব!"\n` +
      `👰 ${bouName}: "সত্যি?"\n` +
      `🤵 ${jamaiName}: "হ্যাঁ, কারণ বাইরে প্রচণ্ড ঠান্ডা! 😭"`,

      `🤵 ${jamaiName}: "আজকের পর থেকে আমার সব সম্পত্তির মালিক তুমি..."\n` +
      `👰 ${bouName}: "হুহ! তোমার ব্যাংক ব্যালেন্স চেক করেছি, ওখানে তো শুধু ২ লাখ টাকার লোন আর মাইনাস ব্যালেন্স!"\n` +
      `🤵 ${jamaiName}: "হ্যাঁ জান, এখন থেকে ওই লোন শোধ করার দায়িত্বও তোমার! 😈"`,

      `👰 ${bouName}: "ঘরের লাইটটা অফ করো তো, আমার খুব ভয় লাগছে..."\n` +
      `🤵 ${jamaiName}: "ভয় পেয়ো না জান, আমি তো আছিই!"\n` +
      `👰 ${bouName}: "আরে তোমার চেহারা দেখেই তো ভয় লাগছে, লাইট অফ করলে অন্তত শান্তিতে ঘুমাতে পারব! 💀"`,

      `🤵 ${jamaiName}: "সত্যি করে বলো তো, আমাকে বিয়ে করার আসল কারণ কী?"\n` +
      `👰 ${bouName}: "আমার এক্সকে জ্বালানোর জন্য একটা বড়সড় 'কার্টুন' দরকার ছিল, তোমার চেয়ে বেটার অপশন পাইনি!"\n` +
      `🤵 ${jamaiName}: "সমস্যা নেই, আমিও তোমার বান্ধবীর ওপর ক্রাশ খেয়েই এই বাড়িতে ঢুকেছি! 🩸"`,

      `👰 ${bouName}: "এই দুধের গ্লাসটা খাও তো, সারাদিন অনেক পরিশ্রম গেছে..."\n` +
      `🤵 ${jamaiName}: "আগে তুমি খাও, বিয়ের প্রথম রাতেই লাইফ ইন্স্যুরেন্সের টাকা ক্লেইম করার ধান্দা নাকি?"\n` +
      `👰 ${bouName}: "ধুর! ধরা পড়ে গেলাম, ইঁদুর মারার ওষুধটা বেকার নষ্ট হলো! ☠️"`,

      `🤵 ${jamaiName}: "তুমি কি জানো, আমাদের এই ঘরটাতে আগে এক অতৃপ্ত আত্মা থাকত?"\n` +
      `👰 ${bouName}: "জানি তো, গত ৫ বছর ধরে আমিই তো ওকে তাড়িয়ে এই ঘরে থাকছি! এখন ঘুমাও, নাহলে ঘাড় মটকে দেব। 👻"`,

      // নতুন ১০টি মিডিয়াম দুষ্টু-মিষ্টি ও ফানি টুইস্ট ডায়লগ
      `🤵 ${jamaiName}: "দরজাটা লক করে দিলাম জান, আজ আর কেউ ডিস্টার্ব করতে পারবে না!"\n` +
      `👰 ${bouName}: "হ্যাঁ, এবার তাড়াতাড়ি লুডু বোর্ডটা বের করো, আজকে তোমাকে হারিয়ে সব গয়না জিতে নেব! 🎲😏"`,

      `👰 ${bouName}: "ইশ! এত কাছে এসো না, আমার খুব লজ্জা লাগছে..."\n` +
      `🤵 ${jamaiName}: "আরে লজ্জা পাওয়ার কী আছে? চার্জারটা তোমার মাথার কাছে, ফোনটা চার্জে দেব তো! 📱😂"`,

      `🤵 ${jamaiName}: "সারারাত ধরে আজ শুধু একটাই কাজ করব, কোনো না শুনব না!"\n` +
      `👰 ${bouName}: "কী কাজ শুনি?"\n` +
      `🤵 ${jamaiName}: "তোমার মাথার সব হেয়ারপিন আর গয়না খুলব, ৫ কেজি ওজন মাথায় নিয়ে ঘুমাবে নাকি! 🧷😅"`,

      `👰 ${bouName}: "তুমি কি আমার জন্য সবকিছু করতে পারবে?"\n` +
      `🤵 ${jamaiName}: "হ্যাঁ জান, বলো কী করতে হবে!"\n` +
      `👰 ${bouName}: "তাহলে নিচে ফ্লোরে বিছানা পাতো, খাটে আমি একাই ঘুমাব! 🛌😈"`,

      `🤵 ${jamaiName}: "আজকে রাতে তুমি একদম চিৎকার করবে না কিন্তু, পাশের ঘরে সবাই জেগে আছে!"\n` +
      `👰 ${bouName}: "কেন, কী করবে তুমি?"\n` +
      `🤵 ${jamaiName}: "ফ্রি ফায়ারে র‍্যাংক পুশ দেব, হারলে তুমি আবার বকা শুরু করো তো! 🎮🤫"`,

      `👰 ${bouName}: "উফ! আস্তে ধরো না, ব্যথা লাগছে তো!"\n` +
      `🤵 ${jamaiName}: "আরে চুপ থাকো, শাড়ির সেফটিপিনটা এমনভাবে আটকেছে যে প্লাস দিয়ে কাটতে হবে! 📌🤣"`,

      `🤵 ${jamaiName}: "সত্যি বলছি, আজকের রাতের জন্য আমি ১ মাস ধরে প্র্যাকটিস করছি!"\n` +
      `👰 ${bouName}: "কীসের প্র্যাকটিস?"\n` +
      `🤵 ${jamaiName}: "নাক না ডেকে ঘুমানোর প্র্যাকটিস, যাতে তুমি ভয় পেয়ে বাপের বাড়ি না পালাও! 😴😂"`,

      `👰 ${bouName}: "হাতটা ছাড়ো প্লিজ, কেউ দেখে ফেললে কী ভাববে!"\n` +
      `🤵 ${jamaiName}: "আরে আমার হাতের ঘড়িটা তোমার ওড়নায় আটকে গেছে, টান দিলেই ছিঁড়ে যাবে! ⌚🤦‍♂️"`,

      `🤵 ${jamaiName}: "বউ, আজকে আর কোনো বাহানা চলবে না, শুরু করে দাও!"\n` +
      `👰 ${bouName}: "এখনই শুরু করব?"\n` +
      `🤵 ${jamaiName}: "হ্যাঁ, বিয়ের গেটে শালীরা যে টাকা নিয়েছে তার হিসাবটা খাতায় লিখতে বসো! 📒💸"`,

      `👰 ${bouName}: "ঘরটা এত গরম লাগছে কেন গো? ঘাম ছুটে যাচ্ছে তো!"\n` +
      `🤵 ${jamaiName}: "কারণ কারেন্ট চলে গেছে আর আইপিএস-এর ব্যাটারি ডাউন! হাতপাখা নাও, বাতাস করো! 🪭😭"`
    ];

    const randomChat = mixedDialogues[Math.floor(Math.random() * mixedDialogues.length)];

    return message.reply({
      body:
        `🖤🥀 𝗕𝗔𝗦𝗢𝗥 𝗥𝗔𝗧 𝗠𝗜𝗫 🥀🖤\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `🤵 জামাই: ${jamaiName}\n` +
        `👰 বউ: ${bouName}\n\n` +
        `💬 𝗖𝗼𝗻𝘃𝗲𝗿𝘀𝗮𝘁𝗶𝗼𝗻:\n` +
        `${randomChat}\n` +
        `━━━━━━━━━━━━━━━━━━━━`,
      mentions: [
        { tag: jamaiName, id: jamaiID },
        { tag: bouName, id: bouID }
      ]
    });
  }
};
