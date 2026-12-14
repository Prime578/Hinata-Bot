const os = require("os");
const { performance } = require("perf_hooks");

function formatUptime(seconds) {
	const d = Math.floor(seconds / (3600 * 24));
	const h = Math.floor((seconds % (3600 * 24)) / 3600);
	const m = Math.floor((seconds % 3600) / 60);
	const s = Math.floor(seconds % 60);
	return `${d}d ${h}h ${m}m ${s}s`;
}

function getProgressBar(percentage, length = 10) {
	const filled = Math.round((percentage / 100) * length);
	const empty = length - filled;
	return "█".repeat(Math.max(0, filled)) + "░".repeat(Math.max(0, empty));
}

module.exports = {
	config: {
		name: "monitor",
		aliases: ["sysinfo", "botstats", "health", "mon"],
		version: "1.1",
		author: "👑Ry Samir",
		countDown: 5,
		role: 2, // Bot Admin only
		shortDescription: {
			en: "Monitor bot health, ping, CPU, and memory"
		},
		longDescription: {
			en: "Displays real-time system performance, API ping, uptime, and database counts for MahMUD's GoatBot fork."
		},
		category: "system",
		guide: {
			en: "{pn}"
		}
	},

	onStart: async function ({ message, api, threadsData, usersData }) {
		const startPing = performance.now();
		const loadingMsg = await message.reply("🔄 𝗖𝗵𝗲𝗰𝗸𝗶𝗻𝗴 𝘀𝘆𝘀𝘁𝗲𝗺 𝗵𝗲𝗮𝗹𝘁𝗵 & 𝗯𝗼𝘁 𝘀𝘁𝗮𝘁𝘂𝘀...");
		const ping = Math.round(performance.now() - startPing);

		try {
			// System Memory
			const totalMem = os.totalmem() / (1024 ** 3);
			const freeMem = os.freemem() / (1024 ** 3);
			const usedMem = totalMem - freeMem;
			const memPercent = ((usedMem / totalMem) * 100).toFixed(1);

			// Bot Process Memory (RSS)
			const botRamMB = (process.memoryUsage().rss / (1024 ** 2)).toFixed(2);

			// CPU Info & Load
			const cpus = os.cpus();
			const cpuModel = cpus[0] ? cpus[0].model.trim() : "Unknown CPU";
			const cpuCores = cpus.length;
			const loadAvg = os.loadavg()[0];
			const cpuPercent = Math.min(100, ((loadAvg / cpuCores) * 100)).toFixed(1);

			// Uptime
			const botUptime = formatUptime(process.uptime());
			const sysUptime = formatUptime(os.uptime());

			// Database & Command Counts
			const allUsers = await usersData.getAll();
			const allThreads = await threadsData.getAll();
			const totalCmds = global.GoatBot?.commands?.size || 0;
			const totalEvents = global.GoatBot?.eventCommands?.size || 0;

			// Health Status Indicator
			let healthStatus = "🟢 𝗢𝗽𝘁𝗶𝗺𝗮𝗹";
			if (ping > 800 || memPercent > 90) {
				healthStatus = "🔴 𝗛𝗶𝗴𝗵 𝗟𝗼𝗮𝗱 / 𝗟𝗮𝗴";
			} else if (ping > 400 || memPercent > 75) {
				healthStatus = "🟡 𝗠𝗼𝗱𝗲𝗿𝗮𝘁𝗲";
			}

			const report = 
`📊 𝗕𝗢𝗧 & 𝗦𝗬𝗦𝗧𝗘𝗠 𝗠𝗢𝗡𝗜𝗧𝗢𝗥
━━━━━━━━━━━━━━━━━━━━
🩺 𝗦𝘁𝗮𝘁𝘂𝘀: ${healthStatus}
⚡ 𝗔𝗣𝗜 𝗣𝗶𝗻𝗴: ${ping}ms
⏱️ 𝗕𝗼𝘁 𝗨𝗽𝘁𝗶𝗺𝗲: ${botUptime}
🖥️ 𝗦𝘆𝘀𝘁𝗲𝗺 𝗨𝗽𝘁𝗶𝗺𝗲: ${sysUptime}

🧠 𝗠𝗲𝗺𝗼𝗿𝘆 (𝗥𝗔𝗠):
• 𝗕𝗼𝘁 𝗨𝘀𝗮𝗴𝗲: ${botRamMB} MB
• 𝗦𝘆𝘀𝘁𝗲𝗺: ${usedMem.toFixed(2)} GB / ${totalMem.toFixed(2)} GB (${memPercent}%)
• [${getProgressBar(memPercent)}]

⚙️ 𝗖𝗣𝗨 & 𝗢𝗦:
• 𝗠𝗼𝗱𝗲𝗹: ${cpuModel.slice(0, 28)}...
• 𝗖𝗼𝗿𝗲𝘀: ${cpuCores} Cores | 𝗟𝗼𝗮𝗱: ${cpuPercent}%
• 𝗣𝗹𝗮𝘁𝗳𝗼𝗿𝗺: ${os.type()} (${os.arch()})
• 𝗡𝗼𝗱𝗲.𝗷𝘀: ${process.version}

🗄️ 𝗕𝗼𝘁 𝗗𝗮𝘁𝗮𝗯𝗮𝘀𝗲:
• 𝗧𝗼𝘁𝗮𝗹 𝗨𝘀𝗲𝗿𝘀: ${allUsers.length}
• 𝗧𝗼𝘁𝗮𝗹 𝗚𝗿𝗼𝘂𝗽𝘀: ${allThreads.length}
• 𝗖𝗼𝗺𝗺𝗮𝗻𝗱𝘀: ${totalCmds} | 𝗘𝘃𝗲𝗻𝘁𝘀: ${totalEvents}
━━━━━━━━━━━━━━━━━━━━
👨‍💻 𝗗𝗲𝘃𝗲𝗹𝗼𝗽𝗲𝗿: 👑Ry Samir`;

			await api.editMessage(report, loadingMsg.messageID);
		} catch (error) {
			console.error("Monitor Command Error:", error);
			await api.editMessage(`❌ 𝗙𝗮𝗶𝗹𝗲𝗱 𝘁𝗼 𝗳𝗲𝘁𝗰𝗵 𝗺𝗼𝗻𝗶𝘁𝗼𝗿 𝗱𝗮𝘁𝗮:\n${error.message}`, loadingMsg.messageID);
		}
	}
};
