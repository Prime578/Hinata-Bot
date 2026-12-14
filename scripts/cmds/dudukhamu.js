module.exports = {
  config: {
    name: "dudukhamu",
    aliases: ["dudu", "milk", "dudhkhamu"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 1,
    shortDescription: {
      en: "Funny dudu khamu meme command",
      bn: "ফানি দুদু খামু মেমে কমান্ড"
    },
    longDescription: {
      en: "Send a funny dudu khamu meme message by tagging or replying to someone.",
      bn: "কাউকে ট্যাগ বা রিপ্লাই করে মজার দুদু খামু মেসেজ পাঠান।"
    },
    category: "fun",
    guide: {
      en: "{pn} [@mention / reply]",
      bn: "{pn} [@মেনশন / রিপ্লাই]"
    }
  },

  onStart: async function ({ message, event, usersData }) {
    const { senderID, mentions, messageReply } = event;
    const prefix = (global.Hinata?.config?.prefix || global.GoatBot?.config?.prefix || "/");

    // টার্গেট ইউজার নির্ধারণ (রিপ্লাই অথবা মেনশন)
    let targetID = null;
    if (messageReply) {
      targetID = messageReply.senderID;
    } else if (Object.keys(mentions).length > 0) {
      targetID = Object.keys(mentions)[0];
    }

    if (!targetID) {
      return message.reply(
        `🍼 𝗗𝗨𝗗𝗨 𝗞𝗛𝗔𝗠𝗨 𝗦𝗬𝗦𝗧𝗘𝗠 🍼\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `⚠️ কাকে বলবেন তাকে মেনশন করুন অথবা মেসেজে রিপ্লাই দিন!\n` +
        `💡 উদাহরণ: ${prefix}dudukhamu @tag`
      );
    }

    if (targetID === senderID) {
      return message.reply(`🤣 নিজের দুদু নিজেই খাবা নাকি? অন্য কাউকে মেনশন দাও!`);
    }

    const senderName = await usersData.getName(senderID);
    const targetName = await usersData.getName(targetID);

    const funnyReplies = [
      `🍼 এই যে ${targetName}, ${senderName} সকাল থেকে কান্নাকাটি করতেছে—ওরে একটু ফিডার বানায়া দাও! 😭`,
      `🥛 ${senderName} এখন ${targetName}-এর কাছে বায়না ধরছে: "আমি দুদু খামু, এখনি খামু!" 🍼`,
      `🐄 হ্যালো ${targetName}, তাড়াতাড়ি ১ লিটার খাঁটি গরুর দুধ নিয়ে আসো, ${senderName} সিরিয়াস মুডে আছে! 😂`,
      `🍼 বাবু ${senderName}-এর প্রচণ্ড ক্ষুধা লাগছে! ${targetName}, ওরে একটু ফিডার মুখে দিয়ে ঘুম পাড়ায়া দাও। 😴`,
      `🚨 ব্রেকিং নিউজ: ${senderName} ঘোষণা দিয়েছে সে ${targetName}-এর হাতের দুদু না খেলে আজকে ভাত খাবে না! 🍼🤣`
    ];

    const randomText = funnyReplies[Math.floor(Math.random() * funnyReplies.length)];
    const milkLevel = Math.floor(Math.random() * 100) + 1;

    return message.reply({
      body:
        `🍼 𝗗𝗨𝗗𝗨 𝗥𝗘𝗤𝗨𝗘𝗦𝗧 🍼\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `${randomText}\n\n` +
        `📊 খিদের পরিমাণ: ${milkLevel}%\n` +
        `━━━━━━━━━━━━━━━━━━━━`,
      mentions: [
        { tag: senderName, id: senderID },
        { tag: targetName, id: targetID }
      ]
    });
  }
};
