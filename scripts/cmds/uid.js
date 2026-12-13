module.exports = {
  config: {
    name: "uid",
    aliases: ["id", "userid"],
    version: "1.0",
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
    const { threadID, messageID, senderID, messageReply, mentions } = event;

    // ---- avatar effect helper (merged) ----
    const effects = ["avatar_love", "avatar_anger", "avatar_laugh", "avatar_cry"];
    const send = async (body) => {
      const effect = effects[Math.floor(Math.random() * effects.length)];
      try {
        await new Promise((resolve, reject) => {
          api.sendMessage({ body, effect }, threadID, (err, info) => err ? reject(err) : resolve(info), messageID);
        });
      } catch (e) {
        api.sendMessage(body, threadID, () => {}, messageID);
      }
    };

    try {
      // 1) reply to a message
      if (messageReply) {
        return send(`🆔 UID: ${messageReply.senderID}`);
      }

      // 2) mentions
      const mentionIDs = Object.keys(mentions || {});
      if (mentionIDs.length > 0) {
        const list = mentionIDs
          .map(id => `• ${(mentions[id] || "").replace("@", "")}: ${id}`)
          .join("\n");
        return send(`🆔 UID list:\n${list}`);
      }

      // 3) profile link
      if (args[0] && /facebook\.com|fb\.com|fb\.me/i.test(args[0])) {
        const link = args[0];
        const direct = link.match(/profile\.php\?id=(\d+)/i);
        if (direct) return send(`🆔 UID: ${direct[1]}`);

        let uid;
        try {
          if (global.utils && global.utils.findUid) uid = await global.utils.findUid(link);
          else if (api.getUID) uid = await api.getUID(link);
        } catch (e) {}

        if (uid) return send(`🆔 UID: ${uid}`);
        return send("❌ Couldn't find a UID from that link.");
      }

      // 4) default: sender
      return send(`🆔 Your UID: ${senderID}`);
    } catch (err) {
      console.error("uid.js error:", err);
      return api.sendMessage("❌ Something went wrong while fetching the UID.", threadID, () => {}, messageID);
    }
  }
};
