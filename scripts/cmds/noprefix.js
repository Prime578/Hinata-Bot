!cmd install Noprefix.js const fs = require("fs-extra");
const path = require("path");

const DB = path.join(__dirname, "cache", "noprefix_ry.json");

const load = () => {
	try { return fs.readJsonSync(DB); } catch { return { enabled: true }; }
};
const save = (d) => {
	fs.ensureDirSync(path.dirname(DB));
	fs.writeJsonSync(DB, d);
};

module.exports = {
	config: {
		name: "noprefix",
		aliases: ["np"],
		version: "2.0",
		author: "Ry Samir",
		countDown: 3,
		role: 2,
		description: "Admins can use commands without prefix",
		category: "owner",
		guide: "{pn} on | off | status"
	},

	onStart: async function ({ message, args }) {
		const data = load();
		const a = (args[0] || "status").toLowerCase();
		if (a === "on") data.enabled = true;
		else if (a === "off") data.enabled = false;
		else return message.reply(`NoPrefix is ${data.enabled ? "ON ✅" : "OFF ❌"}\nUse: noprefix on/off`);
		save(data);
		return message.reply(`NoPrefix turned ${data.enabled ? "ON ✅" : "OFF ❌"}`);
	},

	onChat: async function (params) {
		try {
			const { event, message, usersData, threadsData } = params;
			const body = (event.body || "").trim();
			if (!body || !load().enabled) return;

			const G = global.GoatBot;
			const cfg = G.config || {};

			// skip if message already uses a prefix
			let threadPrefix = cfg.prefix;
			try { threadPrefix = (await threadsData.get(event.threadID, "data.prefix")) || cfg.prefix; } catch {}
			if (body.startsWith(threadPrefix) || body.startsWith(cfg.prefix)) return;

			// only bot admins
			const admins = [...(cfg.adminBot || []), ...(cfg.superAdminBot || [])].map(String);
			if (!admins.includes(String(event.senderID))) return;

			const args = body.split(/\s+/);
			const word = args.shift().toLowerCase();
			const name = G.commands.has(word) ? word : G.aliases.get(word);
			if (!name) return;

			const cmd = G.commands.get(name);
			if (!cmd || typeof cmd.onStart !== "function") return;
			if (cmd.config.name === "noprefix" && !args.length) return;

			const lang = cfg.language || "en";
			const getLang = (key, ...vals) => {
				let t = (cmd.langs && cmd.langs[lang] && cmd.langs[lang][key]) || "";
				vals.forEach((v, i) => (t = t.replace(new RegExp(`%${i + 1}`, "g"), v)));
				return t;
			};

			await cmd.onStart({
				...params,
				args,
				commandName: cmd.config.name,
				role: 2,
				getLang,
				prefix: threadPrefix,
				envCommands: (G.envCommands && G.envCommands[cmd.config.name]) || {},
				envGlobal: G.envGlobal || {},
				envConfig: (G.envCommands && G.envCommands[cmd.config.name]) || {}
			});
		} catch (e) {
			console.error("[noprefix]", e);
		}
	}
};
