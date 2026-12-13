
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const UA = "GoatBotCR7/24.0 (chat bot; contact: bot-owner)";
const PHOTO_COUNT = 30;

const CAPTIONS = [
	"🐐 The Greatest Of All Time!",
	"👑 SIUUUUUU! CR7 forever!",
	"🏆 Five Ballon d'Or awards. Legendary!",
	"🇵🇹 Portugal's legendary captain!",
	"🔥 Cristiano Ronaldo. Unlimited mentality.",
	"⚽ A football legend. An inspiration.",
	"🚀 Impossible is nothing for CR7!",
	"💪 Hard work creates legends.",
	"🐐 One name. One legend. CRISTIANO RONALDO!",
	"❤️ Football will never forget CR7."
];

const SEARCHES = [
	"filetype:bitmap Cristiano Ronaldo",
	"filetype:bitmap Cristiano Ronaldo Real Madrid",
	"filetype:bitmap Cristiano Ronaldo Portugal",
	"filetype:bitmap Cristiano Ronaldo Manchester United",
	"filetype:bitmap Cristiano Ronaldo Juventus",
	"filetype:bitmap Cristiano Ronaldo Al Nassr",
	"filetype:bitmap Cristiano Ronaldo training",
	"filetype:bitmap Cristiano Ronaldo celebration"
];

const rand = arr => arr[Math.floor(Math.random() * arr.length)];

async function getPhotoUrls(count = PHOTO_COUNT) {
	const base = "https://commons.wikimedia.org/w/api.php";
	const allPhotos = new Set();

	// Search Wikimedia one category at a time
	for (const query of SEARCHES) {
		try {
			const { data } = await axios.get(base, {
				params: {
					action: "query",
					generator: "search",
					gsrsearch: query,
					gsrnamespace: 6,
					gsrlimit: 100,
					prop: "imageinfo",
					iiprop: "url|mime|size",
					iiurlwidth: 1200,
					format: "json"
				},
				headers: { "User-Agent": UA },
				timeout: 20000
			});

			const pages = Object.values(
				data?.query?.pages || {}
			);

			for (const page of pages) {
				const img = page.imageinfo?.[0];

				if (
					img &&
					img.mime === "image/jpeg" &&
					img.width >= 600 &&
					img.height >= 360
				) {
					allPhotos.add(img.thumburl || img.url);
				}
			}

		} catch (err) {
			console.error("[CR7 SEARCH]", err.message);
		}
	}

	const photos = [...allPhotos];

	// Shuffle photos
	for (let i = photos.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[photos[i], photos[j]] = [photos[j], photos[i]];
	}

	return photos.slice(0, count);
}

module.exports = {
	config: {
		name: "cr7",
		aliases: ["ronaldo", "cristiano"],
		version: "24.0",
		author: "Ry Samir",
		countDown: 5,
		role: 0,
		shortDescription: "Cristiano Ronaldo photo collection",
		longDescription: "Get up to 30 random Cristiano Ronaldo pictures.",
		category: "fun",
		guide: "{pn}"
	},

	onStart: async function ({ message }) {
		return sendCR7(message);
	}
};

async function sendCR7(message) {
	const cacheDir = path.join(__dirname, "cache");
	const files = [];

	try {
		await fs.ensureDir(cacheDir);

		const urls = await getPhotoUrls(PHOTO_COUNT);

		if (!urls.length)
			throw new Error("No photos found");

		for (let i = 0; i < urls.length; i++) {
			const file = path.join(
				cacheDir,
				`cr7_${Date.now()}_${i}.jpg`
			);

			try {
				const response = await axios.get(urls[i], {
					responseType: "arraybuffer",
					headers: { "User-Agent": UA },
					timeout: 25000,
					maxContentLength: 10 * 1024 * 1024
				});

				await fs.writeFile(file, response.data);
				files.push(file);

			} catch (err) {
				console.error("[CR7 DOWNLOAD]", err.message);
			}
		}

		if (!files.length)
			throw new Error("All downloads failed");

		// Send in batches to avoid attachment limits
		const BATCH_SIZE = 10;

		for (let i = 0; i < files.length; i += BATCH_SIZE) {
			const batch = files.slice(i, i + BATCH_SIZE);

			await message.reply({
				body:
					`${rand(CAPTIONS)}\n\n` +
					"━━━━━━━━━━━━━━━━━━\n" +
					"🐐 𝗖𝗥𝟳 • 𝗖𝗥𝗜𝗦𝗧𝗜𝗔𝗡𝗢 𝗥𝗢𝗡𝗔𝗟𝗗𝗢\n" +
					"━━━━━━━━━━━━━━━━━━\n" +
					`📸 Collection: ${Math.floor(i / BATCH_SIZE) + 1}\n` +
					`🖼️ Photos: ${batch.length}\n` +
					"👑 THE GOAT • SIUUUU!\n" +
					"━━━━━━━━━━━━━━━━━━\n" +
					"⚡ Developer: Ry Samir",

				attachment: batch.map(file =>
					fs.createReadStream(file)
				)
			});
		}

	} catch (err) {
		console.error("[CR7 ERROR]", err);

		await message.reply(
			"❌ Couldn't load CR7 pictures. Please try again!"
		);
	} finally {
		await Promise.all(
			files.map(file =>
				fs.remove(file).catch(() => {})
			)
		);
	}
}
