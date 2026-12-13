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
    version: "1.0",
    author: "Ry Samir",
    countDown: 3,
    role: 3,
    category: "owner",
    shortDescription: { en: "Manage the VIP list" },
    guide: {
      en: "{pn} → check your VIP status\n{pn} list → show all VIPs\n{pn} add @user | reply | uid → add VIP (admin)\n{pn} remove @user | reply | uid → remove VIP (admin)"
    }
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID, senderID, messageReply, mentions } = event;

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

    try {
      const sub = (args[0] || "").toLowerCase();
      const vips = load();

      // admin check
      const admins = (global.GoatBot && global.GoatBot.config && global.GoatBot.config.adminBot) || [];
      const isAdmin = admins.map(String).includes(String(senderID));

      // find target uid
      const getTarget = () => {
        if (messageReply) return String(messageReply.senderID);
        const m = Object.keys(mentions || {});
        if (m.length) return String(m[0]);
        const num = args.find(a => /^\d{5,}$/.test(a));
        return num ? String(num) : null;
      };

      // ---- list ----
      if (sub === "list") {
        if (!vips.length) return send("👑 The VIP list is empty.");
        let names = {};
        try { names = await api.getUserInfo(vips); } catch (e) {}
        const lines = vips.map((id, i) => `${i + 1}. ${(names[id] && names[id].name) || "Unknown"} — ${id}`);
        return send(`👑 VIP List (${vips.length})\n━━━━━━━━━━━━\n${lines.join("\n")}`);
      }

      // ---- add / remove ----
      if (sub === "add" || sub === "remove" || sub === "rm") {
        if (!isAdmin) return send("⛔ Only bot admins can manage VIPs.");
        const target = getTarget();
        if (!target) return send("⚠️ Mention a user, reply to their message, or give a UID.");

        if (sub === "add") {
          if (vips.includes(target)) return send("ℹ️ That user is already a VIP.");
          vips.push(target);
          save(vips);
          return send(`✅ Added ${target} to the VIP list. 👑`);
        }

        if (!vips.includes(target)) return send("ℹ️ That user isn't in the VIP list.");
        save(vips.filter(id => id !== target));
        return send(`🗑️ Removed ${target} from the VIP list.`);
      }

      // ---- default: status ----
      if (vips.includes(String(senderID))) return send("👑 You are a VIP member. Enjoy the perks!");
      return send("❌ You are not a VIP yet. Contact an admin to get VIP access.");
    } catch (err) {
      console.error("vip.js error:", err);
      return api.sendMessage("❌ Something went wrong in the VIP command.", threadID, () => {}, messageID);
    }
  }
};
