const axios = require("axios");

const mahmud = async () => {
  const base = await axios.get("https://githubusercontent.com");
  return base.data.mahmud;
};

module.exports = {
  config: {
    name: "chatgpt",
    aliases: ["gpt", "ai"],
    version: "1.7",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    description: {
      en: "Ask anything to ChatGPT AI with continuous reply support"
    },
    category: "ai",
    guide: {
      en: "{pn} <your question>\nReply to the bot's response to continue the conversation."
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const prompt = args.join(" ");
    if (!prompt) {
      return message.reply("⚠️ Please enter a question or prompt.\nExample: /chatgpt Write a short poem about rain");
    }

    return handleGPT({ api, event, prompt, message });
  },

  onReply: async function ({ api, event, Reply, message }) {
    if (event.senderID !== Reply.author) return;
    const prompt = event.body;
    if (!prompt) return;

    return handleGPT({ api, event, prompt, message, history: Reply.history });
  }
};

async function handleGPT({ api, event, prompt, message, history = [] }) {
  try {
    api.setMessageReaction("⏳", event.messageID, () => {}, true);

    const baseUrl = await mahmud();
    const fullQuery = history.length > 0 
      ? `${history.join("\n")}\nUser: ${prompt}` 
      : prompt;

    const res = await axios.get(`${baseUrl}/api/gpt?prompt=${encodeURIComponent(fullQuery)}`);
    const replyText = res.data?.response || res.data?.result || res.data?.answer || res.data?.message;

    if (!replyText) {
      api.setMessageReaction("❌", event.messageID, () => {}, true);
      return message.reply("❌ No response received from the AI server.");
    }

    api.setMessageReaction("✅", event.messageID, () => {}, true);

    const updatedHistory = [...history, `User: ${prompt}`, `AI: ${replyText}`].slice(-6);

    return message.reply(replyText, (err, info) => {
      if (!err && info) {
        global.GoatBot.onReply.set(info.messageID, {
          commandName: "chatgpt",
          messageID: info.messageID,
          author: event.senderID,
          history: updatedHistory
        });
      }
    });

  } catch (error) {
    console.error("ChatGPT Command Error:", error.message);
    api.setMessageReaction("❌", event.messageID, () => {}, true);
    return message.reply("⚠️ Failed to connect to the AI API. Try again later or check your API endpoint.");
  }
}
