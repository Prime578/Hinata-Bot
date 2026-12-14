module.exports = {
	config: {
		name: "crash",
		aliases: ["aviator", "plane", "1xbet"],
		version: "1.1",
		author: "Ry Samir",
		countDown: 5,
		role: 0,
		description: {
			en: "Play the Plane Crash multiplier game",
			bn: "প্লেন ক্র্যাশ গেম খেলে টাকা জিতুন"
		},
		category: "game",
		guide: {
			en: "{pn} <bet amount>\nExample: {pn} 500",
			bn: "{pn} <টাকার পরিমাণ>\nউদাহরণ: {pn} 500"
		}
	},

	onStart: async function ({ message, args, event, usersData, api }) {
		const { senderID } = event;

		global.GoatBot.crashGames = global.GoatBot.crashGames || {};
		if (global.GoatBot.crashGames[senderID]) {
			return message.reply("⚠️ আপনার একটি প্লেন ইতিমধ্যেই আকাশে উড়ছে! আগে সেটিতে রিপ্লাই দিয়ে 'cashout' লিখুন।");
		}

		const bet = parseInt(args[0], 10);
		if (isNaN(bet) || bet < 50) {
			return message.reply("❌ সঠিক টাকার পরিমাণ দিন (সর্বনিম্ন: 50$)।\nউদাহরণ: crash 500");
		}

		const userData = await usersData.get(senderID);
		const currentMoney = userData.money || 0;
		if (currentMoney < bet) {
			return message.reply(`💸 আপনার পর্যাপ্ত ব্যালেন্স নেই! বর্তমান ব্যালেন্স: ${currentMoney}$`);
		}

		await usersData.set(senderID, {
			money: currentMoney - bet,
			data: userData.data
		});

		// ক্র্যাশ পয়েন্ট নির্ধারণ (সর্বোচ্চ 50x)
		const r = Math.random();
		let crashPoint;
		if (r < 0.05) {
			crashPoint = 1.00;
		} else {
			crashPoint = Math.max(1.05, parseFloat((0.96 / (1 - r)).toFixed(2)));
			if (crashPoint > 50) crashPoint = 50.00;
		}

		const gameState = {
			senderID,
			bet,
			multiplier: 1.00,
			crashPoint,
			cashedOut: false,
			crashed: false,
			messageID: null,
			timer: null
		};

		global.GoatBot.crashGames[senderID] = gameState;

		const buildDisplay = (mult, status) => {
			const bars = Math.min(10, Math.floor((mult - 1) * 3));
			const trail = "━".repeat(bars);
			const icon = status === "CRASHED" ? "💥" : status === "WIN" ? "💰" : "✈️";

			let header = "🛫 𝗣𝗟𝗔𝗡𝗘 𝗖𝗥𝗔𝗦𝗛 • 𝗔𝗩𝗜𝗔𝗧𝗢𝗥";
			if (status === "CRASHED") header = "💥 𝗙𝗟𝗘𝗪 𝗔𝗪𝗔𝗬! (𝗖𝗥𝗔𝗦𝗛𝗘𝗗)";
			if (status === "WIN") header = "🎉 𝗖𝗔𝗦𝗛𝗘𝗗 𝗢𝗨𝗧 𝗦𝗔𝗙𝗘𝗟𝗬!";

			const payout = Math.floor(bet * mult);
			let footer = `👉 টাকা তুলতে **"cashout"** লিখে রিপ্লাই দিন (**${payout}$**)!`;
			if (status === "CRASHED") footer = `❌ প্লেন ক্র্যাশ করেছে! আপনি **${bet}$** হেরেছেন।`;
			if (status === "WIN") footer = `✅ জিতেছেন **+${payout}$** (লাভ: **+${payout - bet}$**)`;

			return (
				`${header}\n` +
				`━━━━━━━━━━━━━━━━━━━━━━\n` +
				`📈 Multiplier : ${mult.toFixed(2)}x\n` +
				`💵 Your Bet   : ${bet}$\n` +
				`☁️ ${trail}${icon}\n` +
				`━━━━━━━━━━━━━━━━━━━━━━\n` +
				`${footer}`
			);
		};

		const sentMsg = await message.reply(buildDisplay(1.00, "FLYING"));
		gameState.messageID = sentMsg.messageID;

		global.GoatBot.onReply.set(sentMsg.messageID, {
			commandName: this.config.name,
			messageID: sentMsg.messageID,
			author: senderID,
			gameState
		});

		// প্রতি ২ সেকেন্ড পরপর আপডেট হবে (মেসেঞ্জার রেট-লিমিট এড়াতে)
		gameState.timer = setInterval(async () => {
			if (gameState.cashedOut || gameState.crashed) {
				clearInterval(gameState.timer);
				return;
			}

			const step = gameState.multiplier < 2 ? 0.25 : gameState.multiplier < 5 ? 0.55 : 1.15;
			gameState.multiplier = parseFloat((gameState.multiplier + step).toFixed(2));

			if (gameState.multiplier >= gameState.crashPoint) {
				gameState.crashed = true;
				clearInterval(gameState.timer);
				delete global.GoatBot.crashGames[senderID];
				global.GoatBot.onReply.delete(gameState.messageID);

				const crashText = buildDisplay(gameState.crashPoint, "CRASHED");
				if (typeof api.editMessage === "function") {
					api.editMessage(crashText, gameState.messageID).catch(() => message.reply(crashText));
				} else {
					message.reply(crashText);
				}
			} else {
				const flyText = buildDisplay(gameState.multiplier, "FLYING");
				if (typeof api.editMessage === "function") {
					api.editMessage(flyText, gameState.messageID).catch(() => {});
				}
			}
		}, 2000);
	},

	onReply: async function ({ message, event, Reply, usersData, api }) {
		const { senderID, body } = event;
		const { author, gameState, messageID } = Reply;

		if (senderID !== author) return;
		if (!gameState || gameState.crashed || gameState.cashedOut) return;

		const input = (body || "").trim().toLowerCase();
		if (!["cashout", "cash", "stop", "out"].includes(input)) return;

		gameState.cashedOut = true;
		clearInterval(gameState.timer);
		delete global.GoatBot.crashGames[senderID];
		global.GoatBot.onReply.delete(messageID);

		const winnings = Math.floor(gameState.bet * gameState.multiplier);
		const userData = await usersData.get(senderID);
		await usersData.set(senderID, {
			money: (userData.money || 0) + winnings,
			data: userData.data
		});

		const winText =
			`🎉 𝗖𝗔𝗦𝗛𝗘𝗗 𝗢𝗨𝗧 𝗦𝗔𝗙𝗘𝗟𝗬!\n` +
			`━━━━━━━━━━━━━━━━━━━━━━\n` +
			`📈 Multiplier : ${gameState.multiplier.toFixed(2)}x\n` +
			`💵 Your Bet   : ${gameState.bet}$\n` +
			`💰 Total Won  : +${winnings}$ (লাভ: +${winnings - gameState.bet}$)\n` +
			`━━━━━━━━━━━━━━━━━━━━━━\n` +
			`✅ টাকা আপনার ব্যালেন্সে যোগ করা হয়েছে!`;

		if (typeof api.editMessage === "function") {
			api.editMessage(winText, messageID).catch(() => {});
		}
		return message.reply(winText);
	}
};
