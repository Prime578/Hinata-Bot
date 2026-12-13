
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const UA = "GoatBotNeymar/24.0 (chat bot; contact: bot-owner)";
const PHOTO_COUNT = 30;

const CAPTIONS = [
	"🇧🇷 THE MAGICIAN! Neymar Jr!",
	"🔥 Joga Bonito! Brazilian football magic!",
	"👑 Skill, speed and creativity!",
	"⚽ One of football's greatest entertainers!",
	"💛💚 Brazil's number 10!",
	"✨ The king of skills!",
	"🔵🔴 Barcelona's legendary MSN star!",
	"🐐 Neymar Jr. Pure football talent!",
	"🚀 Nobody does skills like Neymar!",
	"❤️ Football will never forget Neymar Jr."
];

const SEARCHES = [
	"filetype:bitmap Neymar Jr",
	"filetype:bitmap Neymar Barcelona",
	"filetype:bitmap Neymar PSG",
	"filetype:bitmap Neymar Brazil national team",
	"filetype:bitmap Neymar Santos FC",
	"filetype:bitmap Neymar Al Hilal",
	"filetype:bitmap Neymar football skills",
	"filetype:bitmap Neymar celebration"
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
			console.error("[NEYMAR SEARCH]", err.message);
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
		name: "neymar",
		aliases: ["njr", "neymarjr"],
		version: "24.0",
		author: "Ry Samir",
		countDown: 5,
		role: 0,
		shortDescription: "Neymar Jr photo collection",
		longDescription: "Get up to 30 random Neymar Jr pictures.",
		category: "fun",
		guide: "{pn}"
	},

	onStart: async function ({ message }) {
		return sendNeymar(message);
	}
};

async function sendNeymar(message) {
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
				`neymar_${Date.now()}_${i}.jpg`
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
				console.error("[NEYMAR DOWNLOAD]", err.message);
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
					"🇧🇷 𝗡𝗘𝗬𝗠𝗔𝗥 𝗝𝗥 • 𝗡𝗝𝗥\n" +
					"━━━━━━━━━━━━━━━━━━\n" +
					`📸 Collection: ${Math.floor(i / BATCH_SIZE) + 1}\n` +
					`🖼️ Photos: ${batch.length}\n` +
					"⚽ JOGA BONITO!\n" +
					"━━━━━━━━━━━━━━━━━━\n" +
					"⚡ Developer: Ry Samir",

				attachment: batch.map(file =>
					fs.createReadStream(file)
				)
			});
		}

	} catch (err) {
		console.error("[NEYMAR ERROR]", err);

		await message.reply(
			"❌ Couldn't load Neymar pictures. Please try again!"
		);
	} finally {
		await Promise.all(
			files.map(file =>
				fs.remove(file).catch(() => {})
			)
		);
	}
}
