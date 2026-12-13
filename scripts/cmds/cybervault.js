const fs = require("fs-extra");
const path = require("path");
const { createCanvas } = require("canvas");

module.exports = {
  config: {
    name: "cybervault",
    aliases: ["cv", "vault", "hackgame"],
    version: "1.0",
    author: "JABED",
    countDown: 5,
    role: 0,
    description: {
      en: "High-tech tactical cyber vault breach game with dynamic neon HUD graphics, node tracing, and economy rewards.",
      bn: "আধুনিক নিওন গ্রাফিক্স এবং ইকোনমি রিওয়ার্ড সহ একটি অ্যাডভান্সড সাইবার ভল্ট হ্যাকিং গেম।"
    },
    category: "game",
    guide: {
      en: "{pn} [easy | medium | hard]\n   Example: {pn} medium",
      bn: "{pn} [easy | medium | hard]\n   উদাহরণ: {pn} medium"
    }
  },

  langs: {
    en: {
      invalidDiff: "⚠️ Invalid security tier! Choose: easy, medium, or hard.\nExample: %1 medium",
      startCaption: "⚡ CYBER VAULT BREACH INITIATED ⚡\n━━━━━━━━━━━━━━━━━━━━━━\n👤 Agent: %1\n🛡️ Security Tier: %2\n🔢 Code Length: %3 Digits (Unique)\n🔋 Attempts Left: %4\n💰 Potential Payout: $%5\n━━━━━━━━━━━━━━━━━━━━━━\n💬 Reply to this image with a %3-digit unique code (e.g., %6) to inject payload!",
      notYourSession: "⛔ Access Denied! This terminal belongs to another agent.",
      invalidCode: "⚠️ Invalid payload! Enter exactly %1 UNIQUE digits (0-9) with no spaces.",
      duplicateCode: "⚠️ Payload %1 was already tested! Try a different combination.",
      turnCaption: "📡 PACKET TRACE COMPLETE\n━━━━━━━━━━━━━━━━━━━━━━\n🔑 Last Payload: %1\n🟢 EXACT (Right digit & spot): %2\n🟡 SHIFT (Right digit, wrong spot): %3\n🔋 Attempts Left: %4\n━━━━━━━━━━━━━━━━━━━━━━\n💬 Reply with your next %5-digit unique code!",
      winCaption: "🔓 ACCESS GRANTED — VAULT BREACHED!\n━━━━━━━━━━━━━━━━━━━━━━\n👤 Agent: %1\n🔑 Master Passcode: %2\n⚡ Attempts Used: %3/%4\n💵 Reward Credited: +$%5\n🏦 New Balance: $%6",
      loseCaption: "🚨 FIREWALL LOCKDOWN — TRACE COMPLETE!\n━━━━━━━━━━━━━━━━━━━━━━\n👤 Agent: %1\n❌ System locked you out after %2 failed attempts.\n🔑 The Master Passcode was: %3\n💡 Tip: Use EXACT and SHIFT nodes to deduce positions.",
      error: "❌ System Error: Neural link interrupted. Please try again later."
    },
    bn: {
      invalidDiff: "⚠️ ভুল সিকিউরিটি লেভেল! বেছে নিন: easy, medium, অথবা hard।\nউদাহরণ: %1 medium",
      startCaption: "⚡ সাইবার ভল্ট হ্যাকিং শুরু হয়েছে ⚡\n━━━━━━━━━━━━━━━━━━━━━━\n👤 এজেন্ট: %1\n🛡️ সিকিউরিটি লেভেল: %2\n🔢 কোডের দৈর্ঘ্য: %3 ডিজিট (ভিন্ন ভিন্ন)\n🔋 বাকি সুযোগ: %4 বার\n💰 সম্ভাব্য পুরস্কার: $%5\n━━━━━━━━━━━━━━━━━━━━━━\n💬 হ্যাক করতে এই ছবিতে রিপ্লাই দিয়ে %3-ডিজিটের একটি ইউনিক কোড লিখুন (যেমন: %6)!",
      notYourSession: "⛔ অ্যাক্সেস ডিনাইড! এই টার্মিনালটি অন্য এজেন্টের।",
      invalidCode: "⚠️ ভুল কোড! স্পেস ছাড়া ঠিক %1 টি ভিন্ন ভিন্ন সংখ্যা (0-9) লিখুন।",
      duplicateCode: "⚠️ %1 কোডটি আগেই পরীক্ষা করা হয়েছে! নতুন কোড দিন।",
      turnCaption: "📡 প্যাকেট ট্রেস সম্পন্ন\n━━━━━━━━━━━━━━━━━━━━━━\n🔑 শেষ কোড: %1\n🟢 EXACT (সঠিক সংখ্যা ও সঠিক স্থান): %2\n🟡 SHIFT (সঠিক সংখ্যা, ভুল স্থান): %3\n🔋 বাকি সুযোগ: %4 বার\n━━━━━━━━━━━━━━━━━━━━━━\n💬 পরবর্তী %5-ডিজিটের কোডটি রিপ্লাই দিন!",
      winCaption: "🔓 অ্যাক্সেস গ্রান্টেড — ভল্ট হ্যাক সফল!\n━━━━━━━━━━━━━━━━━━━━━━\n👤 এজেন্ট: %1\n🔑 মাস্টার পাসকোড: %2\n⚡ ব্যবহৃত সুযোগ: %3/%4\n💵 পুরস্কার যোগ হয়েছে: +$%5\n🏦 বর্তমান ব্যালেন্স: $%6",
      loseCaption: "🚨 ফায়ারওয়াল লকডাউন — আপনি ধরা পড়েছেন!\n━━━━━━━━━━━━━━━━━━━━━━\n👤 এজেন্ট: %1\n❌ %2 বার ব্যর্থ চেষ্টার পর সিস্টেম লক হয়ে গেছে।\n🔑 মাস্টার পাসকোড ছিল: %3\n💡 টিপস: EXACT এবং SHIFT সিগন্যাল দেখে সঠিক সংখ্যা অনুমান করুন।",
      error: "❌ সিস্টেম এরর: সংযোগ বিচ্ছিন্ন হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
    }
  },

  onStart: async function ({ event, args, message, usersData, getLang, commandName }) {
    try {
      const tiers = {
        easy: { label: "ALPHA [EASY]", digits: 3, maxAttempts: 7, reward: 500, sample: "482" },
        medium: { label: "OMEGA [MEDIUM]", digits: 4, maxAttempts: 8, reward: 1200, sample: "7194" },
        hard: { label: "NEXUS [HARD]", digits: 5, maxAttempts: 9, reward: 3000, sample: "39052" }
      };

      const inputTier = (args[0] || "medium").toLowerCase();
      if (!tiers[inputTier]) {
        return message.reply(getLang("invalidDiff", commandName));
      }

      const configTier = tiers[inputTier];
      const secretCode = generateUniqueDigits(configTier.digits);
      const userName = await usersData.getName(event.senderID);

      const gameState = {
        secretCode,
        digits: configTier.digits,
        maxAttempts: configTier.maxAttempts,
        reward: configTier.reward,
        tierLabel: configTier.label,
        agentName: userName,
        history: [],
        status: "ACTIVE"
      };

      const imagePath = await renderCyberHUD(gameState);

      const sentInfo = await message.reply({
        body: getLang(
          "startCaption",
          userName,
          configTier.label,
          configTier.digits,
          configTier.maxAttempts,
          configTier
