module.exports = {
  config: {
    name: "uid",
    aliases: ["id", "userid"],
    version: "1.1",
    author: "Ry Samir",
    countDown: 3,
    role: 0,
    category: "utility",
    shortDescription: { en: "Get a user's Facebook UID" },
    guide: {
      en: "{pn} → your UID\n{pn} @mention → mentioned user's UID\n{pn} (reply to a message) → that user's UID\n{pn} <profile link> → UID from link"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const { senderID, messageReply, mentions } = event;

    try {
      // 1) reply to a message
      if (messageReply) {
        return message.reply(`🆔 UID: ${messageReply.senderID}`);
      }

      // 2) mentions
      const mentionIDs = Object.keys(mentions || {});
      if (mentionIDs.length > 0) {
        const list = mentionIDs
          .map(id => `• ${(mentions[id] || "").replace("@", "")}: ${id}`)
          .join("\n");
        return message.reply(`🆔 UID list:\n${list}`);
      }

      // 3) profile link
      if (args[0] && /facebook\.com|fb\.com|fb\.me/i.test(args[0])) {
        const link = args[0];
        const direct = link.match(/profile\.php\?id=(\d+)/i);
        if (direct) return message.reply(`🆔 UID: ${direct[1]}`);

        let uid;
        try {
          if (global.utils && global.utils.findUid) uid = await global.utils.findUid(link);
          else if (api.getUID) uid = await api.getUID(link);
        } catch (e) {}

        if (uid) return message.reply(`🆔 UID: ${uid}`);
        return message.reply("❌ Couldn't find a UID from that link.");
      }

      // 4) default: sender
      return message.
