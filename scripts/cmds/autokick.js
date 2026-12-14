"use strict";

const fs = require("fs-extra");
const path = require("path");

// 🔴 স্থায়ী টার্গেট UID (ক্যাশ ডিলিট হলেও এগুলো মুছবে না):
const HARDCODED_TARGETS = [
  // "100012345678901"
];

// 🟢 আপনার (Developer) UID দিন (কিক দিলে ইনবক্সে রিপোর্ট যাবে):
const DEVELOPER_UID = "";

const dataPath = path.join(__dirname, "cache", "autokick_pro.json");

function loadData() {
  const defaultData = {
    targets: [],
    punishAdder: true, // টার্গেটকে যে অ্যাড করবে তাকেও কিক দিবে
    silent: false      // true করলে গ্রুপে মেসেজ না দিয়ে চুপচাপ কিক দিবে
  };
  try {
    if (!fs.existsSync(dataPath)) {
      fs.ensureDirSync(path.dirname(dataPath));
      fs.writeJsonSync(dataPath, defaultData, { spaces: 2 });
      return defaultData;
    }
    const raw = fs.readJsonSync(dataPath);
    return {
      targets: Array.isArray(raw.targets) ? raw.targets.map(String) : [],
      punishAdder: typeof raw.punishAdder === "boolean" ? raw.punishAdder : true,
      silent: typeof raw.silent === "boolean" ? raw.silent : false
    };
  } catch (e) {
    return defaultData;
  }
}

function saveData(data) {
  fs.ensureDirSync(path.dirname(dataPath));
  data.targets = [...new Set(data.targets.map(String))].filter(id => !HARDCODED_TARGETS.includes(id));
  fs.writeJsonSync(dataPath, data, { spaces: 2 });
}

function getAllTargets(data) {
  return [...new Set([...HARDCODED_TARGETS.map(String), ...data.targets])];
}

// কোর কিক ইঞ্জিন (Auto-Demote + Force Kick + DM Log)
async function forceKick(api, threadID, targetID, reason = "Developer Hitlist") {
  try {
    const botID = String(api.getCurrentUserID());
    targetID = String(targetID);
    if (targetID === botID || targetID === String(DEVELOPER_UID)) return false;

    const threadInfo = await api.getThreadInfo(threadID).catch(() => null);
    if (!threadInfo) return false;

    const isBotAdmin = threadInfo.adminIDs?.some(a => String(a.id) === botID);
    if (!isBotAdmin) return false;

    const isMember = threadInfo.participantIDs?.some(id => String(id) === targetID);
    if (!isMember) return false;

    // টার্গেট এডমিন থাকলে আগে এডমিন রিমুভ করবে
    const isTargetAdmin = threadInfo.adminIDs?.some(a => String(a.id) === targetID);
    if (isTargetAdmin && typeof api.changeAdminStatus === "function") {
      await api.changeAdminStatus(threadID, targetID, false).catch(() => {});
      await new Promise(r => setTimeout(r, 400));
    }

    await api.removeUserFromGroup(targetID, threadID);

    if (DEVELOPER_UID) {
      const gName = threadInfo.threadName || threadID;
      api.sendMessage(
        `⚡ [AUTO-KICK EXECUTED]\n👤 Kicked UID: ${targetID}\n🏠 Group: ${gName} (${threadID})\n📌 Reason: ${reason}`,
        String(DEVELOPER_UID)
      ).catch(() => {});
    }

    return true;
  } catch (e) {
    return false;
  }
}

module.exports = {
  config: {
    name: "autokick",
    aliases: ["ak", "blacklist", "kill", "hunter"],
    version: "3.0",
    author: "Ry Samir",
    countDown: 2,
    role: 2, // শুধুমাত্র Developer / Bot Admin
    description: {
      bn: "আল্ট্রা পাওয়ারফুল অটো-কিক সিস্টেম (Auto-Demote + Punish Adder + Global Raid)",
      en: "Ultra-powerful Auto-Kick system for developers"
    },
    category: "owner",
    guide: {
      bn:
        "{pn} add [uid/@tag/reply] → টার্গেট লক ও সাথে সাথে কিক\n" +
        "{pn} remove [uid/@tag/reply] → লিস্ট থেকে রিমুভ\n" +
        "{pn} list → সব টার্গেট দেখা\n" +
        "{pn} scan → এই গ্রুপ স্ক্যান করে কিক\n" +
        "{pn} global → সব গ্রুপ একসাথে রেইড\n" +
        "{pn} adder on/off → যে অ্যাড করবে তাকেও কিক\n" +
        "{pn} silent on/off → সাইলেন্ট মোড",
      en: "{pn} add/remove/list/scan/global/adder/silent"
    }
  },

  onStart: async function ({ message, args, event, api, usersData, threadsData }) {
    const sub = args[0]?.toLowerCase();
    const data = loadData();
    const targets = getAllTargets(data);

    const getUIDs = () => {
      if (Object.keys(event.mentions || {}).length > 0) {
        return Object.keys(event.mentions).map(String);
      }
      if (event.messageReply) {
        return [String(event.messageReply.senderID)];
      }
      return args.slice(1).filter(id => /^\d+$/.test(id)).map(String);
    };

    if (sub === "add") {
      const uids = getUIDs();
      if (!uids.length) {
        return message.reply("⚠️ | কিক দিতে UID দিন, মেনশন করুন অথবা মেসেজে রিপ্লাই দিন!");
      }

      const newlyAdded = [];
      for (const uid of uids) {
        if (!targets.includes(uid)) {
          data.targets.push(uid);
          newlyAdded.push(uid);
        }
      }
      saveData(data);

      const allNow = getAllTargets(data);
      let kickedCount = 0;
      for (const uid of allNow) {
        const ok = await forceKick(api, event.threadID, uid, "Direct Add Command");
        if (ok) kickedCount++;
      }

      return message.reply(
        `🔥 | ${newlyAdded.length} টি UID হিটলিস্টে লক করা হয়েছে!\n` +
        (kickedCount > 0 ? `💀 | এই গ্রুপে থাকায় ${kickedCount} জনকে সাথে সাথে কিক দেওয়া হয়েছে!` : "📡 | বট এডমিন পেলেই বা টার্গেট পেলেই অটো কিক হবে।")
      );
    }

    if (sub === "remove" || sub === "del") {
      const uids = getUIDs();
      if (!uids.length) return message.reply("⚠️ | রিমুভ করতে UID দিন বা মেনশন করুন!");

      const locked = uids.filter(id => HARDCODED_TARGETS.includes(id));
      data.targets = data.targets.filter(id => !uids.includes(id));
      saveData(data);

      let reply = `🗑️ | লিস্ট আপডেট করা হয়েছে।`;
      if (locked.length) reply += `\n🔒 | (${locked.join(", ")}) কোডে পার্মানেন্ট লক করা আছে।`;
      return message.reply(reply);
    }

    if (sub === "list") {
      if (!targets.length) return message.reply("📭 | হিটলিস্ট বর্তমানে খালি!");

      const rows = await Promise.all(
        targets.map(async (uid, i) => {
          const name = await usersData.getName(uid).catch(() => "Unknown");
          const tag = HARDCODED_TARGETS.includes(uid) ? " 🔒" : "";
          return `${i + 1}. ${name} (${uid})${tag}`;
        })
      );

      return message.reply(
        `☠️ | 𝗛𝗜𝗧𝗟𝗜𝗦𝗧 (${targets.length})\n━━━━━━━━━━━━━━━━━━\n${rows.join("\n")}\n━━━━━━━━━━━━━━━━━━\n` +
        `⚔️ Punish Adder: ${data.punishAdder ? "ON" : "OFF"} | 🤫 Silent: ${data.silent ? "ON" : "OFF"}`
      );
    }

    if (sub === "adder") {
      const mode = args[1]?.toLowerCase();
      if (mode !== "on" && mode !== "off") return message.reply("⚠️ | ব্যবহার: autokick adder on/off");
      data.punishAdder = mode === "on";
      saveData(data);
      return message.reply(`⚔️ | Punish Adder মোড এখন **${mode.toUpperCase()}**। (টার্গেটকে যে অ্যাড করবে তাকেও কিক দিবে)`);
    }

    if (sub === "silent") {
      const mode = args[1]?.toLowerCase();
      if (mode !== "on" && mode !== "off") return message.reply("⚠️ | ব্যবহার: autokick silent on/off");
      data.silent = mode === "on";
      saveData(data);
      return message.reply(`🤫 | Silent Kick মোড এখন **${mode.toUpperCase()}**।`);
    }

    if (sub === "scan") {
      const threadInfo = await api.getThreadInfo(event.threadID).catch(() => null);
      if (!threadInfo) return message.reply("❌ | গ্রুপের তথ্য পাওয়া যায়নি।");

      const botID = String(api.getCurrentUserID());
      if (!threadInfo.adminIDs?.some(a => String(a.id) === botID)) {
        return message.reply("⚠️ | বটকে আগে এই গ্রুপের এডমিন দিন!");
      }

      let kicked = 0;
      for (const uid of targets) {
        const ok = await forceKick(api, event.threadID, uid, "Manual Group Scan");
        if (ok) kicked++;
      }

      return message.reply(kicked > 0 ? `💀 | স্ক্যান শেষ! ${kicked} জনকে কিক দেওয়া হয়েছে।` : `✅ | গ্রুপে কোনো টার্গেট নেই।`);
    }

    if (sub === "global") {
      if (!targets.length) return message.reply("📭 | হিটলিস্ট খালি!");
      const wait = await message.reply("🌐 | গ্লোবাল রেইড চলছে... সব গ্রুপ থেকে টার্গেটদের কিক দেওয়া হচ্ছে...");

      const allThreads = await threadsData.getAll();
      let totalKicked = 0;
      let groups = 0;

      for (const t of allThreads) {
        if (!t.isGroup) continue;
        let hit = false;
        for (const uid of targets) {
          const ok = await forceKick(api, t.threadID, uid, "Global Raid");
          if (ok) {
            totalKicked++;
            hit = true;
            await new Promise(r => setTimeout(r, 600));
          }
        }
        if (hit) groups++;
      }

      return api.editMessage(
        `🔥 | 𝗚𝗟𝗢𝗕𝗔𝗟 𝗥𝗔𝗜𝗗 𝗗𝗢𝗡𝗘!\n━━━━━━━━━━━━━━━━━━\n💀 মোট কিক: ${totalKicked} জন\n🏠 গ্রুপ: ${groups} টি`,
        wait.messageID
      );
    }

    return message.reply(
      "☠️ | 𝗔𝗨𝗧𝗢-𝗞𝗜𝗖𝗞 𝗨𝗟𝗧𝗥𝗔 𝘃𝟯.𝟬\n━━━━━━━━━━━━━━━━━━\n" +
      "• autokick add [uid/@tag/reply]\n" +
      "• autokick remove [uid/@tag]\n" +
      "• autokick list\n" +
      "• autokick scan\n" +
      "• autokick global\n" +
      "• autokick adder on/off\n" +
      "• autokick silent on/off"
    );
  },

  // সব ধরনের গ্রুপ ইভেন্ট মনিটর করবে
  onEvent: async function ({ event, api }) {
    const data = loadData();
    const targets = getAllTargets(data);
    if (!targets.length) return;

    const botID = String(api.getCurrentUserID());

    // ১. বটকে এডমিন দেওয়ার সাথে সাথেই পুরো গ্রুপ চেক করে কিক
    if (event.logMessageType === "log:thread-admins") {
      if (String(event.logMessageData?.TARGET_ID) === botID && event.logMessageData?.ADMIN_EVENT === "add_admin") {
        for (const uid of targets) {
          const ok = await forceKick(api, event.threadID, uid, "Bot Promoted to Admin");
          if (ok && !data.silent) {
            api.sendMessage(`⚡ | বট এডমিন হওয়ার সাথে সাথেই ডেভেলপারের টার্গেট (${uid}) কে কিক দেওয়া হলো!`, event.threadID);
          }
        }
      }
    }

    // ২. টার্গেট গ্রুপে ঢুকলে বা কেউ অ্যাড করলে (Anti-Readd + Punish Adder)
    if (event.logMessageType === "log:subscribe") {
      const added = event.logMessageData?.addedParticipants || [];
