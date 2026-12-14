module.exports = {
  config: {
    name: "iphack",
    aliases: ["hackip", "traceip", "breach"],
    version: "2.0",
    author: "Ry Samir",
    countDown: 10,
    role: 0,
    shortDescription: {
      en: "Advanced cinematic prank IP & system breach simulation"
    },
    longDescription: {
      en: "Multi-stage hacker terminal prank that simulates bypassing firewalls, injecting payloads, and dumping fake device telemetry"
    },
    category: "fun",
    guide: {
      en: "{pn} [@mention / reply / UID]"
    }
  },

  onStart: async function ({ api, event, args, usersData, message }) {
    const { threadID, mentions, messageReply } = event;

    let targetID;
    if (Object.keys(mentions).length > 0) {
      targetID = Object.keys(mentions)[0];
    } else if (messageReply) {
      targetID = messageReply.senderID;
    } else if (args[0] && !isNaN(args[0])) {
      targetID = args[0];
    } else {
      return message.reply("⚠️ [ACCESS DENIED] Mention a target, reply to their message, or enter a UID to initiate breach.");
    }

    if (targetID == api.getCurrentUserID()) {
      return message.reply("🛡️ [COUNTER-ATTACK DETECTED] Firewall level MAX. Reversing trace back to sender... Just kidding, you can't hack me.");
    }

    try {
      const targetName = await usersData.getName(targetID);

      // Realistic-looking simulated telemetry
      const fakeIP = `${Math.floor(Math.random() * 180 + 40)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 254 + 1)}`;
      const fakeIpv6 = `2400:c600:${Math.floor(1000 + Math.random() * 8999)}:${Math.floor(1000 + Math.random() * 8999)}::1`;
      const fakeMac = Array.from({ length: 6 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase()).join(':');
      const isps = ["Grameenphone Ltd.", "Robi Axiata Limited", "Banglalink Digital", "Link3 Technologies", "Amber IT Ltd.", "Dot Internet"];
      const cities = ["Dhaka", "Chattogram", "Sylhet", "Tangail", "Rajshahi", "Khulna", "Gazipur", "Cumilla"];
      const devices = ["Android 14 (Rooted)", "iPhone 15 Pro Max (iOS 18.1)", "Windows 11 Pro (Admin)", "Samsung S24 Ultra", "Redmi Note 13 Pro+"];
      const openPorts = ["22 (SSH)", "80 (HTTP)", "443 (HTTPS)", "8080 (PROXY)", "3389 (RDP)"];
      const fakeTokens = `EAABsbCS1iHgBO${Math.random().toString(36).substring(2, 12).toUpperCase()}ZDZD`;

      const randomISP = isps[Math.floor(Math.random() * isps.length)];
      const randomCity = cities[Math.floor(Math.random() * cities.length)];
      const randomDevice = devices[Math.floor(Math.random() * devices.length)];
      const randomPort = openPorts[Math.floor(Math.random() * openPorts.length)];
      const lat = (23.7 + Math.random() * 1.2).toFixed(5);
      const lon = (89.8 + Math.random() * 1.5).toFixed(5);
      const battery = Math.floor(Math.random() * 85 + 12);

      const waitMsg = await message.reply(
`☣️ **INITIALIZING DARK-NET EXPLOIT**
🎯 Target: **${targetName}**
[░░░░░░░░░░] 0% — *Establishing encrypted tunnel...*`
      );

      const stages = [
`📡 **STAGE 1: SATELLITE & DNS TRIANGULATION**
🎯 Target: **${targetName}**
[██░░░░░░░░] 20% — *Node locked: ${fakeIP}*`,

`🔓 **STAGE 2: FIREWALL & SSL BYPASS**
🎯 Target: **${targetName}**
[█████░░░░░] 50% — *Exploiting open port ${randomPort}...*`,

`💉 **STAGE 3: TROJAN PAYLOAD INJECTION**
🎯 Target: **${targetName}**
[███████░░░] 75% — *Root shell access granted!*`,

`📥 **STAGE 4: DUMPING SYSTEM TELEMETRY**
🎯 Target: **${targetName}**
[█████████░] 95% — *Extracting gallery & session keys...*`
      ];

      for (const stage of stages) {
        await new Promise(resolve => setTimeout(resolve, 1600));
        await api.editMessage(stage, waitMsg.messageID, threadID);
      }

      await new Promise(resolve => setTimeout(resolve, 1600));

      const finalReport = 
`☠️ **CRITICAL SYSTEM BREACH COMPLETE (100%)** ☠️
━━━━━━━━━━━━━━━━━━━━━━
👤 **TARGET:** ${targetName}
🆔 **UID:** ${targetID}
🌐 **IPv4:** \`${fakeIP}\`
🔗 **IPv6:** \`${fakeIpv6}\`
🔌 **MAC:** \`${fakeMac}\`
🚪 **EXPLOITED PORT:** ${randomPort}
📶 **ISP:** ${randomISP}
📍 **GPS LOCK:** ${randomCity}, Bangladesh
🗺️ **COORDS:** ${lat}° N, ${lon}° E
📱 **DEVICE:** ${randomDevice} (🔋 ${battery}%)
🔑 **SESSION KEY:** \`${fakeTokens}\`
📂 **FILES EXTRACTED:** 1,420 Photos | 84 Chats | 12 Saved Passwords
━━━━━━━━━━━━━━━━━━━━━━
⚠️ *[SIMULATION ONLY — 100% FAKE PRANK DATA]*`;

      return api.editMessage(finalReport, waitMsg.messageID, threadID);

    } catch (err) {
      console.error(err);
      return message.reply("❌ [ABORTED] Target defense matrix blocked the exploit.");
    }
  }
};
