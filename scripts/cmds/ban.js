module.exports = {
  config: {
    name: "ban",
    aliases: ["gban", "tban"],
    version: "24.0",
    author: "Ry Samir",
    countDown: 3,
    role: 2,
    shortDescription: "Global, Timed & Group Ban System",
    longDescription: "Ban/Unban users globally, timed auto-unban, group kick-ban, and thread ban",
    category: "admin",
    guide: "{pn} [@tag/reply/uid] [10m/2h/7d] [reason]\n{pn} unban [@tag/reply/uid]\n{pn} group [@tag/reply/uid]\n{pn} ungroup [@tag/reply/uid]\n{pn} thread / unthread\n{pn} list"
  },

  onStart: async function ({ api, event, args, usersData, threadsData, message }) {
    const { threadID, mentions, messageReply, senderID } = event;
    const sub = (args[0] || "").toLowerCase();
    const admins = global.GoatBot?.config?.adminBot || [];

    const getUid = (list) => {
      if (mentions && Object.keys(mentions).length) return Object.keys(mentions)[0];
      if (messageReply) return messageReply.senderID;
      if (list[0] && /^\d+$/.test(list[0])) return list[0];
      return null;
    };

    const parseTime = (str) => {
      const m = (str || "").match(/^(\d+)(m|h|d)$/i);
      if (!m) return null;
      const map = { m: 60000, h: 3600000, d: 86400000 };
      return { ms: parseInt(m[1]) * map[m[2].toLowerCase()], text: m[0] };
    };

    try {
      if (sub === "list") {
        const all = await usersData.getAll();
        const banned = all.filter(u => u.banned?.status);
        const tData = await threadsData.get(threadID);
        const gBans = tData?.data?.groupBans || [];
        let msg = `🛡️ BAN LIST (v24.0)\n🌐 Global: ${banned.length}\n`;
        banned.slice(0, 10).forEach((u, i) => {
          msg += `${i + 1}. ${u.name || "User"} (${u.userID}) - ${u.banned.reason}\n`;
        });
        msg += `\n🚫 Group Blacklist: ${gBans.length}\n${gBans.join(", ") || "None"}`;
        return message.reply(msg);
      }

      if (sub === "thread" || sub === "unthread") {
        const tid = args[1] && /^\d+$/.test(args[1]) ? args[1] : threadID;
        const off = sub === "unthread";
        await threadsData.set(tid, { banned: { status: !off, reason: off ? null : "Admin Blacklist", date: new Date().toLocaleString() } });
        return message.reply(off ? `✅ Thread ${tid} unbanned.` : `⛔ Thread ${tid} blacklisted.`);
      }

      if (sub === "group" || sub === "ungroup") {
        const uid = getUid(args.slice(1));
        if (!uid) return message.reply("⚠️ Tag, reply, or enter UID.");
        if (uid == api.getCurrentUserID() || admins.includes(uid)) return message.reply("🛡️ Cannot ban Bot/Admin.");

        const tData = await threadsData.get(threadID);
        let gBans = tData?.data?.groupBans || [];
        const name = await usersData.getName(uid);

        if (sub === "ungroup") {
          gBans = gBans.filter(id => id !== uid);
          await threadsData.set(threadID, { data: { ...tData.data, groupBans: gBans } });
          return message.reply(`✅ ${name} (${uid}) removed from group ban.`);
        }

        if (!gBans.includes(uid)) gBans.push(uid);
        await threadsData.set(threadID, { data: { ...tData.data, groupBans: gBans } });
        await message.reply(`🔨 Group Banned & Kicked: ${name} (${uid})`);
        return api.removeUserFromGroup(uid, threadID).catch(() => message.reply("⚠️ Make bot Group Admin to kick."));
      }

      if (sub === "unban") {
        const uid = getUid(args.slice(1));
        if (!uid) return message.reply("⚠️ Tag, reply, or enter UID.");
        const uData = await usersData.get(uid);
        if (!uData?.banned?.status) return message.reply("ℹ️ User is not banned.");
        await usersData.set(uid, { banned: { status: false, reason: null, date: null, expireAt: null } });
        return message.reply(`✅ Unbanned: ${uData.name || uid}`);
      }

      const uid = getUid(args);
      if (!uid) return message.reply("⚠️ Tag, reply, or enter UID to ban.");
      if (uid == api.getCurrentUserID() || uid == senderID || admins.includes(uid)) {
        return message.reply("🛡️ Immunity: Cannot ban yourself, Bot, or Admin.");
      }

      let timeObj = null;
      const cleanArgs = [];
      for (const a of args) {
        const t = parseTime(a);
        if (t && !timeObj) timeObj = t;
        else if (a !== uid && !a.startsWith("@")) cleanArgs.push(a);
      }

      const reason = cleanArgs.join(" ") || "Violating rules";
      const name = await usersData.getName(uid);
      await usersData.set(uid, {
        banned: {
          status: true,
          reason,
          date: new Date().toLocaleString(),
          expireAt: timeObj ? Date.now() + timeObj.ms : null
        }
      });

      return message.reply(
        `⛔ GLOBAL BAN (v24.0)\n` +
        `👤 Target: ${name}\n` +
        `🆔 UID: ${uid}\n` +
        `⏳ Time: ${timeObj ? timeObj.text : "Permanent"}\n` +
        `📝 Reason: ${reason}`
      );
    } catch (e) {
      return message.reply(`❌ Error: ${e.message}`);
    }
  },

  onChat: async function ({ event, usersData }) {
    if (!event.senderID) return;
    const u = await usersData.get(event.senderID);
    if (u?.banned?.status && u.banned.expireAt && Date.now() >= u.banned.expireAt) {
      await usersData.set(event.senderID, { banned: { status: false, reason: null, date: null, expireAt: null } });
    }
  },

  onEvent: async function ({ api, event, threadsData }) {
    if (event.logMessageType !== "log:subscribe") return;
    const tData = await threadsData.get(event.threadID);
    const gBans = tData?.data?.groupBans || [];
    if (!gBans.length) return;
    for (const u of (event.logMessageData.addedParticipants || [])) {
      if (gBans.includes(u.userFbId)) {
        api.removeUserFromGroup(u.userFbId, event.threadID).catch(() => {});
      }
    }
  }
};
