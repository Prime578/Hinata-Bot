"use strict";

module.exports = {
  config: {
    name: "suspend",
    aliases: ["kickfb", "fuser", "kickdisabled"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 2, // শুধু গ্রুপ এডমিন এবং বট ওনার ব্যবহার করতে পারবে
    description: {
      bn: "গ্রুপের ডিজেবল বা সাসপেন্ড হওয়া Facebook User আইডিগুলো কিক করুন",
      en: "Kick disabled or suspended Facebook User accounts from the group"
    },
    category: "box chat",
    guide: {
      bn: "{pn}",
      en: "{pn}"
    }
  },

  onStart: async function ({ api, event, message }) {
    const { threadID } = event;
    const botID = api.getCurrentUserID();

    try {
      // গ্রুপের সব তথ্য ও মেম্বার লিস্ট নেওয়া
      const threadInfo = await api.getThreadInfo(threadID);
      const { participantIDs, adminIDs, userInfo } = threadInfo;

      // বট গ্রুপ এডমিন আছে কি না চেক করা
      const isBotAdmin = adminIDs.some(admin => admin.id == botID);
      if (!isBotAdmin) {
        return message.reply("⚠️ | এই কমান্ডটি কাজ করার জন্য বটকে অবশ্যই গ্রুপের এডমিন (Admin) দিতে হবে!");
      }

      // সাসপেন্ড বা ডিজেবল আইডিগুলো খুঁজে বের করা
      const suspendedUsers = [];

      if (Array.isArray(userInfo) && userInfo.length > 0) {
        for (const user of userInfo) {
          if (
            user.id != botID &&
            (!user.name || user.name === "Facebook User" || user.type === "UnavailableMessagingActor")
          ) {
            suspendedUsers.push(user.id);
          }
        }
      } else {
        // ব্যাকআপ মেথড যদি userInfo খালি থাকে
        const info = await api.getUserInfo(participantIDs);
        for (const uid of participantIDs) {
          if (uid == botID) continue;
          const user = info[uid];
          if (!user || !user.name || user.name === "Facebook User") {
            suspendedUsers.push(uid);
          }
        }
      }

      // কোনো ডিজেবল আইডি না পাওয়া গেলে
      if (suspendedUsers.length === 0) {
        return message.reply("✅ | এই গ্রুপে কোনো ডিজেবল বা সাসপেন্ড হওয়া (Facebook User) আইডি পাওয়া যায়নি!");
      }

      await message.reply(`🔍 | মোট ${suspendedUsers.length}টি ডিজেবল/সাসপেন্ড আইডি পাওয়া গেছে। কিক করা শুরু হচ্ছে...`);

      let kickedCount = 0;
      let failedCount = 0;

      // একে একে কিক করা (অ্যাকাউন্ট সেফটির জন্য সামান্য ডিলেসহ)
      for (const uid of suspendedUsers) {
        try {
          await api.removeUserFromGroup(uid, threadID);
          kickedCount++;
          await new Promise(resolve => setTimeout(resolve, 1000)); // ১ সেকেন্ড বিরতি
        } catch (err) {
          failedCount++;
        }
      }

      return message.reply(
        `╭━━〔 🚫 𝗦𝗨𝗦𝗣𝗘𝗡𝗗 𝗖𝗟𝗘𝗔𝗡𝗘𝗥 〕━━╮\n` +
        `┃\n` +
        `┃ ✅ সফলভাবে কিক হয়েছে: ${kickedCount} জন\n` +
        `┃ ❌ কিক করা যায়নি: ${failedCount} জন\n` +
        `┃\n` +
        `╰━━━━━━━━━━━━━━━━━━━━━━━╯`
      );

    } catch (error) {
      console.error("Suspend command error:", error);
      return message.reply("❌ | কমান্ডটি চালাতে সমস্যা হয়েছে! বটের কুকি বা গ্রুপ পারমিশন চেক করুন।");
    }
  }
};
