"use strict";

const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
    config: {
        name: "instagram",
        aliases: ["ig", "igdl", "insta"],
        version: "1.0",
        author: "Ry Samir",
        countDown: 5,
        role: 2,
        description: {
            bn: "ইনস্টাগ্রাম রিলস, ভিডিও এবং ছবি ডাউনলোড করুন",
            en: "Download Instagram Reels, videos, and photos"
        },
        category: "media",
        guide: {
            bn: "{pn} [Instagram লিংক] অথবা লিংকে রিপ্লাই দিন",
            en: "{pn} [Instagram link] or reply to a link"
        }
    },

    langs: {
        bn: {
            missingUrl: "⚠️ | দয়া করে একটি ইনস্টাগ্রাম লিংক দিন অথবা লিংকে রিপ্লাই দিন!",
            invalidUrl: "❌ | এটি সঠিক ইনস্টাগ্রাম লিংক নয়!",
            downloading: "⏳ | ইনস্টাগ্রাম থেকে মিডিয়া ডাউনলোড হচ্ছে, অপেক্ষা করুন...",
            success: "✅ | ইনস্টাগ্রাম ডাউনলোড সম্পন্ন হয়েছে!\n👤 Author: Ry Samir",
            error: "❌ | দুঃখিত! ভিডিও বা ছবিটি ডাউনলোড করা সম্ভব হয়নি (একাউন্ট প্রাইভেট হতে পারে)।"
        },
        en: {
            missingUrl: "⚠️ | Please provide an Instagram link or reply to one!",
            invalidUrl: "❌ | Please provide a valid Instagram URL!",
            downloading: "⏳ | Downloading media from Instagram, please wait...",
            success: "✅ | Instagram download complete!\n👤 Author: Ry Samir",
            error: "❌ | Failed to download media. The post may be private or unavailable."
        }
    },

    onStart: async function ({ message, args, event, getLang }) {
        let url = args[0];

        if (!url && event.messageReply?.body) {
            const match = event.messageReply.body.match(/https?:\/\/(www\.)?instagram\.com\/[^\s]+/i);
            if (match) url = match[0];
        }

        if (!url) {
            return message.reply(getLang("missingUrl"));
        }

        if (!/^https?:\/\/(www\.)?instagram\.com\/(p|reel|reels|tv|stories)\//i.test(url)) {
            return message.reply(getLang("invalidUrl"));
        }

        const waitMsg = await message.reply(getLang("downloading"));
        const cacheDir = path.join(__dirname, "cache");
        await fs.ensureDir(cacheDir);

        try {
            let mediaUrls = [];

            // Primary API
            try {
                const res = await axios.get(`https://ryzendesu.vip{encodeURIComponent(url)}`, {
                    timeout: 20000
                });
                if (res.data?.data && Array.isArray(res.data.data)) {
                    mediaUrls = res.data.data.map(item => item.url).filter(Boolean);
                }
            } catch (e) {
                // Fallback API if primary fails
                const res2 = await axios.get(`https://siputzx.my.id{encodeURIComponent(url)}`, {
                    timeout: 20000
                });
                if (res2.data?.data && Array.isArray(res2.data.data)) {
                    mediaUrls = res2.data.data.map(item => item.url).filter(Boolean);
                }
            }

            if (!mediaUrls.length) {
                throw new Error("No media found");
            }

            // Deduplicate URLs and limit to 5 attachments max for Messenger
            const uniqueUrls = [...new Set(mediaUrls)].slice(0, 5);
            const attachments = [];
            const tempFiles = [];

            for (let i = 0; i < uniqueUrls.length; i++) {
                const mediaUrl = uniqueUrls[i];
                const isVideo = mediaUrl.includes(".mp4") || url.includes("/reel");
                const ext = isVideo ? "mp4" : "jpg";
                const filePath = path.join(cacheDir, `ig_${Date.now()}_${i}.${ext}`);

                const mediaRes = await axios.get(mediaUrl, {
                    responseType: "arraybuffer",
                    timeout: 30000
                });

                await fs.writeFile(filePath, Buffer.from(mediaRes.data));
                tempFiles.push(filePath);
                attachments.push(fs.createReadStream(filePath));
            }

            await message.reply({
                body: getLang("success"),
                attachment: attachments
            });

            if (waitMsg?.messageID) {
                message.unsend(waitMsg.messageID).catch(() => {});
            }

            // Clean up cached files
            for (const file of tempFiles) {
                await fs.remove(file).catch(() => {});
            }

        } catch (err) {
            if (waitMsg?.messageID) {
                message.unsend(waitMsg.messageID).catch(() => {});
            }
            return message.reply(getLang("error"));
        }
    }
};
