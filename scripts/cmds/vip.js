
const fs = require("fs");
const path = require("path");
const DB = path.join(__dirname, "cache", "vip.json");

const load = () => {
  try {
    if (!fs.existsSync(path.dirname(DB))) fs.mkdirSync(path.dirname(DB), { recursive: true });
    if (!fs.existsSync(DB)) fs.writeFileSync(DB, "[]");
    return JSON.parse(fs.readFileSync(DB, "utf8"));
  } catch (e) {
    return [];
  }
};
const save = (data) => fs.writeFileSync(DB, JSON.stringify(data, null, 2));

module.exports = {
  config: {
    name: "vip",
    version: "1.1",
    author: "Ry Samir",
    countDown: 3,
    role: 2,
    category: "owner",
    shortDescription: { en: "Manage the VIP list" },
    guide: {
      en: "{pn} → check your VIP status\n{pn} list → show all VIPs\n{pn} add @user | reply | uid → add VIP (admin)\n{pn} remove @user | reply | uid → remove VIP (admin)"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const { senderID, messageReply, mentions } = event;

    try {
      const sub = (args[0] || "").toLowerCase();
      const vips = load();

      const admins = (global.GoatBot && global.GoatBot.config && global.GoatBot.config.adminBot) || [];
      const isAdmin = admins.map(String).includes(String(senderID));

      const getTarget = () => {
        if (messageReply) return String(messageReply.senderID);
        const m = Object.keys(mentions || {});
        if (m.length) return String(m[0]);
        const num = args.find(a => /^\d{5,}$/.test(a));
        return num ? String(num) : null;
      };

      if (sub === "list") {
        if (!vips.length) return message.reply("👑 The VIP list is empty.");
        let names = {};
        try { names = await api.getUserInfo(vips); } catch (e) {}
        const lines = vips.map((id, i) => `${i + 1}. ${(names[id] && names[id].name) || "Unknown"} — ${id}`);
        return message.reply(`👑 VIP List (${vips.length})\n━━━━━━━━━━━━\n${lines.join("\n")}`);
      }

      if (sub === "add" || sub === "remove" || sub === "rm") {
        if (!isAdmin) return message.reply("⛔ Only bot admins can manage VIPs.");
        const target = getTarget();
        if (!target) return message.reply("⚠️ Mention a user, reply to their message, or give a UID.");

        if (sub === "add") {
          if (vips.includes(target)) return message.reply("ℹ️ That user is already a VIP.");
          vips.push(target);
          save(vips);
          return message.reply(`✅ Added ${target} to the VIP list. 👑`);
        }

        if (!vips.includes(target)) return message.reply("ℹ️ That user isn't in the VIP list.");
        save(vips.filter(id => id !== target));
        return message.reply(`🗑️ Removed ${target} from the VIP list.`);
      }

      if (vips.includes(String(senderID))) return message.reply("👑 You are a VIP member. Enjoy the perks!");
      return message.reply("❌ You are not a VIP yet. Contact an admin to get VIP access.");
    } catch (err) {
      console.error("vip.js error:", err);
      return message.reply("❌ Something went wrong in the VIP command.");
    }
  }
};
