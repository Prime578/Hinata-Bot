 module.exports = {
  config: {
    name: "getuid",
    aliases: ["myuid", "finduid"],
    version: "1.2",
    author: "Ry Samir",
    countDown: 3,
    role: 0,
    category: "utility",
    shortDescription: "Get a user's Facebook UID",
    longDescription: "Get your UID, or fetch a user's UID via reply, mention, or Facebook profile link",
    guide: {
      en: "{pn} → your UID\n{pn} @mention → mentioned user's UID\n{pn} (reply) → replied user's UID\n{pn} <profile link> → UID from link"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const { senderID, messageReply, mentions } = event;

    try {
      if (messageReply) {
        return message.reply(`🆔 UID: ${messageReply.senderID}`);
      }

      const mentionIDs = Object.keys(mentions || {});
      if (mentionIDs.length > 0) {
        const list = mentionIDs
          .map(id => `• ${(mentions[id] || "").replace("@", "")}: ${id}`)
          .join("\n");
        return message.reply(`🆔 UID list:\n${list}`);
      }

      if (args[0] && /facebook\.com|fb\.com|fb\.me/i.test(args[0])) {
        const link = args[0];
        const direct = link.match(/profile\.php\?id=(\d+)/i);
        if (direct) return message.reply(`🆔 UID: ${direct[1]}`);

        let uid;
        try {
          if (global.utils && typeof global.utils.findUid === "function") {
            uid = await global.utils.findUid(link);
          } else if (typeof api.getUID === "function") {
            uid = await api.getUID(link);
          }
        } catch (e) {}

        if (uid) return message.reply(`🆔 UID: ${uid}`);
        return message.reply("❌ Couldn't find a UID from that link.");
      }

      return message.reply(`🆔 Your UID: ${senderID}`);
    } catch (err) {
      console.error("getuid.js error:", err);
      return message.reply("❌ Something went wrong while fetching the UID.");
    }
  }
};
