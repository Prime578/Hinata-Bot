const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const GIFEncoder = require("gif-encoder-2");
const moment = require("moment-timezone");

if (!global.temp.welcomeEvent) global.temp.welcomeEvent = {};

function getNumberSuffix(n) {
	if (n % 10 === 1 && n % 100 !== 11) return "ꜱᴛ";
	if (n % 10 === 2 && n % 100 !== 12) return "ɴᴅ";
	if (n % 10 === 3 && n % 100 !== 13) return "ʀᴅ";
	return "ᴛʜ";
}

async function getThreadInfoAccurate(threadID, threadsData, api) {
	let threadName = "";
	let participantIDs = [];
	let adminIDs = [];

	try {
		const liveInfo = await api.getThreadInfo(threadID);
		if (liveInfo) {
			threadName = liveInfo.threadName || liveInfo.name || "";
			participantIDs = liveInfo.participantIDs || [];
			adminIDs = liveInfo.adminIDs || [];
		}
	} catch {}

	try {
		const dbData = await threadsData.get(threadID);
		if (!threadName && dbData?.threadName) threadName = dbData.threadName;
		if (!participantIDs.length && Array.isArray(dbData?.members)) {
			participantIDs = dbData.members.filter(m => m.inGroup !== false);
		}
		if (!adminIDs.length && Array.isArray(dbData?.adminIDs)) {
			adminIDs = dbData.adminIDs;
		}
	} catch {}

	return {
		threadName: threadName || "OUR GROUP",
		totalMembers: participantIDs.length || 1,
		totalAdmins: adminIDs.length || 1
	};
}

async function getUserNameSafe(userID, usersData, api) {
	try {
		let name = await usersData.getName(userID);
		if (name && name !== "ᴜɴᴋɴᴏᴡɴ" && name !== "Unknown") return name;
		const info = await api.getUserInfo(userID);
		return info?.[userID]?.name || `User ${userID}`;
	} catch {
		return `User ${userID}`;
	}
}

module.exports = {
	config: {
		name: "welcome",
		version: "8.2",
		author: "Ry Samir",
		category: "events"
	},
	langs: {
		en: {
			welcomeMessage: "🤖 ʙᴏᴛ ɪɴɪᴛɪᴀʟɪᴢᴀᴛɪᴏɴ\n" +
				"├─ ꜱᴛᴀᴛᴜꜱ: ᴀᴄᴛɪᴠᴇ\n" +
				"├─ ᴘʀᴇꜰɪx: %1\n" +
				"└─ ᴄᴏᴍᴍᴀɴᴅ ʟɪꜱᴛ: %1ʜᴇʟᴘ"
		}
	},
	onStart: async ({ threadsData, event, api, getLang, usersData }) => {
		if (event.logMessageType !== "log:subscribe") return;
		const { threadID } = event;
		const prefix = global.utils.getPrefix(threadID);
		const dataAddedParticipants = event.logMessageData.addedParticipants;
		const botID = api.getCurrentUserID();

		// বট নিজে গ্রুপে অ্যাড হলে
		if (dataAddedParticipants.some(u => u.userFbId == botID)) {
			const { nickNameBot, threadApproval } = global.GoatBot.config;
			if (nickNameBot) api.changeNickname(nickNameBot, threadID, botID);
			try {
				if (threadApproval?.enable) {
					const isAutoApproved = threadApproval.autoApprovedThreads?.includes(threadID);
					if (isAutoApproved) {
						await threadsData.set(threadID, { approved: true });
						setTimeout(async () => {
							try { await api.sendMessage(getLang("welcomeMessage", prefix), threadID); } catch {}
						}, 2000);
						return;
					}
					await threadsData.set(threadID, { approved: false });
					return;
				}
			} catch {}
			setTimeout(async () => {
				try { await api.sendMessage(getLang("welcomeMessage", prefix), threadID); } catch {}
			}, 2000);
			return;
		}

		// নতুন মেম্বার জয়েন করলে
		if (!global.temp.welcomeEvent[threadID]) {
			global.temp.welcomeEvent[threadID] = { joinTimeout: null, dataAddedParticipants: [], inviterID: event.author };
		}
		global.temp.welcomeEvent[threadID].dataAddedParticipants.push(...dataAddedParticipants);
		global.temp.welcomeEvent[threadID].inviterID = event.author;

		clearTimeout(global.temp.welcomeEvent[threadID].joinTimeout);
		global.temp.welcomeEvent[threadID].joinTimeout = setTimeout(async () => {
			try {
				const threadData = await threadsData.get(threadID);
				if (threadData?.settings?.sendWelcomeMessage === false) return;

				const newUsers = global.temp.welcomeEvent[threadID].dataAddedParticipants;
				const inviterID = global.temp.welcomeEvent[threadID].inviterID;
				const dataBanned = threadData?.data?.banned_ban || [];
				const usersToWelcome = newUsers.filter(u => !dataBanned.some(b => b.id == u.userFbId));
				if (!usersToWelcome.length) return;

				const tmpDir = path.join(__dirname, "cache");
				const srcDir = path.join(__dirname, "src");
				await fs.ensureDir(tmpDir);
				await fs.ensureDir(srcDir);

				// লোকাল src ফোল্ডারের ব্যাকগ্রাউন্ড ছবিগুলো
				const localBgs = fs.readdirSync(srcDir).filter(f => /\.(png|jpg|jpeg)$/i.test(f));

				// যে গ্রুপে অ্যাড হয়েছে সেই গ্রুপের নাম, মেম্বার ও অ্যাডমিন সংখ্যা সংগ্রহ
				const { threadName, totalMembers, totalAdmins } = await getThreadInfoAccurate(threadID, threadsData, api);
				const displayGroupName = threadName.toUpperCase();
				const inviterName = inviterID ? await getUserNameSafe(inviterID, usersData, api) : "Direct / Link";

				// ইনভাইটারের প্রোফাইল ছবি লোড
				let inviterAvatar = null;
				if (inviterID) {
					try {
						const invUrl = `https://facebook.com{inviterID}/picture?width=300&height=300&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
						const invRes = await axios.get(invUrl, { responseType: "arraybuffer" });
						inviterAvatar = await loadImage(Buffer.from(invRes.data));
					} catch {}
				}

				for (const user of usersToWelcome) {
					const outputPath = path.join(tmpDir, `welcome_${user.userFbId}_${Date.now()}.gif`);
					try {
						// নতুন মেম্বারের নিজের প্রোফাইল ছবি
						const avatarURL = `https://facebook.com{user.userFbId}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
						const avatarRes = await axios.get(avatarURL, { responseType: "arraybuffer" });
						const avatar = await loadImage(Buffer.from(avatarRes.data));

						// র‍্যান্ডম ব্যাকগ্রাউন্ড লোড
						let bg = null;
						if (localBgs.length > 0) {
							const chosenBg = localBgs[Math.floor(Math.random() * localBgs.length)];
							bg = await loadImage(path.join(srcDir, chosenBg));
						}

						const W = 720, H = 405;
						const encoder = new GIFEncoder(W, H);
						const writeStream = fs.createWriteStream(outputPath);

						encoder.createReadStream().pipe(writeStream);
						encoder.start();
						encoder.setRepeat(0);
						encoder.setDelay(70);
						encoder.setQuality(12);

						const canvas = createCanvas(W, H);
						const ctx = canvas.getContext("2d");

						const rainDrops = Array.from({ length: 35 }, () => ({
							x: Math.random() * W,
							y: Math.random() * H,
							len: 12 + Math.random() * 18,
							speed: 14 + Math.random() * 12
						}));

						const totalFrames = 18;
						const cx = W / 2;
						const cy = 205;
						const r = 64;

						for (let f = 0; f < totalFrames; f++) {
							const rot = (f / totalFrames) * Math.PI * 2;

							// ব্যাকগ্রাউন্ড ও ডার্ক ওভারলে
							if (bg) {
								ctx.drawImage(bg, 0, 0, W, H);
								ctx.fillStyle = "rgba(8, 12, 26, 0.68)";
								ctx.fillRect(0, 0, W, H);
							} else {
								ctx.fillStyle = "#0a0e1a";
								ctx.fillRect(0, 0, W, H);
							}

							// অ্যানিমেটেড রেইন ইফেক্ট
							ctx.strokeStyle = "rgba(0, 255, 170, 0.35)";
							ctx.lineWidth = 1.5;
							rainDrops.forEach(d => {
								d.y += d.speed;
								d.x -= d.speed * 0.25;
								if (d.y > H) { d.y = -20; d.x = Math.random() * W; }
								ctx.beginPath();
								ctx.moveTo(d.x, d.y);
								ctx.lineTo(d.x - 4, d.y + d.len);
								ctx.stroke();
							});

							// উপরের হেডার বার: গ্রুপের নাম, মেম্বার ও অ্যাডমিন সংখ্যা
							ctx.fillStyle = "rgba(0, 0, 0, 0.50)";
							ctx.fillRect(0, 0, W, 68);

							ctx.textAlign = "left";
							ctx.font = "bold 20px Arial";
							ctx.fillStyle = "#ffffff";
							const shortGroupName = displayGroupName.length > 26 ? displayGroupName.slice(0, 26) + "..." : displayGroupName;
							ctx.fillText(shortGroupName, 22, 30);

							ctx.font = "bold 14px Arial";
							ctx.fillStyle = "#5cff9d";
							ctx.fillText(`👥 ${totalMembers} Members   👑 ${totalAdmins} Admins`, 22, 52);

							// ডান পাশে Invited By
							ctx.textAlign = "right";
							ctx.font = "13px Arial";
							ctx.fillStyle = "#bbbbbb";
							ctx.fillText("Invited by:", W - 78, 28);

							ctx.font = "bold 15px Arial";
							ctx.fillStyle = "#ffffff";
							const shortInviter = inviterName.length > 18 ? inviterName.slice(0, 18) + "..." : inviterName;
							ctx.fillText(shortInviter, W - 78, 50);

							// ইনভাইটারের ছোট প্রোফাইল ছবি
							ctx.save();
							ctx.beginPath();
							ctx.arc(W - 42, 34, 22, 0, Math.PI * 2);
							ctx.closePath();
							ctx.clip();
							if (inviterAvatar) {
								ctx.drawImage(inviterAvatar, W - 64, 12, 44, 44);
							} else {
								ctx.drawImage(avatar, W - 64, 12, 44, 44);
							}
							ctx.restore();
							ctx.strokeStyle = "#ff4dff";
							ctx.lineWidth = 2;
							ctx.beginPath();
							ctx.arc(W - 42, 34, 22, 0, Math.PI * 2);
							ctx.stroke();

							// WELCOME গ্লোয়িং টেক্সট
							ctx.textAlign = "center";
							ctx.font = "bold 40px Georgia";
							ctx.fillStyle = "#5cff9d";
							ctx.shadowColor = "#00ff66";
							ctx.shadowBlur = 18;
							ctx.fillText("WELCOME", cx, 114);
							ctx.shadowBlur = 0;

							// ঘূর্ণায়মান নিয়ন রিং ও HUD বক্স
							ctx.save();
							ctx.translate(cx, cy);
							ctx.rotate(rot);
							ctx.strokeStyle = "#39ff88";
							ctx.shadowColor = "#00ff66";
							ctx.shadowBlur = 12;
							ctx.lineWidth = 3;
							ctx.beginPath();
							ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
							ctx.stroke();

							for (let i = 0; i < 8; i++) {
								const ang = (i * Math.PI) / 4;
								const rx = Math.cos(ang) * (r + 24);
								const ry = Math.sin(ang) * (r + 24);
								ctx.strokeStyle = "#5cff9d";
								ctx.lineWidth = 2;
								if (i % 2 === 0) {
									ctx.strokeRect(rx - 5, ry - 5, 10, 10);
								} else {
									ctx.beginPath();
									ctx.arc(rx, ry, 4, 0, Math.PI * 2);
									ctx.stroke();
								}
							}
							ctx.restore();

							// নতুন মেম্বারের নিজের প্রোফাইল ছবি
							ctx.save();
							ctx.beginPath();
