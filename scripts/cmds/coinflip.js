module.exports = {
	config: {
		name: "coinflip",
		aliases: ["cf", "flip", "coin"],
		version: "1.0",
		author: "Ry Samir",
		countDown: 5,
		role: 0,
		description: {
			en: "Flip a coin and bet your virtual money",
			bn: "কয়েন ফ্লিপ করে ভার্চুয়াল টাকা বাজি ধরুন"
		},
		category: "game",
		guide: {
			en: "{pn} <heads/tails> <bet amount>\nExample: {pn} heads 500",
			bn: "{pn} <heads/tails> <টাকার পরিমাণ>\nউদাহরণ: {pn} heads 500"
		}
	},

	onStart: async function ({ message, args, event, usersData }) {
		const { senderID } = event;

		const choiceInput = (args[0] || "").toLowerCase();
		const bet = parseInt(args[1], 10);

		// Parse Heads or Tails (supports short forms h/t)
		let userChoice = null;
		if (["heads", "head", "h"].includes(choiceInput)) {
			userChoice = "heads";
		} else if (["tails", "tail", "t"].includes(choiceInput)) {
			userChoice = "tails";
		}

		if (!userChoice || isNaN(bet) || bet < 50) {
			return message.reply(
				"⚠️ 𝗜𝗡𝗩𝗔𝗟𝗜𝗗 𝗨𝗦𝗔𝗚𝗘!\n" +
				"━━━━━━━━━━━━━━━━━━━━━━\n" +
				"👉 Usage: coinflip <heads/tails> <bet>\n" +
				"💵 Minimum Bet: 50$\n" +
				"📌 Example: coinflip heads 500"
			);
		}

		// Fetch user balance from GoatBot database
		const userData = await usersData.get(senderID);
		const currentMoney = userData.money || 0;

		if (currentMoney < bet) {
			return message.reply(`💸 You don't have enough money!\n💰 Your Balance: ${currentMoney}$`);
		}

		// Flip the coin (50/50 chance)
		const result = Math.random() < 0.5 ? "heads" : "tails";
		const won = userChoice === result;

		const newMoney = won ? currentMoney + bet : currentMoney - bet;

		// Update balance
		await usersData.set(senderID, {
			money: newMoney,
			data: userData.data
		});

		const resultLabel = result === "heads" ? "🪙 𝗛𝗘𝗔𝗗𝗦" : "🦅 𝗧𝗔𝗜𝗟𝗦";
		const choiceLabel = userChoice === "heads" ? "𝗛𝗘𝗔𝗗𝗦" : "𝗧𝗔𝗜𝗟𝗦";

		if (won) {
			return message.reply(
				`🎉 𝗬𝗢𝗨 𝗪𝗢𝗡! 🎉\n` +
				`━━━━━━━━━━━━━━━━━━━━━━\n` +
				`🎯 Your Pick : ${choiceLabel}\n` +
				`🎲 Coin Landed: ${resultLabel}\n` +
				`💵 Profit     : +${bet}$\n` +
				`💰 Balance   : ${newMoney}$`
			);
		} else {
			return message.reply(
				`💀 𝗬𝗢𝗨 𝗟𝗢𝗦𝗧! 💀\n` +
				`━━━━━━━━━━━━━━━━━━━━━━\n` +
				`🎯 Your Pick : ${choiceLabel}\n` +
				`🎲 Coin Landed: ${resultLabel}\n` +
				`💸 Lost       : -${bet}$\n` +
				`💰 Balance   : ${newMoney}$`
			);
		}
	}
};
