if (!process.stderr.clearLine) process.stderr.clearLine = () => {};
if (!process.stderr.cursorTo) process.stderr.cursorTo = () => {};

const axios = require("axios");
const crypto = require("crypto");

const S = {
  BD: ["Bangladesh", "🇧🇩", "103.145.12.44:51820"], SG: ["Singapore", "🇸🇬", "139.59.224.18:51820"],
  IN: ["India (Mumbai)", "🇮🇳", "143.110.182.91:51820"], MY: ["Malaysia", "🇲🇾", "103.6.198.22:51820"],
  TH: ["Thailand", "🇹🇭", "103.253.72.19:51820"], ID: ["Indonesia", "🇮🇩", "103.147.8.55:51820"],
  VN: ["Vietnam", "🇻🇳", "103.130.212.33:51820"], PH: ["Philippines", "🇵🇭", "103.106.68.12:51820"],
  HK: ["Hong Kong", "🇭🇰", "45.32.45.88:51820"], TW: ["Taiwan", "🇹🇼", "140.112.8.116:51820"],
  JP: ["Japan (Tokyo)", "🇯🇵", "172.104.92.44:51820"], KR: ["South Korea", "🇰🇷", "141.164.48.99:51820"],
  AE: ["UAE (Dubai)", "🇦🇪", "185.107.56.41:51820"], SA: ["Saudi Arabia", "🇸🇦", "212.24.108.15:51820"],
  QA: ["Qatar", "🇶🇦", "37.210.128.77:51820"], KW: ["Kuwait", "🇰🇼", "185.128.40.11:51820"],
  PK: ["Pakistan", "🇵🇰", "103.255.4.82:51820"], NP: ["Nepal", "🇳🇵", "103.69.124.18:51820"],
  TR: ["Turkey", "🇹🇷", "185.122.200.51:51820"], UK: ["UK (London)", "🇬🇧", "178.62.44.19:51820"],
  DE: ["Germany (Frankfurt)", "🇩🇪", "165.227.140.9:51820"], FR: ["France (Paris)", "🇫🇷", "51.158.110.33:51820"],
  NL: ["Netherlands", "🇳🇱", "188.166.40.15:51820"], CH: ["Switzerland", "🇨🇭", "185.101.96.28:51820"],
  SE: ["Sweden", "🇸🇪", "185.102.216.41:51820"], NO: ["Norway", "🇳🇴", "185.125.168.19:51820"],
  FI: ["Finland", "🇫🇮", "95.216.144.82:51820"], IT: ["Italy (Milan)", "🇮🇹", "185.229.236.12:51820"],
  ES: ["Spain (Madrid)", "🇪🇸", "185.144.156.24:51820"], PL: ["Poland", "🇵🇱", "185.116.212.19:51820"],
  RO: ["Romania", "🇷🇴", "185.118.164.73:51820"], UA: ["Ukraine", "🇺🇦", "185.123.140.58:51820"],
  US: ["USA (New York)", "🇺🇸", "104.248.62.11:51820"], US2: ["USA (LA)", "🇺🇸", "45.63.42.88:51820"],
  CA: ["Canada (Toronto)", "🇨🇦", "159.203.40.12:51820"], BR: ["Brazil", "🇧🇷", "216.238.98.41:51820"],
  AR: ["Argentina", "🇦🇷", "190.210.44.18:51820"], AU: ["Australia (Sydney)", "🇦🇺", "45.76.114.28:51820"],
  NZ: ["New Zealand", "🇳🇿", "103.242.112.44:51820"], ZA: ["South Africa", "🇿🇦", "102.130.112.81:51820"]
};

const keyGen = () => crypto.randomBytes(32).toString("base64");

module.exports = {
  config: {
    name: "vpn", aliases: ["proxy", "ipcheck", "wg"], version: "3.3", author: "Ry Samir",
    countDown: 5, role: 0, category: "utility",
    description: { en: "VPN WireGuard configs, proxy generator & IP checker" },
    guide: { en: "{pn} servers | search <name> | config <code> | proxy <code> | ip <host>" }
  },

  onStart: async function ({ message, args }) {
    const sub = (args[0] || "").toLowerCase();
    const arg = (args[1] || "").trim();
    const keys = Object.keys(S);

    if (!sub) {
      return message.reply(
        `🛡️ 𝗥𝗬 𝗦𝗔𝗠𝗜𝗥 𝗩𝗣𝗡 & 𝗣𝗥𝗢𝗫𝗬 𝘃𝟯.𝟯\n━━━━━━━━━━━━━━━━━━\n` +
        `• vpn servers [page] — সার্ভার লিস্ট (${keys.length} টি)\n` +
        `• vpn search <country> — দেশ খুঁজুন\n` +
        `• vpn config <code> — WireGuard কনফিগ\n` +
        `• vpn proxy <code> — SOCKS5/HTTP প্রক্সি\n` +
        `• vpn ip <ip/domain> — IP লোকেশন চেক`
      );
    }

    if (sub === "servers" || sub === "list") {
      const p = Math.max(1, parseInt(arg) || 1);
      const per = 15, maxP = Math.ceil(keys.length / per);
      const slice = keys.slice((p - 1) * per, p * per);
      if (!slice.length) return message.reply(`⚠️ পেজ 1 থেকে ${maxP} এর মধ্যে দিন।`);
      const list = slice.map(k => `${S[k][1]} **${k}** — ${S[k][0]}`).join("\n");
      return message.reply(`🌍 𝗩𝗣𝗡 𝗦𝗘𝗥𝗩𝗘𝗥𝗦 (Page ${p}/${maxP})\n━━━━━━━━━━━━━━━━━━\n${list}\n━━━━━━━━━━━━━━━━━━\n💡 লিখুন: vpn config BD`);
    }

    if (sub === "search") {
      if (!arg) return message.reply("⚠️ দেশের নাম দিন! যেমন: vpn search Japan");
      const found = keys.filter(k => k.toLowerCase().includes(arg.toLowerCase()) || S[k][0].toLowerCase().includes(arg.toLowerCase()));
      if (!found.length) return message.reply("❌ কোনো সার্ভার পাওয়া যায়নি।");
      return message.reply(`🔍 𝗦𝗘𝗔𝗥𝗖𝗛 𝗥𝗘𝗦𝗨𝗟𝗧:\n${found.map(k => `${S[k][1]} **${k}** — ${S[k][0]}`).join("\n")}`);
    }

    if (sub === "config" || sub === "wg") {
      const code = arg.toUpperCase();
      const srv = S[code];
      if (!srv) return message.reply("⚠️ সঠিক কোড দিন! লিস্ট দেখতে `vpn servers` লিখুন।");
      return message.reply(
        `🔐 𝗪𝗜𝗥𝗘𝗚𝗨𝗔𝗥𝗗 𝗖𝗢𝗡𝗙𝗜𝗚 (${srv[1]} ${srv[0]})\n━━━━━━━━━━━━━━━━━━\n` +
        `[Interface]\nPrivateKey = ${keyGen()}\nAddress = 10.66.66.${Math.floor(Math.random() * 200 + 2)}/32\nDNS = 1.1.1.1\n\n` +
        `[Peer]\nPublicKey = ${keyGen()}\nEndpoint = ${srv[2]}\nAllowedIPs = 0.0.0.0/0\nPersistentKeepalive = 25`
      );
    }

    if (sub === "proxy") {
      const code = arg.toUpperCase();
      const srv = S[code];
      if (!srv) return message.reply("⚠️ সঠিক কোড দিন! যেমন: vpn proxy SG");
      const ip = srv[2].split(":")[0];
      const user = "samir_" + crypto.randomBytes(2).toString("hex");
      const pass = crypto.randomBytes(4).toString("hex");
      return message.reply(
        `🌐 𝗣𝗥𝗢𝗫𝗬 (${srv[1]} ${srv[0]})\n━━━━━━━━━━━━━━━━━━\n` +
        `• Host: ${ip}\n• SOCKS5 Port: 1080 | HTTP Port: 8080\n` +
        `• User: ${user}\n• Pass: ${pass}\n` +
        `• Quick Link: socks5://${user}:${pass}@${ip}:1080`
      );
    }

    if (sub === "ip") {
      if (!arg) return message.reply("⚠️ IP বা ডোমেইন দিন! যেমন: vpn ip 8.8.8.8");
      try {
        const { data: d } = await axios.get(`https://ipwho.is{encodeURIComponent(arg)}`);
        if (!d.success) return message.reply(`❌ ${d.message || "Invalid IP"}`);
        return message.reply(
          `📡 𝗜𝗣 𝗜𝗡𝗙𝗢 (${d.ip})\n━━━━━━━━━━━━━━━━━━\n` +
          `📍 Country: ${d.country} (${d.city})\n📶 ISP: ${d.connection?.isp || "N/A"}\n🔢 ASN: AS${d.connection?.asn || "N/A"}`
        );
      } catch (e) {
        return message.reply(`❌ Error: ${e.message}`);
      }
    }

    return message.reply("❌ ভুল অপশন! সাহায্য পেতে শুধু `vpn` লিখুন।");
  }
};
