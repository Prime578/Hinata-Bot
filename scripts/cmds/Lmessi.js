
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const UA = "GoatBotMessi/24.0 (chat bot; contact: bot-owner)";
const PHOTO_COUNT = 30;

const CAPTIONS = [
	"🐐 THE MAGICIAN! Lionel Messi!",
	"👑 8 Ballon d'Or awards. LEGEND!",
	"🏆 World Cup 2022 champion!",
	"🇦🇷 Argentina's legendary captain!",
	"🔵🔴 Barcelona's greatest number 10!",
	"✨ Football magic. Pure Messi!",
	"⚽ One touch. One pass. One masterpiece.",
	"🔥 The little magician never stops!",
	"🐐 Greatest of all time. LEO MESSI!",
	"❤️ Football will never forget Messi."
];

const SEARCHES = [
	"filetype:bitmap Lionel Messi",
	"filetype:bitmap Lionel Messi Barcelona",
	"filetype:bitmap Lionel Messi Argentina",
	"filetype:bitmap Lionel Messi World Cup 2022",
	"filetype:bitmap Lionel Messi PSG",
	"filetype:bitmap Lionel Messi Inter Miami",
	"filetype:bitmap Lionel Messi celebration",
	"filetype:bitmap Lionel Messi portrait"
];

const rand = arr => arr[Math.floor(Math.random() * arr.length)];

async function getPhotoUrls(count = PHOTO_COUNT) {
	const base = "https://commons.wikimedia.org/w/api.php";
	const allPhotos = new Set();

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
			console.error("[MESSI SEARCH]", err.message);
		}
	}

	const photos = [...allPhotos];

	for (let i = photos.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[photos[i], photos[j]] = [photos[j], photos[i]];
	}

	return photos.slice(0, count);
}

module.exports = {
	config: {
		name: "lmsessi",
		aliases: ["messi", "leo", "lionelmessi"],
		version: "24.0",
		author: "Ry Samir",
		countDown: 5,
		role: 0,
		shortDescription: "Lionel Messi photo collection",
		longDescription: "Get up to 30 random Lionel Messi pictures.",
		category: "fun",
		guide: "{pn}"
	},

	onStart: async function ({ message }) {
		return sendMessi(message);
	}
};

async function sendMessi(message) {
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
				`messi_${Date.now()}_${i}.jpg`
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
				console.error("[MESSI DOWNLOAD]", err.message);
			}
		}

		if (!files.length)
			throw new Error("All downloads failed");

		const BATCH_SIZE = 10;

		for (let i = 0; i < files.length; i += BATCH_SIZE) {
			const batch = files.slice(i, i + BATCH_SIZE);

			await message.reply({
				body:
					`${rand(CAPTIONS)}\n\n` +
					"━━━━━━━━━━━━━━━━━━\n" +
					"🐐 𝗟𝗘𝗢 𝗠𝗘𝗦𝗦𝗜 • 𝗟𝗜𝗢𝗡𝗘𝗟 𝗠𝗘𝗦𝗦𝗜\n" +
					"━━━━━━━━━━━━━━━━━━\n" +
					`📸 Collection: ${Math.floor(i / BATCH_SIZE) + 1}\n` +
					`🖼️ Photos: ${batch.length}\n` +
					"👑 THE GOAT • MESSI MAGIC!\n" +
					"━━━━━━━━━━━━━━━━━━\n" +
					"⚡ Developer: Ry Samir",

				attachment: batch.map(file =>
					fs.createReadStream(file)
				)
			});
		}

	} catch (err) {
		console.error("[MESSI ERROR]", err);

		await message.reply(
			"❌ Couldn't load Messi pictures. Please try again!"
		);
	} finally {
		await Promise.all(
			files.map(file =>
				fs.remove(file).catch(() => {})
			)
		);
	}
}
