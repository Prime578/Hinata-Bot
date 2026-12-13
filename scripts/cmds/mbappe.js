
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const UA = "GoatBotMbappe/24.0 (chat bot; contact: bot-owner)";
const PHOTO_COUNT = 30;

const CAPTIONS = [
	"🇫🇷 THE SPEED MACHINE! Kylian Mbappé!",
	"⚡ Speed, power and precision!",
	"👑 The king of the next generation!",
	"🏆 World Cup 2018 champion!",
	"🔥 Real Madrid's superstar!",
	"⚽ One of football's deadliest forwards!",
	"🚀 Nobody can stop Mbappé!",
	"💎 A generational talent!",
	"🇫🇷 France's legendary number 10!",
	"🐐 KYLIAN MBAPPÉ! THE FUTURE IS NOW!"
];

const SEARCHES = [
	"filetype:bitmap Kylian Mbappe",
	"filetype:bitmap Kylian Mbappe Real Madrid",
	"filetype:bitmap Kylian Mbappe PSG",
	"filetype:bitmap Kylian Mbappe France",
	"filetype:bitmap Kylian Mbappe Monaco",
	"filetype:bitmap Kylian Mbappe World Cup",
	"filetype:bitmap Kylian Mbappe celebration",
	"filetype:bitmap Kylian Mbappe portrait"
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
			console.error("[MBAPPE SEARCH]", err.message);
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
		name: "mbappe",
		aliases: ["kylian", "kylianmbappe", "km"],
		version: "24.0",
		author: "Ry Samir",
		countDown: 5,
		role: 0,
		shortDescription: "Kylian Mbappe photo collection",
		longDescription: "Get up to 30 random Kylian Mbappe pictures.",
		category: "fun",
		guide: "{pn}"
	},

	onStart: async function ({ message }) {
		return sendMbappe(message);
	}
};

async function sendMbappe(message) {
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
				`mbappe_${Date.now()}_${i}.jpg`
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
				console.error("[MBAPPE DOWNLOAD]", err.message);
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
					"🇫🇷 𝗞𝗬𝗟𝗜𝗔𝗡 𝗠𝗕𝗔𝗣𝗣𝗘́\n" +
					"━━━━━━━━━━━━━━━━━━\n" +
					`📸 Collection: ${Math.floor(i / BATCH_SIZE) + 1}\n` +
					`🖼️ Photos: ${batch.length}\n` +
					"⚡ SPEED • POWER • PRECISION!\n" +
					"━━━━━━━━━━━━━━━━━━\n" +
					"⚡ Developer: Ry Samir",

				attachment: batch.map(file =>
					fs.createReadStream(file)
				)
			});
		}

	} catch (err) {
		console.error("[MBAPPE ERROR]", err);

		await message.reply(
			"❌ Couldn't load Mbappe pictures. Please try again!"
		);
	} finally {
		await Promise.all(
			files.map(file =>
				fs.remove(file).catch(() => {})
			)
		);
	}
}
