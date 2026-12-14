module.exports = {
  config: {
    name: "bouchai",
    aliases: ["bou", "biye", "wifewanted"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Funny bou chai / marriage proposal command",
      bn: "ফানি বউ চাই / বিয়ের প্রস্তাব কমান্ড"
    },
    longDescription: {
      en: "Find a random bride from the group or propose to a mentioned user in a funny way.",
      bn: "গ্রুপ থেকে র‍্যান্ডম বউ খুঁজুন অথবা কাউকে ট্যাগ করে মজার ছলে বিয়ের প্রস্তাব দিন।"
    },
    category: "fun",
    guide: {
      en: "{pn} [@mention / reply / empty for random]",
      bn: "{pn} [@মেনশন / রিপ্লাই / অথবা শুধু কমান্ড দিন র‍্যান্ডম বউয়ের জন্য]"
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
      return message.reply(`😭 দুঃখিত ${senderName}, তোমার কপালে কোনো বউ খুঁজে পাওয়া গেল না! কাউকে মেনশন দিয়ে ট্রাই করো।`);
    }

    if (targetID === senderID) {
      return message.reply(`🤣 নিজেকে নিজে বিয়ে করবা নাকি ভাই? অন্য কাউকে মেনশন দাও!`);
    }

    const targetName = await usersData.getName(targetID);

    const qualities = [
      "খুব ভালো ডিম ভাজি করতে পারে 🍳",
      "সারাদিন শুধু ঘুমায় আর রিলস দেখে 📱",
      "রাগ করলে ঝাড়ু নিয়ে দৌড়ায় 🧹",
      "অনেক লক্ষ্মী, কিন্তু শপিংয়ের বিল দেখলে মাথা ঘোরে 🛍️",
      "চমৎকার চা বানাতে পারে ☕"
    ];

    const denmohorList = [
      "১০ টাকা নগদ ও ২টা সিঙ্গারা 🥟",
      "৫ লাখ টাকা + একটা আইফোন ১৭ প্রো ম্যাক্স 📱",
      "১ প্লেট কাচ্চি বিরিয়ানি ও বোরহানি 🍛",
      "সারা জীবনের জন্য ফ্রি ওয়াইফাই বিল 📶",
      "১ লাখ টাকা ও কক্সবাজার হানিমুন ট্রিপ 🏖️"
    ];

    const matchRate = Math.floor(Math.random() * 41) + 60; // ৬০% থেকে ১০০%
    const randomQuality = qualities[Math.floor(Math.random() * qualities.length)];
    const randomDenmohor = denmohorList[Math.floor(Math.random() * denmohorList.length)];

    return message.reply({
      body:
        `💍 𝗕𝗢𝗨 𝗖𝗛𝗔𝗜 𝗠𝗔𝗧𝗖𝗛𝗠𝗔𝗞𝗘𝗥 💍\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `🤵 পাত্র: ${senderName}\n` +
        `👰 পাত্রী: ${targetName}\n\n` +
        `✨ পাত্রীর বিশেষ গুণ: ${randomQuality}\n` +
        `💰 নির্ধারিত দেনমোহর: ${randomDenmohor}\n` +
        `❤️ জুটি মিলবে: ${matchRate}%\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `📢 কাজী সাহেব রেডি! বিয়েটা কি এখনই পড়িয়ে দেব? 😂`,
      mentions: [
        { tag: senderName, id: senderID },
        { tag: targetName, id: targetID }
      ]
    });
  }
};
