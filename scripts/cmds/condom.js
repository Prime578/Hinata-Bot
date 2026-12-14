"use strict";

const brands = [
  { id: "1", name: "Raja Classic", price: 50, desc: "Budget-friendly local legend." },
  { id: "2", name: "Panther Dotted", price: 120, desc: "Extra grip for maximum safety." },
  { id: "3", name: "Durex Invisible", price: 250, desc: "So thin you won't even notice it's there." },
  { id: "4", name: "Hero Flavored (Strawberry)", price: 180, desc: "Sweet protection with fruity vibes." },
  { id: "5", name: "Vibranium Shield XL", price: 500, desc: "100% indestructible. Approved by Stark Industries." }
];

module.exports = {
  config: {
    name: "condom",
    aliases: ["protection", "safety"],
    version: "1.1",
    author: "Ry Samir",
    countDown: 5,
    role: 2,
    description: {
      bn: "মজার সেফটি শপ এবং গিফট কমান্ড",
      en: "Fun safety shop and gift command"
    },
    category: "fun",
    guide: {
      bn: "{pn} shop | {pn} buy <1-5> | {pn} gift @tag",
      en: "{pn} shop | {pn} buy <1-5> | {pn} gift @tag"
    }
  },

  langs: {
    bn: {
      menu: "🛡️ | 𝗦𝗔𝗙𝗘𝗧𝗬 𝗙𝗜𝗥𝗦𝗧 𝗦𝗛𝗢𝗣\n\n%1\n\nব্যবহার:\n• {pn} buy <নম্বর> - নিজের জন্য কিনুন\n• {pn} gift @tag - বন্ধুকে গিফট করুন ($100)",
      noMoney: "⚠️ | আপনার কাছে পর্যাপ্ত টাকা নেই! প্রয়োজন: $%1",
      bought: "🛒 | আপনি সফলভাবে **%1** কিনেছেন ($%2)!\n📝 %3\n\nStay safe, bro! 😎",
      gifted: "🎁 | **%1** তার প্রিয় বন্ধু **%2**-কে এক প্যাকেট **%3** গিফট করেছে!\n\nধন্যবাদ জানাতে ভুলবেন না! 😂",
      noTag: "⚠️ | কাকে গিফট করবেন তাকে মেনশন করুন অথবা রিপ্লাই দিন!",
      invalid: "⚠️ | সঠিক অপশন দিন! লিস্ট দেখতে `{pn} shop` লিখুন।"
    },
    en: {
      menu: "🛡️ | 𝗦𝗔𝗙𝗘𝗧𝗬 𝗙𝗜𝗥𝗦𝗧 𝗦𝗛𝗢𝗣\n\n%1\n\nUsage:\n• {pn} buy <number> - Buy for yourself\n• {pn} gift @tag - Gift a pack to a friend ($100)",
      noMoney: "⚠️ | You don't have enough money! Needed: $%1",
      bought: "🛒 | You successfully bought **%1** for $%2!\n📝 %3\n\nStay safe! 😎",
      gifted: "🎁 | **%1** just gifted a pack of **%3** to **%2**!\n\nBetter safe than sorry! 😂",
      noTag: "⚠️ | Mention someone or reply to their message to gift a pack!",
      invalid: "⚠️ | Invalid option! Type `{pn} shop` to see the menu."
    }
  },

  onStart: async function ({ message, args, usersData, event, getLang }) {
    const action = args[0]?.toLowerCase();
    const senderID = event.senderID;

    if (!action || action === "shop" || action === "list") {
      const listText = brands
        .map(b => `${b.id}. ${b.name} — $${b.price}\n   └ ${b.desc}`)
        .join("\n\n");
      return message.reply(getLang("menu", listText));
    }

    if (action === "buy") {
      const choice = brands.find(b => b.id === args[1]);
      if (!choice) return message.reply(getLang("invalid"));

      const userData = await usersData.get(senderID);
      const balance = userData.money || 0;

      if (balance < choice.price) {
        return message.reply(getLang("noMoney", choice.price));
      }

      await usersData.set(senderID, {
        money: balance - choice.price
      });

      return message.reply(getLang("bought", choice.name, choice.price, choice.desc));
    }

    if (action === "gift") {
      let targetID;
      if (Object.keys(event.mentions || {}).length > 0) {
        targetID = Object.keys(event.mentions)[0];
      } else if (event.messageReply) {
        targetID = event.messageReply.senderID;
      }

      if (!targetID) return message.reply(getLang("noTag"));

      const giftCost = 100;
      const userData = await usersData.get(senderID);
      const balance = userData.money || 0;

      if (balance < giftCost) {
        return message.reply(getLang("noMoney", giftCost));
      }

      await usersData.set(senderID, {
        money: balance - giftCost
      });

      const senderName = await usersData.getName(senderID).catch(() => "Someone");
      const targetName = await usersData.getName(targetID).catch(() => "Friend");
      const randomBrand = brands[Math.floor(Math.random() * brands.length)];

      return message.reply(getLang("gifted", senderName, targetName, randomBrand.name));
    }

    return message.reply(getLang("invalid"));
  }
};
