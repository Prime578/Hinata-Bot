const axios = require("axios");
const dns = require("dns").promises;
const https = require("https");
const net = require("net");
const crypto = require("crypto");

module.exports = {
  config: {
    name: "cybersec",
    aliases: ["osint", "secscan", "recon", "pentest", "sec"],
    version: "29.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "v29.0 Full OSINT, Network Recon, Web Audit & Crypto Suite"
    },
    longDescription: {
      en: "11-in-1 ethical security and OSINT toolkit for GoatBot featuring GeoIP/ASN, DNS, WHOIS/RDAP, Subdomain discovery, TCP Port Scanner, HTTP Header & Redirect Auditor, SSL Inspector, Hashes, Password Entropy, and Encoders"
    },
    category: "utility",
    guide: {
      en:
        "{pn} ip <IP/domain> -> GeoIP, ASN, Reverse DNS & VPN check\n" +
        "{pn} dns <domain> -> Full DNS records (A, AAAA, MX, NS, TXT)\n" +
        "{pn} whois <domain> -> RDAP registrar, creation & expiry dates\n" +
        "{pn} sub <domain> -> Subdomain finder via CT logs\n" +
        "{pn} ports <host> -> Scan 12 common TCP service ports\n" +
        "{pn} headers <url> -> Web HTTP security headers grade\n" +
        "{pn} trace <url> -> Trace full HTTP/HTTPS redirect chain\n" +
        "{pn} ssl <domain> -> SSL/TLS certificate & cipher check\n" +
        "{pn} hash <algo> <text> -> MD5, SHA1, SHA256, SHA512\n" +
        "{pn} pass <password> -> Entropy & crack-resistance audit\n" +
        "{pn} encode <b64|hex|bin> <text> -> Encode text\n" +
        "{pn} decode <b64|hex|bin> <data> -> Decode text"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const { threadID } = event;
    const mode = args[0]?.toLowerCase();
    const target = args[1]?.trim();

    if (!mode || !target) {
      return message.reply(
`🛡️ **CYBERSEC & OSINT SUITE (v29.0)**
━━━━━━━━━━━━━━━━━━━━━━
🌐 **Network & Domain Recon:**
• \`{pn} ip <IP/domain>\` — GeoIP, ASN & Proxy/VPN check
• \`{pn} dns <domain>\` — Live DNS record enumeration
• \`{pn} whois <domain>\` — RDAP Domain age & registrar
• \`{pn} sub <domain>\` — Subdomain discovery (crt.sh)
• \`{pn} ports <host>\` — 12-Port TCP service scanner

🔒 **Web & TLS Auditing:**
• \`{pn} headers <url>\` — HTTP Security Headers grade
• \`{pn} trace <url>\` — HTTP redirect chain tracer
• \`{pn} ssl <domain>\` — SSL/TLS Certificate inspector

🔑 **Crypto & Encoding:**
• \`{pn} hash <md5|sha256|sha512> <text>\`
• \`{pn} pass <password>\` — Password entropy audit
• \`{pn} encode <b64|hex|bin> <text>\`
• \`{pn} decode <b64|hex|bin> <data>\`
━━━━━━━━━━━━━━━━━━━━━━`
      );
    }

    const cleanHost = target.replace(/^https?:\/\//i, "").split("/")[0].split(":")[0];

    try {
      // ==========================================
      // 1. GEOIP, ASN & VPN/PROXY RECON
      // ==========================================
      if (mode === "ip" || mode === "geo") {
        const res = await axios.get(`http://ip-api.com{encodeURIComponent(cleanHost)}?fields=status,message,country,regionName,city,zip,lat,lon,timezone,isp,org,as,reverse,proxy,hosting,query`);
        const d = res.data;

        if (d.status !== "success") {
          return message.reply(`❌ **Recon Failed:** ${d.message || "Invalid IP or host."}`);
        }

        return message.reply(
`🌐 **OSINT NETWORK & GEOIP RECON**
━━━━━━━━━━━━━━━━━━━━━━
🎯 **Target IP:** \`${d.query}\`
🔄 **Reverse DNS:** ${d.reverse || "None"}
📍 **Location:** ${d.city}, ${d.regionName}, ${d.country} (${d.zip || "N/A"})
🗺️ **Coords:** ${d.lat}, ${d.lon}
🕒 **Timezone:** ${d.timezone}
📶 **ISP:** ${d.isp}
🏢 **Org:** ${d.org}
🔢 **ASN:** ${d.as}
🕵️ **VPN / Proxy:** ${d.proxy ? "⚠️ Detected" : "✅ Clean"}
☁️ **Datacenter:** ${d.hosting ? "Yes" : "No"}
━━━━━━━━━━━━━━━━━━━━━━`
        );
      }

      // ==========================================
      // 2. FULL DNS ENUMERATION
      // ==========================================
      if (mode === "dns") {
        const [aRec, aaaaRec, mxRec, nsRec, txtRec] = await Promise.allSettled([
          dns.resolve4(cleanHost),
          dns.resolve6(cleanHost),
          dns.resolveMx(cleanHost),
          dns.resolveNs(cleanHost),
          dns.resolveTxt(cleanHost)
        ]);

        const aList = aRec.status === "fulfilled" ? aRec.value.join(", ") : "None";
        const aaaaList = aaaaRec.status === "fulfilled" ? aaaaRec.value.join(", ") : "None";
        const mxList = mxRec.status === "fulfilled" ? mxRec.value.map(m => `${m.exchange} (P:${m.priority})`).join("\n   • ") : "None";
        const nsList = nsRec.status === "fulfilled" ? nsRec.value.join(", ") : "None";
        const txtList = txtRec.status === "fulfilled" ? txtRec.value.slice(0, 3).map(t => t.join("")).join("\n   • ") : "None";

        return message.reply(
`📡 **DNS ENUMERATION REPORT**
━━━━━━━━━━━━━━━━━━━━━━
🌐 **Host:** \`${cleanHost}\`

🔹 **IPv4 (A):** ${aList}
🔹 **IPv6 (AAAA):** ${aaaaList}
🔹 **Name Servers (NS):** ${nsList}
🔹 **Mail Servers (MX):**
   • ${mxList}
🔹 **TXT Records (Top 3):**
   • ${txtList}
━━━━━━━━━━━━━━━━━━━━━━`
        );
      }

      // ==========================================
      // 3. RDAP / WHOIS DOMAIN INTELLIGENCE
      // ==========================================
      if (mode === "whois" || mode === "rdap") {
        const res = await axios.get(`https://rdap.org{encodeURIComponent(cleanHost)}`, { timeout: 10000 });
        const d = res.data;

        const events = {};
        if (Array.isArray(d.events)) {
          for (const ev of d.events) {
            events[ev.eventAction] = new Date(ev.eventDate).toDateString();
          }
        }

        let registrar = "Unknown";
        if (Array.isArray(d.entities)) {
          const regEntity = d.entities.find(e => e.roles?.includes("registrar"));
          if (regEntity?.vcardArray?.[1]) {
            const fn = regEntity.vcardArray[1].find(item => item[0] === "fn");
            if (fn) registrar = fn[3];
          }
        }

        const statuses = Array.isArray(d.status) ? d.status.slice(0, 3).join(", ") : "Active";

        return message.reply(
`📋 **RDAP / WHOIS DOMAIN REPORT**
━━━━━━━━━━━━━━━━━━━━━━
🌐 **Domain:** \`${d.ldhName || cleanHost}\`
🏛️ **Registrar:** ${registrar}
📅 **Registered:** ${events["registration"] || "N/A"}
🔄 **Last Updated:** ${events["last changed"] || "N/A"}
⏳ **Expires:** ${events["expiration"] || "N/A"}
🔒 **Status:** ${statuses}
━━━━━━━━━━━━━━━━━━━━━━`
        );
      }

      // ==========================================
      // 4. SUBDOMAIN DISCOVERY (CRT.SH)
      // ==========================================
      if (mode === "sub" || mode === "subdomains") {
        const wait = await message.reply(`🛰️ Querying Certificate Transparency logs for \`${cleanHost}\`...`);
        const res = await axios.get(`https://crt.sh{encodeURIComponent(cleanHost)}&output=json`, { timeout: 12000 });

        if (!Array.isArray(res.data) || res.data.length === 0) {
          return api.editMessage(`ℹ️ No public subdomains found in CT logs for \`${cleanHost}\`.`, wait.messageID, threadID);
        }

        const subs = new Set();
        for (const entry of res.data) {
          const names = String(entry.name_value || "").split("\n");
          for (const n of names) {
            const clean = n.trim().toLowerCase().replace(/^\*\./, "");
            if (clean && clean.endsWith(cleanHost.toLowerCase())) subs.add(clean);
          }
        }

        const uniqueSubs = Array.from(subs).sort();
        const preview = uniqueSubs.slice(0, 25).map((s, i) => `${i + 1}. \`${s}\``).join("\n");

        return api.editMessage(
`🛰️ **SUBDOMAIN ENUMERATION (CT LOGS)**
━━━━━━━━━━━━━━━━━━━━━━
🌐 **Root:** \`${cleanHost}\`
📊 **Total Found:** ${uniqueSubs.length}

${preview}${uniqueSubs.length > 25 ? `\n\n*...and ${uniqueSubs.length - 25} more subdomains.*` : ""}
━━━━━━━━━━━━━━━━━━━━━━`,
          wait.messageID,
          threadID
        );
      }

      // ==========================================
      // 5. 12-PORT TCP SERVICE SCANNER
      // ==========================================
      if (mode === "ports" || mode === "portscan") {
        const commonPorts = [
          { port: 21, service: "FTP" },
          { port: 22, service: "SSH" },
          { port: 25, service: "SMTP" },
          { port: 53, service: "DNS" },
          { port: 80, service: "HTTP" },
          { port: 110, service: "POP3" },
          { port: 143, service: "IMAP" },
          { port: 443, service: "HTTPS" },
          { port: 3306, service: "MySQL" },
          { port: 3389, service: "RDP" },
          { port: 8080, service: "HTTP-Alt" },
          { port: 8443, service: "HTTPS-Alt" }
        ];

        const checkPort = (host, port) => new Promise((resolve) => {
          const socket = new net.Socket();
          socket.setTimeout(1500);
          socket.on("connect", () => { socket.destroy(); resolve(true); });
          socket.on("timeout", () => { socket.destroy(); resolve(false); });
          socket.on("error", () => { socket.destroy(); resolve(false); });
          socket.connect(port, host);
        });

        const results = await Promise.all(
          commonPorts.map(async (p) => {
            const isOpen = await checkPort(cleanHost, p.port);
            return `${isOpen ? "🟢 **OPEN**" : "🔴 CLOSED"} — \`${p.port}\` (${p.service})`;
          })
        );

        return message.reply(
`🔌 **TCP SERVICE PORT SCAN**
━━━━━━━━━━━━━━━━━━━━━━
🎯 **Target:** \`${cleanHost}\`

${results.join("\n")}
━━━━━━━━━━━━━━━━━━━━━━`
        );
      }

      // ==========================================
      // 6. HTTP SECURITY HEADERS AUDIT
      // ==========================================
      if (mode === "headers" || mode === "audit") {
        const url = target.startsWith("http") ? target : `https://${target}`;
        const res = await axios.get(url, {
          timeout: 8000,
