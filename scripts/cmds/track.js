module.exports = {
  config: {
    name: "trac",
    aliases: ["track", "gps", "locationprank"],
    version: "1.0",
    author: "👑Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Fun Satellite GPS Tracker Prank" },
    longDescription: { en: "Tracks a friend's hilarious fake live GPS location for fun!" },
    category: "fun",
    guide: {
      en: "{pn} @mention or reply to a friend"
    }
  },

  onStart: async function ({ message, event, usersData }) {
    try {
      let targetID = event.senderID;
      if (event.messageReply) {
        targetID = event.messageReply.senderID;
      } else if (Object.keys(event.mentions).length > 0) {
        targetID = Object.keys(event.mentions)[0];
      }

      let targetName = "Target";
      try {
        targetName = await usersData.getName(targetID);
      } catch (e) {
        if (Object.values(event.mentions)[0]) {
          targetName = Object.values(event.mentions)[0].replace("@", "");
        }
      }

      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

      const locations = [
        "চায়ের দোকানের পেছনের বেঞ্চে (বাকি খাওয়ার ধান্দায়)",
        "কম্বলের নিচে লুকিয়ে ক্রাশের আইডি স্টক করছে",
        "পাশের বাসার ওয়াইফাই সিগন্যালের নিচে দাঁড়িয়ে আছে",
        "বিরিয়ানির দোকানের সামনে ফ্রি ঘ্রাণ নিচ্ছে",
        "বাথরুমে বসে টিকটক স্ক্রল করছে",
        "ছাদের কোণায় বসে স্যাড গান শুনছে"
      ];

      const activities = [
        "ফোনে ২% চার্জ নিয়ে জীবনযুদ্ধ করছে",
        "এক্স-এর পুরনো চ্যাট পড়ে দীর্ঘশ্বাস ফেলছে",
        "গ্রুপের মেসেজ সিন করে রিপ্লাই না দেওয়ার প্ল্যান করছে",
        "ফ্রি ফায়ারে বট মেরে প্রো প্লেয়ার ভাব নিচ্ছে",
        "আম্মুর বকা খাওয়ার ঠিক আগ মুহূর্তে আছে"
      ];

      const devices = [
        "Nokia 1100 (Custom Gaming Edition)",
        "ভাঙা ডিসপ্লে ওয়ালা অ্যান্ড্রয়েড",
        "চোরাই ওয়াইফাই কানেক্টেড পিসি",
        "iPhone 16 Pro Max (কিস্তিতে কেনা)"
      ];

      const lat = (23.7 + Math.random() * 0.5).toFixed(5);
      const lon = (90.3 + Math.random() * 0.5).toFixed(5);
      const battery = Math.floor(Math.random() * 14) + 1;

      const msg =
        `🛰️ 𝗦𝗔𝗧𝗘𝗟𝗟𝗜𝗧𝗘 𝗚𝗣𝗦 𝗧𝗥𝗔𝗖𝗞𝗘𝗥 🛰️\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `🎯 𝗧𝗮𝗿𝗴𝗲𝘁: ${targetName}\n` +
        `📡 𝗦𝗶𝗴𝗻𝗮𝗹: Locked (99.8% Accuracy)\n` +
        `🌐 𝗖𝗼𝗼𝗿𝗱𝘀: ${lat}° N, ${lon}° E\n` +
        `📍 𝗟𝗼𝗰𝗮𝘁𝗶𝗼𝗻: ${pick(locations)}\n` +
        `🕵️ 𝗖𝘂𝗿𝗿𝗲𝗻𝘁 𝗔𝗰𝘁𝗶𝘃𝗶𝘁𝘆: ${pick(activities)}\n` +
        `📱 𝗗𝗲𝘃𝗶𝗰𝗲: ${pick(devices)}\n` +
        `🔋 𝗕𝗮𝘁𝘁𝗲𝗿𝘆: ${battery}% (Critical!)\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `😂 [100% Fun Prank — সিরিয়াসলি নিবেন না]\n` +
        `👑 𝗗𝗲𝘃: Ry Samir`;

      return message.reply(msg);
    } catch (err) {
      return message.reply(`❌ Error: ${err.message}`);
    }
  }
};
