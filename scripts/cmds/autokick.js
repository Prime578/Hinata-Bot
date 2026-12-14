const fs = require("fs");
const path = require("path");

const HARDCODED = []; // স্থায়ী UID এখানে দিন: ["1000xxx"]
const DEV_UID = "";   // আপনার UID দিন
const dbPath = path.join(__dirname, "cache", "autokick.json");

function getData() {
  try {
    if (!fs.existsSync(dbPath)) {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      fs.writeFileSync(dbPath, JSON.stringify({ targets: [], adder: true, silent: false }));
    }
    return JSON.parse(fs.readFileSync(dbPath, "utf8"));
  } catch (e) {
    return { targets: [], adder: true, silent: false };
  }
}

function saveData(data) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  data.targets = [...new Set(data.targets.map(String))].filter(x => !HARDCODED.includes(x));
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

async function kickUser(api, threadID, uid, reason) {
  try {
    const botID = String(api.getCurrentUserID());
    uid = String(uid);
    if (uid === botID || uid === String(DEV_UID)) return false;

    const info = await api.getThreadInfo(threadID);
    if (!info.adminIDs?.some(a => String(a.id) === botID)) return false;
    if (!info.participantIDs?.some(id => String(id) === uid)) return false;

    if (info.adminIDs?.some(a => String(a.id) === uid) && api.changeAdminStatus) {
      await api.changeAdminStatus(threadID, uid, false).catch(() => {});
      await new Promise(r => setTimeout(r, 300));
    }

    await api.removeUserFromGroup(uid, threadID);
    if (DEV_UID) {
      api.sendMessage(`⚡ Kicked: ${uid}\n🏠 Group: ${info.threadName || threadID}\n📌 Reason: ${reason}`, String(DEV_UID)).catch(() => {});
    }
    return true;
  } catch (e) {
    return false;
  }
}

module.exports = {
  config: {
    name: "autokick",
    aliases: ["ak", "blacklist", "kill"],
    version: "3.1",
    author: "Ry Samir",
    countDown: 2,
    role: 2,
    description: { en: "Auto-kick blacklist system" },
    category: "owner",
    guide: { en: "{pn} add/remove/list/scan/global/adder/silent" }
  },

  onStart: async function ({ message, args, event, api, usersData, threadsData }) {
    const sub = args[0]?.toLowerCase();
    const data = getData();
    const allTargets = [...new Set([...HARDCODED.map(String), ...data.targets])];

    const getUIDs = () => {
      if (Object.keys(event.mentions || {}).length) return Object.keys(event.mentions).map(String);
      if (event.messageReply) return [String(event.messageReply.senderID)];
      return args.slice(1).filter(x => /^\d+$/.test(x)).map(String);
    };

    if (sub === "add") {
      const uids = getUIDs();
      if (!uids.length) return message.reply("⚠️ UID দিন, মেনশন করুন বা রিপ্লাই দিন!");
      uids.forEach(id => { if (!allTargets.includes(id)) data.targets.push(id); });
      saveData(data);

      let kicked = 0;
      for (const id of [...HARDCODED, ...data.targets]) {
        if (await kickUser(api, event.threadID, id, "Direct Add")) kicked++;
      }
      return message.reply(`🔥 লিস্টে সেভ হয়েছে! ${kicked > 0 ? `💀 সাথে সাথে ${kicked} জনকে কিক দেওয়া হলো!` : "📡 বট এডমিন পেলেই কিক দিবে।"}`);
    }

    if (sub === "remove" || sub === "del") {
      const uids = getUIDs();
      if (!uids.length) return message.reply("⚠️ রিমুভ করতে UID বা মেনশন দিন!");
      data.targets = data.targets.filter(id => !uids.includes(id));
      saveData(data);
      return message.reply("🗑️ লিস্ট থেকে রিমুভ করা হয়েছে।");
    }

    if (sub === "list") {
      if (!allTargets.length) return message.reply("📭 হিটলিস্ট খালি!");
      const list = await Promise.all(allTargets.map(async (id, i) => `${i + 1}. ${await usersData.getName(id).catch(() => "User")} (${id})`));
      return message.reply(`☠️ 𝗛𝗜𝗧𝗟𝗜𝗦𝗧 (${allTargets.length})\n━━━━━━━━━━━━\n${list.join("\n")}\n━━━━━━━━━━━━\n⚔️ Adder Kick: ${data.adder ? "ON" : "OFF"} | 🤫 Silent: ${data.silent ? "ON" : "OFF"}`);
    }

    if (sub === "adder") {
      const m = args[1]?.toLowerCase();
      if (m !== "on" && m !== "off") return message.reply("⚠️ ব্যবহার: autokick adder on/off");
      data.adder = m === "on";
      saveData(data);
      return message.reply(`⚔️ Adder Kick এখন ${m.toUpperCase()}`);
    }

    if (sub === "silent") {
      const m = args[1]?.toLowerCase();
      if (m !== "on" && m !== "off") return message.reply("⚠️ ব্যবহার: autokick silent on/off");
      data.silent = m === "on";
      saveData(data);
      return message.reply(`🤫 Silent Mode এখন ${m.toUpperCase()}`);
    }

    if (sub === "scan") {
      let kicked = 0;
      for (const id of allTargets) if (await kickUser(api, event.threadID, id, "Scan")) kicked++;
      return message.reply(kicked > 0 ? `💀 স্ক্যান করে ${kicked} জনকে কিক দেওয়া হলো!` : "✅ কোনো টার্গেট পাওয়া যায়নি।");
    }

    if (sub === "global") {
      const threads = await threadsData.getAll();
      let total = 0;
      for (const t of threads) {
        if (!t.isGroup) continue;
        for (const id of allTargets) {
          if (await kickUser(api, t.threadID, id, "Global Raid")) {
            total++;
            await new Promise(r => setTimeout(r, 500));
          }
        }
      }
      return message.reply(`🌐 গ্লোবাল রেইড শেষ! মোট ${total} জনকে কিক দেওয়া হয়েছে।`);
    }

    return message.reply("☠️ 𝗔𝗨𝗧𝗢-𝗞𝗜𝗖𝗞 𝘃𝟯.𝟭\n• autokick add [uid/tag/reply]\n• autokick remove [uid/tag]\n• autokick list\n• autokick scan\n• autokick global\n• autokick adder on/off\n• autokick silent on/off");
  },

  onEvent: async function ({ event, api }) {
    const data = getData();
    const allTargets = [...new Set([...HARDCODED.map(String), ...data.targets])];
    if (!allTargets.length) return;
    const botID = String(api.getCurrentUserID());

    if (event.logMessageType === "log:thread-admins" && String(event.logMessageData?.TARGET_ID) === botID) {
      for (const id of allTargets) await kickUser(api, event.threadID, id, "Bot Promoted");
    }

    if (event.logMessageType === "log:subscribe") {
      const added = event.logMessageData?.addedParticipants || [];
      let found = false;
      for (const u of added) {
        if (allTargets.includes(String(u.userFbId))) {
          if (await kickUser(api, event.threadID, u.userFbId, "Target Joined")) found = true;
        }
      }
      if (found && data.adder && String(event.author) !== botID && !allTargets.includes(String(event.author))) {
        await kickUser(api, event.threadID, event.author, "Added Target");
      }
    }
  },

  onChat: async function ({ event, api }) {
    if (!event.isGroup) return;
    const data = getData();
    const allTargets = [...new Set([...HARDCODED.map(String), ...data.targets])];
    if (allTargets.includes(String(event.senderID))) {
      await kickUser(api, event.threadID, event.senderID, "Target Messaged");
    }
  }
};
