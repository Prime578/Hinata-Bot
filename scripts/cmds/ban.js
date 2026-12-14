module.exports = {
  config: {
    name: "ban",
    aliases: ["unban", "banuser", "gban", "tban"],
    version: "23.0",
    author: "Ry Samir",
    countDown: 3,
    role: 2, // Bot Admin only
    shortDescription: {
      en: "Ultimate v23.0 Global, Timed, Thread & Group Ban System"
    },
    longDescription: {
      en: "Complete moderation engine supporting permanent global bans, timed auto-unbans, group kick-bans with rejoin prevention, and thread bans"
    },
    category: "admin",
    guide: {
      en: 
        "{pn} [@mention/reply/UID] [reason] -> Permanent Global Ban\n" +
        "{pn} [@mention/reply/UID] [10m/2h/7d] [reason] -> Timed Global Ban\n" +
        "{pn} group [@mention/reply/UID] [reason] -> Kick & Ban from current group\n" +
        "{pn} thread [threadID] [reason] -> Ban an entire group from using bot\n" +
        "{pn} unban [@mention/reply/UID] -> Global Unban\n" +
        "{pn} ungroup [@mention/reply/UID] -> Remove group ban\n" +
        "{pn} unthread [threadID] -> Unban a group\n" +
        "{pn} list -> View all active bans\n" +
        "{pn} clear -> Unban all users"
    }
  },

  // Helper to parse durations like 10m, 2h, 7d
  parseDuration: function (str) {
    if (!str) return null;
    const match = str.match(/^(\d+)(m|h|d)$/i);
    if (!match) return null;
    const value = parseInt(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers = { m: 60000, h: 3600000, d: 86400000 };
    return {
      ms: value * multipliers[unit],
      label: `${value}${unit}`
    };
  },

  onStart: async function ({ api, event, args, usersData, threadsData, message }) {
    const { threadID, mentions, messageReply, senderID } = event;
    const subCmd = args[0]?.toLowerCase();
    const botAdmins = global.GoatBot?.config?.adminBot || [];

    // Helper to extract Target UID
    const getTargetID = (argList) => {
      if (Object.keys(mentions).length > 0) return Object.keys(mentions)[0];
      if (messageReply) return messageReply.senderID;
      if (argList[0] && !isNaN(argList[0])) return argList[0];
      return null;
    };

    // Helper to clean reason text
    const getReason = (argList, startIdx = 0) => {
      let text = argList.slice(startIdx).join(" ");
      if (Object.keys(mentions).length > 0) {
        text = text.replace(Object.values(mentions)[0], "").trim();
      } else if (argList[startIdx] && !isNaN(argList[startIdx])) {
        text = argList.slice(startIdx + 1).join(" ").trim();
      }
      return text || "Violating security protocols";
    };

    const nowStr = () => new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" });

    try {
      // ==========================================
      // 1. LIST ALL BANS (GLOBAL, GROUP, THREAD)
      // ==========================================
      if (subCmd === "list") {
        const allUsers = await usersData.getAll();
        const globalBans = allUsers.filter(u => u.banned?.status);
        const threadData = await threadsData.get(threadID);
        const groupBans = threadData?.data?.groupBans || [];

        let report = `🛡️ **SECURITY BAN REGISTRY (v23.0)**\n━━━━━━━━━━━━━━━━━━━━━━\n`;
        report += `🌐 **Global Banned Users:** ${globalBans.length}\n`;
        globalBans.slice(0, 15).forEach((u, i) => {
          const exp = u.banned.expireAt ? `⏳ Expires: ${new Date(u.banned.expireAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}` : "♾️ Permanent";
          report += `  ${i + 1}. **${u.name || "User"}** (\`${u.userID}\`)\n     └ 📝 ${u.banned.reason} | ${exp}\n`;
        });

        report += `\n🚫 **Current Group Blacklist:** ${groupBans.length}\n`;
        groupBans.forEach((uid, i) => {
          report += `  ${i + 1}. UID: \`${uid}\`\n`;
        });

        report += `━━━━━━━━━━━━━━━━━━━━━━`;
        return message.reply(report);
      }

      // ==========================================
      // 2. CLEAR ALL GLOBAL BANS
      // ==========================================
      if (subCmd === "clear") {
        const allUsers = await usersData.getAll();
        const bannedUsers = allUsers.filter(u => u.banned?.status);
        if (bannedUsers.length === 0) return message.reply("✅ Database is already clean. No banned users found.");

        for (const u of bannedUsers) {
          await usersData.set(u.userID, { banned: { status: false, reason: null, date: null, expireAt: null } });
        }
        return message.reply(`🧹 **MASS UNBAN COMPLETE**\nCleared **${bannedUsers.length}** banned users from the global blacklist.`);
      }

      // ==========================================
      // 3. THREAD (GROUP) BOT BAN / UNBAN
      // ==========================================
      if (subCmd === "thread" || subCmd === "unthread") {
        const targetTID = args[1] && !isNaN(args[1]) ? args[1] : threadID;
        const isUnthread = subCmd === "unthread";
        const reason = args.slice(args[1] && !isNaN(args[1]) ? 2 : 1).join(" ") || "Thread blacklisted by Admin";

        await threadsData.set(targetTID, {
          banned: {
            status: !isUnthread,
            reason: isUnthread ? null : reason,
            date: isUnthread ? null : nowStr()
          }
        });

        return message.reply(
          isUnthread
            ? `✅ **THREAD UNBANNED**\n💬 Thread ID: \`${targetTID}\`\nBot commands restored in this group.`
            : `⛔ **THREAD BLACKLISTED**\n💬 Thread ID: \`${targetTID}\`\n📝 Reason: ${reason}\nBot will ignore all commands in this group.`
        );
      }

      // ==========================================
      // 4. GROUP-LEVEL KICK & BLACKLIST BAN
      // ==========================================
      if (subCmd === "group" || subCmd === "ungroup") {
        const isUngroup = subCmd === "ungroup";
        const targetID = getTargetID(args.slice(1));
        if (!targetID) return message.reply("⚠️ Mention a user, reply to them, or enter a UID.");
        if (targetID == api.getCurrentUserID() || botAdmins.includes(targetID)) {
          return message.reply("🛡️ [PROTECTED] Cannot group-ban the bot or a Bot Admin.");
        }

        const threadData = await threadsData.get(threadID);
        let groupBans = threadData?.data?.groupBans || [];
        const targetName = await usersData.getName(targetID);

        if (isUngroup) {
          groupBans = groupBans.filter(id => id !== targetID);
          await threadsData.set(threadID, { data: { ...threadData.data, groupBans } });
          return message.reply(`✅ **GROUP BAN LIFTED**\n👤 **${targetName}** (\`${targetID}\`) can now rejoin this group.`);
        } else {
          if (!groupBans.includes(targetID)) groupBans.push(targetID);
          await threadsData.set(threadID, { data: { ...threadData.data, groupBans } });
          const reason = getReason(args, 1);

          await message.reply(
`🔨 **GROUP KICK & BLACKLIST EXECUTED**
━━━━━━━━━━━━━━━━━━━━━━
👤 **Target:** ${targetName}
🆔 **UID:** \`${targetID}\`
📝 **Reason:** ${reason}
🔒 **Anti-Rejoin:** ACTIVE (Auto-kick if re-added)
━━━━━━━━━━━━━━━━━━━━━━`
          );

          try {
            await api.removeUserFromGroup(targetID, threadID);
          } catch (e) {
            return message.reply("⚠️ User added to group blacklist, but I need **Group Admin** permissions to kick them!");
          }
          return;
        }
      }

      // ==========================================
      // 5. GLOBAL UNBAN
      // ==========================================
      if (subCmd === "unban") {
        const targetID = getTargetID(args.slice(1));
        if (!targetID) return message.reply("⚠️ Mention a user, reply to them, or provide a UID to unban.");

        const userData = await usersData.get(targetID);
        const targetName = userData?.name || await usersData.getName(targetID);

        if (!userData?.banned?.status) {
          return message.reply(`ℹ️ **${targetName}** is not currently banned.`);
        }

        await usersData.set(targetID, {
          banned: { status: false, reason: null, date: null, expireAt: null }
        });

        return message.reply(
`✅ **GLOBAL BAN REVOKED**
━━━━━━━━━━━━━━━━━━━━━━
👤 **User:** ${targetName}
🆔 **UID:** \`${targetID}\`
🕒 **Time:** ${nowStr()}
━━━━━━━━━━━━━━━━━━━━━━`
        );
      }

      // ==========================================
      // 6. GLOBAL BAN (PERMANENT OR TIMED)
      // ==========================================
      const targetID = getTargetID(args);
      if (!targetID) {
        return message.reply("⚠️ Mention a user, reply to their message, or provide a valid UID.");
      }

      if (targetID == api.getCurrentUserID() || targetID == senderID || botAdmins.includes(targetID)) {
        return message.reply("🛡️ [IMMUNITY] You cannot ban yourself, the bot, or another Bot Admin.");
      }

      const userData = await usersData.get(targetID);
      const targetName = userData?.name || await usersData.getName(targetID);

      // Check for duration flag (e.g., 10m, 2h, 7d)
      let durationObj = null;
      let reasonStartIdx = 0;

      for (let i = 0; i < args.length; i++) {
        const parsed = this.parseDuration(args[i]);
        if (parsed) {
          durationObj = parsed;
          args.splice(i, 1); // remove duration token so it doesn't clutter reason
          break;
        }
      }

      const reason = getReason(args, reasonStartIdx);
      const expireAt = durationObj ? Date.now() + durationObj.ms : null;

      await usersData.set(targetID, {
        banned: {
          status: true,
          reason: reason,
          date: nowStr(),
          expireAt: expireAt
        }
      });

      return message.reply(
`⛔ **GLOBAL BAN EXECUTED (v23.0)**
━━━━━━━━━━━━━━━━━━━━━━
👤 **Target:** ${targetName}
🆔 **UID:** \`${targetID}\`
⏳ **Duration:** ${durationObj ? `${durationObj.label} (Auto-Unban)` : "♾️ Permanent"}
📝 **Reason:** ${reason}
📅 **Issued:** ${nowStr()}
