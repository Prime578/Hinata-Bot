const axios = require("axios");

module.exports = {
  config: {
    name: "train",
    aliases: ["railway", "bdtrain", "rail"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Bangladesh Railway info, ticket booking & journey game",
      bn: "বাংলাদেশ রেলওয়ে তথ্য, টিকিট বুকিং এবং ট্রেন গেম"
    },
    longDescription: {
      en: "Check popular Bangladesh Railway train schedules, routes, off-days, or play a train journey simulator to earn coins.",
      bn: "বাংলাদেশের জনপ্রিয় ট্রেনের সময়সূচী, রুট এবং ছুটির দিন দেখুন অথবা ট্রেন জার্নি গেম খেলে কয়েন জিতুন।"
    },
    category: "fun",
    guide: {
      en: "{pn} list - View popular trains\n{pn} info <train name> - Check schedule & route\n{pn} ride <destination> - Go on a train journey & earn money",
      bn: "{pn} list - জনপ্রিয় ট্রেনের তালিকা দেখুন\n{pn} info <ট্রেনের নাম> - সময়সূচী ও রুট দেখুন\n{pn} ride <গন্তব্য> - ট্রেন ভ্রমণ করে টাকা আয় করুন"
    }
  },

  onStart: async function ({ message, args, event, usersData, getLang }) {
    const { senderID } = event;
    const subCmd = args[0]?.toLowerCase();

    // Popular Bangladesh Railway Data
    const trains = {
      suborna: {
        name: "Suborna Express (৭০১/৭০২)",
        route: "Dhaka ⇄ Chattogram",
        departure: "04:30 PM (Dhaka) | 07:00 AM (Ctg)",
        offDay: "Monday",
        class: "Snigdha, Shovon Chair, AC Seat"
      },
      sonarbangla: {
        name: "Sonar Bangla Express (৭৮৭/৭৮৮)",
        route: "Dhaka ⇄ Chattogram",
        departure: "07:00 AM (Dhaka) | 04:45 PM (Ctg)",
        offDay: "Tuesday (787) / Wednesday (788)",
        class: "Snigdha, Shovon Chair, AC Berth"
      },
      silkcity: {
        name: "Silkcity Express (৭৫৩/৭৫৪)",
        route: "Dhaka ⇄ Rajshahi",
        departure: "02:30 PM (Dhaka) | 07:40 AM (Raj)",
        offDay: "Sunday",
        class: "Snigdha, Shovon Chair, AC Seat"
      },
      parabat: {
        name: "Parabat Express (৭০৯/৭১০)",
        route: "Dhaka ⇄ Sylhet",
        departure: "06:30 AM (Dhaka) | 03:45 PM (Syl)",
        offDay: "Tuesday",
        class: "AC Berth, Snigdha, Shovon Chair"
      },
      sundarban: {
        name: "Sundarban Express (৭২৫/৭২৬)",
        route: "Dhaka ⇄ Khulna",
        departure: "08:00 AM (Dhaka) | 09:45 PM (Khu)",
        offDay: "Wednesday (725) / Tuesday (726)",
        class: "AC Berth, Snigdha, Shovon Chair"
      },
      jamuna: {
        name: "Jamuna Express (৭৪৫/৭৪৬)",
        route: "Dhaka ⇄ Tarakandi (via Tangail)",
        departure: "04:45 PM (Dhaka) | 02:00 AM (Tarakandi)",
        offDay: "No Off-Day",
        class: "Shovon Chair, Shovon"
      },
      coxsbazar: {
        name: "Cox's Bazar Express (৮১৩/৮১৪)",
        route: "Dhaka ⇄ Cox's Bazar",
        departure: "11:00 PM (Dhaka) | 12:30 PM (Cox)",
        offDay: "Monday (813) / Tuesday (814)",
        class: "AC Berth, Snigdha, Shovon Chair"
      }
    };

    if (!subCmd || subCmd === "help") {
      return message.reply(
        `🚆 𝗕𝗔𝗡𝗚𝗟𝗔𝗗𝗘𝗦𝗛 𝗥𝗔𝗜𝗟𝗪𝗔𝗬 𝗦𝗬𝗦𝗧𝗘𝗠 🚆\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `📌 ${global.GoatBot.config.prefix}train list — জনপ্রিয় ট্রেনের তালিকা\n` +
        `📌 ${global.GoatBot.config.prefix}train info <name> — ট্রেনের সময়সূচী\n` +
        `📌 ${global.GoatBot.config.prefix}train ride <place> — ট্রেন জার্নি গেম\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `💡 উদাহরণ: ${global.GoatBot.config.prefix}train info jamuna`
      );
    }

    // 1. LIST SUBCOMMAND
    if (subCmd === "list") {
      let listMsg = `🚆 𝗣𝗢𝗣𝗨𝗟𝗔𝗥 𝗜𝗡𝗧𝗘𝗥𝗖𝗜𝗧𝗬 𝗧𝗥𝗔𝗜𝗡𝗦 🚆\n━━━━━━━━━━━━━━━━━━━━\n`;
      for (const key in trains) {
        listMsg += `🔹 ${trains[key].name}\n   📍 ${trains[key].route} (Key: ${key})\n`;
      }
      listMsg += `━━━━━━━━━━━━━━━━━━━━\nℹ️ বিস্তারিত দেখতে লিখুন: ${global.GoatBot.config.prefix}train info <key>`;
      return message.reply(listMsg);
    }

    // 2. INFO SUBCOMMAND
    if (subCmd === "info") {
      const query = args.slice(1).join("").toLowerCase();
      if (!query) {
        return message.reply(`⚠️ অনুগ্রহ করে একটি ট্রেনের নাম দিন! যেমন: ${global.GoatBot.config.prefix}train info suborna`);
      }

      const matchedKey = Object.keys(trains).find(
        (key) => key.includes(query) || trains[key].name.toLowerCase().includes(query)
      );

      if (!matchedKey) {
        return message.reply(`❌ "${args.slice(1).join(" ")}" নামে কোনো ট্রেন পাওয়া যায়নি। তালিকা দেখতে লিখুন: ${global.GoatBot.config.prefix}train list`);
      }

      const t = trains[matchedKey];
      return message.reply(
        `🚄 𝗧𝗥𝗔𝗜𝗡 𝗜𝗡𝗙𝗢𝗥𝗠𝗔𝗧𝗜𝗢𝗡 🚄\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `🚆 নাম: ${t.name}\n` +
        `🗺️ রুট: ${t.route}\n` +
        `⏰ ছাড়ার সময়: ${t.departure}\n` +
        `🛑 সাপ্তাহিক ছুটি: ${t.offDay}\n` +
        `💺 আসন বিন্যাস: ${t.class}\n` +
        `━━━━━━━━━━━━━━━━━━━━`
      );
    }

    // 3. RIDE / JOURNEY MINI-GAME
    if (subCmd === "ride" || subCmd === "play") {
      const destination = args.slice(1).join(" ") || "Cox's Bazar";
      const userData = await usersData.get(senderID);
      const userName = userData.name || "Passenger";
      const currentMoney = userData.money || 0;

      const ticketCost = 150;
      if (currentMoney < ticketCost) {
        return message.reply(`❌ ট্রেনের টিকিট কাটতে কমপক্ষে $${ticketCost} প্রয়োজন! আপনার ব্যালেন্স: $${currentMoney}`);
      }

      const events = [
        {
          text: `☕ জানালার পাশে বসে ঝালমুড়ি আর চা খেতে খেতে দারুণ একটি ভ্রমণ শেষ করলেন!`,
          reward: 450
        },
        {
          text: `🎫 টিটিই (TTE) চেকিংয়ে এসেছিল, আপনার বৈধ টিকিট দেখে খুশি হয়ে বোনাস দিল!`,
          reward: 600
        },
        {
          text: `🌧️ বাইরে ঝুম বৃষ্টি আর ট্রেনের ঝিকঝিক শব্দে অসাধারণ সময় কাটালেন!`,
          reward: 500
        },
        {
          text: `⚠️ সিগন্যাল সমস্যার কারণে ট্রেন ২ ঘণ্টা লেট করেছে, তবে রেলওয়ে কর্তৃপক্ষ ক্ষতিপূরণ দিয়েছে।`,
          reward: 250
        },
        {
          text: `📸 চলন্ত ট্রেন থেকে প্রাকৃতিক দৃশ্যের ছবি তুলে সোশ্যাল মিডিয়ায় ভাইরাল হয়ে গেলেন!`,
          reward: 800
        }
      ];

      const randomEvent = events[Math.floor(Math.random() * events.length)];
      const netProfit = randomEvent.reward - ticketCost;
      const updatedMoney = currentMoney + netProfit;

      await usersData.set(senderID, {
        money: updatedMoney,
        data: userData.data
      });

      return message.reply(
        `🚆 𝗧𝗥𝗔𝗜𝗡 𝗝𝗢𝗨𝗥𝗡𝗘𝗬 𝗥𝗘𝗣𝗢𝗥𝗧 🚆\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `👤 যাত্রী: ${userName}\n` +
        `📍 গন্তব্য: ${destination}\n` +
        `🎟️ টিকিট খরচ: -$${ticketCost}\n\n` +
        `📖 অভিজ্ঞতা: ${randomEvent.text}\n\n` +
        `💰 ভ্রমণ বোনাস: +$${randomEvent.reward}\n` +
        `💵 বর্তমান ব্যালেন্স: $${updatedMoney}\n` +
        `━━━━━━━━━━━━━━━━━━━━`
      );
    }

    return message.reply(`❓ ভুল কমান্ড! সঠিক ব্যবহার দেখতে লিখুন: ${global.GoatBot.config.prefix}train help`);
  }
};
