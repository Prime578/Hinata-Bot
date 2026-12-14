const axios = require("axios");

module.exports = {
  config: {
    name: "track",
    aliases: ["locate", "gps", "radar", "findloc", "geo"],
    version: "2.0",
    author: "Ry Samir",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Advanced v2.0 GPS, Distance, IP Geolocation & Prank Radar Suite"
    },
    longDescription: {
      en: "5-in-1 location utility for GoatBot: search real places, reverse-lookup GPS coordinates, calculate distance between cities, trace public IPs, or run a multi-stage prank radar on friends"
    },
    category: "utility",
    guide: {
      en:
        "{pn} <city or landmark> -> Real GPS coordinates, timezone & Google Maps\n" +
        "{pn} rev <lat>, <lon> -> Reverse GPS coordinates to street/city address\n" +
        "{pn} dist <place1> | <place2> -> Calculate exact distance (km & miles)\n" +
        "{pn} ip <IP/domain> -> Real public IP geolocation, ISP, ASN & VPN check\n" +
        "{pn} [@mention / reply] -> Multi-stage satellite radar prank"
    }
  },

  // Haversine formula to compute straight-line distance in km
  calcDistanceKm: function (lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371; // Earth's radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  },

  onStart: async function ({ api, event, args, usersData, message }) {
    const { threadID, mentions, messageReply } = event;
    const subCmd = args[0]?.toLowerCase();

    try {
      // ==========================================
      // MODE 1: MULTI-STAGE PRANK RADAR (MENTION / REPLY)
      // ==========================================
      let targetID = null;
      if (Object.keys(mentions).length > 0) {
        targetID = Object.keys(mentions)[0];
      } else if (messageReply && args.length === 0) {
        targetID = messageReply.senderID;
      }

      if (targetID) {
        if (targetID == api.getCurrentUserID()) {
          return message.reply("🛰️ [SIGNAL CLOAKED] My core nodes are distributed across orbital relays. Untraceable!");
        }

        const targetName = await usersData.getName(targetID);
        const waitMsg = await message.reply(
`🛰️ **ORBITAL RADAR LOCK INITIATED**
🎯 Target: **${targetName}**
[░░░░░░░░░░] 0% — *Pinging nearest cell towers...*`
        );

        const stages = [
`📡 **STAGE 1: GSM / 5G TRIANGULATION**
🎯 Target: **${targetName}**
[███░░░░░░░] 35% — *Locking tower azimuth & signal delay...*`,

`🗺️ **STAGE 2: SATELLITE TERRAIN OVERLAY**
🎯 Target: **${targetName}**
[███████░░░] 75% — *Resolving street-level grid coordinates...*`
        ];

        for (const step of stages) {
          await new Promise(r => setTimeout(r, 1400));
          await api.editMessage(step, waitMsg.messageID, threadID);
        }

        await new Promise(r => setTimeout(r, 1400));

        const spots = [
          { place: "Local Tea Stall (Tong Dokan)", city: "Tangail", lat: "24.2513", lon: "89.9167", net: "Grameenphone 4G+" },
          { place: "Gulshan Circle 2", city: "Dhaka", lat: "23.7925", lon: "90.4078", net: "Robi 5G Trial" },
          { place: "Cox's Bazar Sea Beach", city: "Cox's Bazar", lat: "21.4272", lon: "92.0058", net: "Banglalink 4G" },
          { place: "Zindabazar Point", city: "Sylhet", lat: "24.8949", lon: "91.8687", net: "Teletalk 4G" },
          { place: "GEC Circle", city: "Chattogram", lat: "22.3591", lon: "91.8215", net: "Grameenphone 4G+" },
          { place: "Shaheb Bazar Zero Point", city: "Rajshahi", lat: "24.3636", lon: "88.6241", net: "Robi 4G+" }
        ];
        const spot = spots[Math.floor(Math.random() * spots.length)];
        const accuracy = Math.floor(Math.random() * 8 + 3);

        const prankReport =
`📍 **SATELLITE TARGET LOCKED (100%)**
━━━━━━━━━━━━━━━━━━━━━━
👤 **Target:** ${targetName}
🆔 **UID:** \`${targetID}\`
🏙️ **Sector:** ${spot.place}, ${spot.city}
🧭 **Coordinates:** \`${spot.lat}° N, ${spot.lon}° E\`
📶 **Carrier:** ${spot.net}
🎯 **GPS Accuracy:** ±${accuracy} meters
━━━━━━━━━━━━━━━━━━━━━━
⚠️ *[Prank Simulation — Real user GPS is private]*`;

        return api.editMessage(prankReport, waitMsg.messageID, threadID);
      }

      // ==========================================
      // MODE 2: REAL PUBLIC IP & NETWORK GEOLOCATION
      // ==========================================
      if (subCmd === "ip" && args[1]) {
        const host = args[1].replace(/^https?:\/\//i, "").split("/")[0].split(":")[0];
        const res = await axios.get(
          `http://ip-api.com{encodeURIComponent(host)}?fields=status,message,continent,country,regionName,city,zip,lat,lon,timezone,isp,org,as,mobile,proxy,hosting,query`
        );
        const d = res.data;

        if (d.status !== "success") {
          return message.reply(`❌ Could not locate IP/domain: ${d.message || "Invalid input"}`);
        }

        const mapsUrl = `https://google.com{d.lat},${d.lon}`;
        return message.reply(
`🌐 **PUBLIC IP GEOLOCATION REPORT**
━━━━━━━━━━━━━━━━━━━━━━
🎯 **IP Address:** \`${d.query}\`
🌍 **Region:** ${d.city}, ${d.regionName}, ${d.country} (${d.continent})
📮 **Postal Code:** ${d.zip || "N/A"}
🕒 **Timezone:** ${d.timezone}
📶 **ISP:** ${d.isp}
🏢 **Organization:** ${d.org}
🔢 **ASN:** ${d.as}
📱 **Mobile Net:** ${d.mobile ? "Yes" : "No"} | 🕵️ **VPN/Proxy:** ${d.proxy ? "⚠️ Yes" : "✅ No"}
🧭 **Coords:** \`${d.lat}, ${d.lon}\`
🗺️ **Google Maps:** ${mapsUrl}
━━━━━━━━━━━━━━━━━━━━━━`
        );
      }

      // ==========================================
      // MODE 3: REVERSE GPS COORDINATE LOOKUP
      // ==========================================
      if (subCmd === "rev" || subCmd === "reverse") {
        const rawCoords = args.slice(1).join(" ").replace(/,/g, " ").trim().split(/\s+/);
        const lat = parseFloat(rawCoords[0]);
        const lon = parseFloat(rawCoords[1]);

        if (isNaN(lat) || isNaN(lon)) {
          return message.reply("⚠️ Usage: `{pn} rev <latitude>, <longitude>`\nExample: `{pn} rev 24.2513, 89.9167`");
        }

        const revRes = await axios.get("https://openstreetmap.org", {
          params: { lat, lon, format: "json" },
          headers: { "User-Agent": "GoatBot-LocationSuite/2.0" }
        });

        if (!revRes.data || revRes.data.error) {
          return message.reply("❌ No address found for those coordinates.");
        }

        const mapsLink = `https://google.com{lat},${lon}`;
        return message.reply(
`🧭 **REVERSE GPS LOOKUP**
━━━━━━━━━━━━━━━━━━━━━━
📌 **Address:** ${revRes.data.display_name}
🌐 **Coordinates:** \`${lat}, ${lon}\`
🔗 **Google Maps:** ${mapsLink}
━━━━━━━━━━━━━━━━━━━━━━`
        );
      }

      // ==========================================
      // MODE 4: DISTANCE CALCULATOR BETWEEN TWO PLACES
      // ==========================================
      if (subCmd === "dist" || subCmd === "distance") {
        const rawInput = args.slice(1).join(" ");
        const parts = rawInput.split("|").map(s => s.trim()).filter(Boolean);

        if (parts.length < 2) {
          return message.reply("⚠️ Usage: `{pn} dist <place 1> | <place 2>`\nExample: `{pn} dist Tangail | Cox's Bazar`");
        }

        const [res1, res2] = await Promise.all([
          axios.get("https://openstreetmap.org", {
            params: { q: parts[0], format: "json", limit: 1 },
            headers: { "User-Agent": "GoatBot-LocationSuite/2.0" }
          }),
          axios.get("https://openstreetmap.org", {
            params: { q: parts[1], format: "json", limit: 1 },
            headers: { "User-Agent": "GoatBot-LocationSuite/2.0" }
          })
        ]);

        if (!res1.data?.length || !res2.data?.length) {
          return message.reply("❌ Could not find one or both locations. Try more specific city names.");
        }

        const loc1 = res1.data[0];
        const loc2 = res2.data[0];
        const km = this.calcDistanceKm(
          parseFloat(loc1.lat), parseFloat(loc1.lon),
          parseFloat(loc2.lat), parseFloat(loc2.lon)
        );
        const miles = km * 0.621371;
        const flightHours = (km / 800).toFixed(1);

        return message.reply(
`📏 **DISTANCE & ROUTE TELEMETRY**
━━━━━━━━━━━━━━━━━━━━━━
🅰️ **From:** ${loc1.display_name.split(",").slice(0, 2).join(",")}
🅱️ **To:** ${loc2.display_name.split(",").slice(0, 2).join(",")}

🛣️ **Straight Distance:** **${km.toFixed(2)} km** (${miles.toFixed(2)} miles)
✈️ **Est. Flight Time:** ~${flightHours} hrs
━━━━━━━━━━━━━━━━━━━━━━`
        );
      }

      // ==========================================
      // MODE 5: REAL PLACE / CITY COORDINATE SEARCH
      // ==========================================
      const query = args.join(" ").trim();
      if (!query) {
        return message.reply(
`🛰️ **LOCATION & RADAR SUITE (v2.0)**
━━━━━━━━━━━━━━━━━━━━━━
• \`{pn} <place>\` — Real GPS, bounding box & Maps
• \`{pn} rev <lat>, <lon>\` — Reverse GPS to address
• \`{pn} dist <place1> | <place2>\` — Distance calculator
• \`{pn} ip <IP/domain>\` — Real IP/ASN geolocation
• \`{pn} @user\` — Multi-stage satellite radar prank
━━━━━━━━━━━━━━━━━━━━━━`
        );
      }

      const geoRes = await axios.get("https://openstreetmap.org", {
        params: { q: query, format: "json", limit: 1, addressdetails: 1 },
        headers: { "User-Agent": "GoatBot-LocationSuite/2.0" }
      });

      if (!Array.isArray(geoRes.data) || geoRes.data.length === 0) {
        return message.reply(`❌ No location found for **"${query}"**.`);
      }

      const loc = geoRes.data[0];
      const mapsLink = `https://google.com{loc.lat},${loc.lon}`;

