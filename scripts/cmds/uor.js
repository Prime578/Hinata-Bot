// React with one of these emojis on a bot message to unsend (delete) it
const DELETE_EMOJIS = ["😡", "😠","🙂"];

// true  = only bot admins can delete by reaction
// false = anyone in the chat can delete bot messages by reaction
const ADMIN_ONLY = true;

module.exports = {
  config: {
    name: "uor",
    aliases: ["unsendreact", "reactdelete"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 0,
    role: 0,
    description: {
      en: "React with an emoji on a bot message to delete it"
    },
    category: "system",
    guide: {
      en: `React on any bot message with: ${DELETE_EMOJIS.join(" ")}`
    }
  },

  onStart: async function ({ message }) {
    return message.reply(
      `🗑️ | React on any bot message with one of these emojis to delete it:\n${DELETE_EMOJIS.join(" ")}`
    );
  },

  onEvent: async function ({ api, event }) {
    try {
      if (event.type !== "message_reaction") return;
      if (!event.reaction || !DELETE_EMOJIS.includes(event.reaction)) return;

      const botID = String(api.getCurrentUserID());

      // Only delete messages that the bot itself sent
      if (String(event.senderID) !== botID) return;
      // Ignore the bot's own reactions
      if (String(event.userID) === botID) return;

      if (ADMIN_ONLY) {
        const cfg = (global.GoatBot && global.GoatBot.config) || {};
        const admins = [...(cfg.adminBot || []), ...(cfg.ownerID || [])].map(String);
        if (!admins.includes(String(event.userID))) return;
      }

      await api.unsendMessage(event.messageID);
    } catch (err) {
      console.error("[Uor.js] error:", err);
    }
  }
};
