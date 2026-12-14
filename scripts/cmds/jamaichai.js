module.exports = {
  config: {
    name: "jamaichai",
    aliases: ["jamai", "borchai", "husbandwanted"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Funny jamai chai / husband matchmaker command",
      bn: "ফানি জামাই চাই / পাত্র খোঁজার কমান্ড"
    },
    longDescription: {
      en: "Find a random husband from the group or propose to a mentioned user in a funny way.",
      bn: "গ্রুপ থেকে র‍্যান্ডম জামাই খুঁজুন অথবা কাউকে ট্যাগ করে মজার ছলে বিয়ের প্রস্তাব দিন।"
    },
    category: "fun",
    guide: {
      en: "{pn} [@mention / reply / empty for random]",
      bn: "{pn} [@মেনশন / রিপ্লাই / অথবা শুধু কমান্ড দিন র‍্যান্ডম জামাইয়ের জন্য]"
    }
  },

  onStart: async function ({ message, event, usersData, api }) {
    const { senderID, threadID, mentions, messageReply, isGroup } = event;
    const senderName = await usersData.getName(senderID);

    let targetID = null;

    // ১. রিপ্লাই বা মেনশন থাকলে সেই ইউজারকে টার্গেট করবে
    if (messageReply) {
      targetID = messageReply.senderID;
    } else if (Object.keys(mentions).length > 0) {
      targetID = Object.keys(mentions)[0];
    } else if (isGroup) {
      // ২. কিছু না দিলে গ্রুপের মেম্বারদের মধ্য থেকে র‍্যান্ডম একজনকে সিলেক্ট করবে
      const threadInfo = await api.getThreadInfo(threadID);
      const members = threadInfo.participantIDs.filter(
        (id) => id !== senderID && id !== api.getCurrentUserID()
      );
      if (members.length > 0) {
        targetID = members[Math.floor(Math.random() * members.length)];
      }
    }

    if (!targetID) {
      return message.reply(`😭 দুঃখিত ${senderName}, তোমার কপালে কোনো জামাই খুঁজে পাওয়া গেল না! কাউকে মেনশন দিয়ে ট্রাই করো।`);
    }

    if (targetID === senderID) {
      return message.reply(`🤣 নিজেকে নিজে বিয়ে করবা নাকি? অন্য কাউকে মেনশন দাও!`);
    }

    const targetName = await usersData.getName(targetID);

    const qualities = [
      "খুব ভালো নুডলস রান্না করতে পারে 🍜",
      "সারাদিন গেম খেলে আর বউয়ের ঝাড়ি খায় 🎮",
      "অনেক কেয়ারিং, কিন্তু পকেটে সবসময় ১০ টাকা থাকে 💸",
      "বউয়ের সব কথা চোখ বন্ধ করে মেনে নেয় 🫡",
      "দারুণ ফটোগ্রাফার, বউয়ের হাজারটা ছবি তুলে দেয় 📸"
    ];

    const giftList = [
      "১টা ফুচকার দোকান + আনলিমিটেড ফুচকা 🥟",
      "সারা জীবনের জন্য শপিং কার্ড 💳",
      "১টা পালসার বাইক ও কক্সবাজার ট্রিপ 🏍️",
      "২ প্লেট কাচ্চি বিরিয়ানি ও বোরহানি 🍛",
      "বউয়ের নামে লেখা ১০ কাঠা জমি (চাঁদে) 🌕"
    ];

    const matchRate = Math.floor(Math.random() * 41) + 60; // ৬০% থেকে ১০০%
    const randomQuality = qualities[Math.floor(Math.random() * qualities.length)];
    const randomGift = giftList[Math.floor(Math.random() * giftList.length)];

    return message.reply({
      body:
        `🤵 𝗝𝗔𝗠𝗔𝗜 𝗖𝗛𝗔𝗜 𝗠𝗔𝗧𝗖𝗛𝗠𝗔𝗞𝗘𝗥 🤵\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `👰 পাত্রী: ${senderName}\n` +
        `🤵 পাত্র (জামাই): ${targetName}\n\n` +
        `✨ জামাইয়ের বিশেষ গুণ: ${randomQuality}\n` +
        `🎁 বিয়ের উপহার/দাবি: ${randomGift}\n` +
        `❤️ জুটি মিলবে: ${matchRate}%\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `📢 ব্যান্ড পার্টি রেডি! বিয়ের তারিখ কি ফাইনাল করে ফেলব? 😂`,
      mentions: [
        { tag: senderName, id: senderID },
        { tag: targetName, id: targetID }
      ]
    });
  }
};
