module.exports = {
  config: {
    name: "grouprefresh",
    aliases: ["refreshgroup", "grefresh", "gr"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 10,
    role: 1,
    category: "box chat",
    shortDescription: { en: "Refresh this group's info in the bot" },
    guide: {
      en: "{pn} → refresh this group\n{pn} all → refresh every group (bot admin only)"
    }
  },

  onStart: async function ({ api, event, args, threadsData }) {
    const { threadID, messageID, senderID } = event;

    // ---- avatar effect helper (merged) ----
    const effects = ["avatar_love", "avatar_anger", "avatar_laugh", "avatar_cry"];
    const send = async (body) => {
      const effect = effects[Math.floor(Math.random() * effects.length)];
      try {
        await new Promise((resolve, reject) => {
          api.sendMessage({ body, effect }, threadID, (err, info) => (err ? reject(err) : resolve(info)), messageID);
        });
      } catch (e) {
        api.sendMessage(body, threadID, () => {}, messageID);
      }
    };

    // refresh one thread, returns summary
    const refreshOne = async (tid) => {
      const info = await api.getThreadInfo(tid);

      if (threadsData && typeof threadsData.refreshInfo === "function") {
        await threadsData.refreshInfo(tid);
      } else if (threadsData && typeof threadsData.set === "function") {
        await threadsData.set(tid, {
          threadName: info.threadName,
          members: info.userInfo,
          adminIDs: info.adminIDs
        });
      }

      return {
        name: info.threadName || "Unnamed group",
        members: (info.participantIDs || []).length,
        admins: (info.adminIDs || []).length
      };
    };

    try {
      // ---- refresh all groups (bot admin only) ----
      if ((args[0] || "").toLowerCase() === "all") {
        const botAdmins = (global.GoatBot && global.GoatBot.config && global.GoatBot.config.adminBot) || [];
        if (!botAdmins.map(String).includes(String(senderID)))
          return send("⛔ Only bot admins can refresh all groups.");

        await send("🔄 Refreshing all groups, please wait...");

        const all = threadsData && threadsData.getAll ? await threadsData.getAll() : [];
        const groups = all.filter(t => t.threadInfo ? t.threadInfo.isGroup : t.isGroup !== false);

        let ok = 0, fail = 0;
        for (const t of groups) {
          try {
            await refreshOne(t.threadID);
            ok++;
          } catch (e) {
            fail++;
          }
          await new Promise(r => setTimeout(r, 1000)); // avoid rate limits
        }
        return send(`✅ Done!\n━━━━━━━━━━━━\n✔️ Refreshed: ${ok}\n❌ Failed: ${fail}`);
      }

      // ---- refresh this group ----
      const res = await refreshOne(threadID);
      return send(
        `✅ Group refreshed!\n━━━━━━━━━━━━\n📛 Name: ${res.name}\n👥 Members: ${res.members}\n🛡️ Admins: ${res.admins}`
      );
    } catch (err) {
      console.error("grouprefresh.js error:", err);
      return api.sendMessage("❌ Couldn't refresh the group info. Try again in a moment.", threadID, () => {}, messageID);
    }
  }
};
