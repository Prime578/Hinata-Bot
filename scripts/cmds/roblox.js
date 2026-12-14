const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "roblox",
    aliases: ["rbx", "rblx"],
    version: "1.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Search Roblox user profile & avatar",
      bn: "Roblox ইউজার প্রোফাইল ও অ্যাভাটার দেখুন"
    },
    longDescription: {
      en: "Fetch Roblox profile details, avatar image, friends, and followers by username",
      bn: "ইউজারনেম দিয়ে Roblox প্রোফাইলের তথ্য ও অ্যাভাটার ছবি দেখুন"
    },
    category: "info",
    guide: {
      en: "{pn} <username>",
      bn: "{pn} <username>"
    }
  },

  langs: {
    en: {
      missing: "⚠️ | Please provide a Roblox username!\nExample: %1roblox Builderman",
      notFound: "❌ | No Roblox user found with username \"%1\".",
      error: "❌ | Failed to fetch Roblox data. Try again later."
    },
    bn: {
      missing: "⚠️ | একটি Roblox ইউজারনেম দিন!\nউদাহরণ: %1roblox Builderman",
      notFound: "❌ | \"%1\" নামে কোনো Roblox ইউজার পাওয়া যায়নি।",
      error: "❌ | Roblox তথ্য আনতে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।"
    }
  },

  onStart: async function ({ message, args, prefix, getLang }) {
    const username = args.join(" ").trim();
    if (!username) {
      return message.reply(getLang("missing", prefix));
    }

    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);
    const imgPath = path.join(cacheDir, `roblox_${Date.now()}.png`);

    try {
      // 1. Resolve username to User ID
      const lookupRes = await axios.post(
        "https://roblox.com",
        { usernames: [username], excludeBannedUsers: false },
        { timeout: 15000 }
      );

      const userBasic = lookupRes.data?.data?.[0];
      if (!userBasic || !userBasic.id) {
        return message.reply(getLang("notFound", username));
      }

      const userId = userBasic.id;

      // 2. Fetch profile, friends, followers, following, and avatar in parallel
      const [profileRes, friendsRes, followersRes, followingRes, avatarRes] =
        await Promise.all([
          axios.get(`https://roblox.com{userId}`, { timeout: 15000 }),
          axios.get(`https://roblox.com{userId}/friends/count`, { timeout: 15000 }).catch(() => ({ data: { count: 0 } })),
          axios.get(`https://roblox.com{userId}/followers/count`, { timeout: 15000 }).catch(() => ({ data: { count: 0 } })),
          axios.get(`https://roblox.com{userId}/followings/count`, { timeout: 15000 }).catch(() => ({ data: { count: 0 } })),
          axios.get(
            `https://roblox.com{userId}&size=420x420&format=Png&isCircular=false`,
            { timeout: 15000 }
          ).catch(() => null)
        ]);

      const profile = profileRes.data;
      const friends = friendsRes.data?.count ?? 0;
      const followers = followersRes.data?.count ?? 0;
      const following = followingRes.data?.count ?? 0;
      const createdDate = profile.created
        ? new Date(profile.created).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
          })
        : "Unknown";

      const bio = (profile.description || "").trim()
        ? profile.description.trim().slice(0, 180)
        : "No bio set";

      const card =
        `🎮 𝗥𝗢𝗕𝗟𝗢𝗫 𝗣𝗥𝗢𝗙𝗜𝗟𝗘\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `👤 𝗗𝗶𝘀𝗽𝗹𝗮𝘆 𝗡𝗮𝗺𝗲: ${profile.displayName || userBasic.displayName}\n` +
        `🏷️ 𝗨𝘀𝗲𝗿𝗻𝗮𝗺𝗲: @${profile.name}\n` +
        `🆔 𝗨𝘀𝗲𝗿 𝗜𝗗: ${userId}\n` +
        `📅 𝗝𝗼𝗶𝗻𝗲𝗱: ${createdDate}\n` +
        `🚫 𝗕𝗮𝗻𝗻𝗲𝗱: ${profile.isBanned ? "Yes" : "No"}\n` +
        `🤝 𝗙𝗿𝗶𝗲𝗻𝗱𝘀: ${friends.toLocaleString()}\n` +
        `👥 𝗙𝗼𝗹𝗹𝗼𝘄𝗲𝗿𝘀: ${followers.toLocaleString()}\n` +
        `👣 𝗙𝗼𝗹𝗹𝗼𝘄𝗶𝗻𝗴: ${following.toLocaleString()}\n` +
        `📝 𝗕𝗶𝗼: ${bio}\n` +
        `🔗 https://roblox.com{userId}/profile`;

      // 3. Download avatar image if available
      const avatarUrl = avatarRes?.data?.data?.[0]?.imageUrl;
      if (avatarUrl) {
        const imgRes = await axios.get(avatarUrl, {
          responseType: "arraybuffer",
          timeout: 15000
        });
        await fs.writeFile(imgPath, imgRes.data);

        await message.reply({
          body: card,
          attachment: fs.createReadStream(imgPath)
        });
      } else {
        await message.reply(card);
      }
    } catch (err) {
      console.error("[roblox.js]", err.message);
      return message.reply(getLang("error"));
    } finally {
      fs.remove(imgPath).catch(() => {});
    }
  }
};
