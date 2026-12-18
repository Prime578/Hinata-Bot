"use strict";
// effect.js v2 - Shob text message e auto avatar effect | Author: Ry Samir
// scripts/events/effect.js te boshao, bot restart dao. Onno file lagbe na.
// Anime: akira=avatar_anger, gojo=avatar_laugh, makima=avatar_love, asta=avatar_cry
// Note: FCA te avatar effect support thakte hobe, na thakle console e warning ashbe.
const avatarEffects = ["avatar_love", "avatar_anger", "avatar_laugh", "avatar_cry"];
const map = {
  love: "avatar_love", anger: "avatar_anger", laugh: "avatar_laugh", cry: "avatar_cry",
  akira: "avatar_anger", gojo: "avatar_laugh", makima: "avatar_love", asta: "avatar_cry"
};
const pick = () => avatarEffects[Math.floor(Math.random() * avatarEffects.length)];
const resolve = (e) => (!e || e === "random" ? pick() : map[String(e).toLowerCase()] || e);

function checkSupport(api) {
  try {
    if (typeof api.listAvatarEffects === "function") {
      const list = api.listAvatarEffects() || [];
      const names = list.map((x) => x && x.name).filter(Boolean);
      console.log("[Ry Effect] Avatar effect support ache:", names.join(", ") || "ha");
      return true;
    }
    if (typeof api.isAvatarSupported === "function") {
      console.log("[Ry Effect] avatar_love support:", api.isAvatarSupported("avatar_love"));
      return true;
    }
  } catch (e) { /* ignore */ }
  console.log("[Ry Effect] WARNING: Ei FCA te avatar effect support pawa jay nai. " +
    "Effect field ignore hole avatar effect ashbe na, avatar effect support kore emon FCA lagbe.");
  return false;
}

function addEffect(api) {
  if (!api || typeof api.sendMessage !== "function") return api;
  if (api.sendMessage.__ryEffect) return api; // double patch hobe na
  const orig = api.sendMessage.bind(api);
  api.avatarEffects = avatarEffects;
  api.effectSupported = checkSupport(api);

  const patched = function (msg, threadID, callback, replyTo, isGroup) {
    if (typeof msg === "string" && msg.trim()) {
      msg = { body: msg, effect: pick() };
    } else if (msg && typeof msg === "object" && msg.body &&
               !msg.effect && !msg.attachment && !msg.sticker) {
      msg = Object.assign({}, msg, { effect: pick() });
    }
    if (!msg || typeof msg !== "object" || !msg.effect) {
      return orig(msg, threadID, callback, replyTo, isGroup);
    }
    const withFx = Object.assign({}, msg, { effect: resolve(msg.effect) });
    const noFx = Object.assign({}, msg); delete noFx.effect;
    return new Promise((resolveP, rejectP) => {
      let settled = false, fellBack = false;
      const done = (err, data) => {
        if (settled) return; settled = true;
        if (typeof callback === "function") callback(err, data);
        if (err) rejectP(err); else resolveP(data);
      };
      const fallback = () => {
        if (settled || fellBack) return; fellBack = true;
        try {
          const r = orig(noFx, threadID, done, replyTo, isGroup);
          if (r && r.then) r.then((d) => done(null, d), (e) => done(e));
        } catch (e) { done(e); }
      };
      try {
        const r = orig(withFx, threadID, (err, data) => (err ? fallback() : done(null, data)), replyTo, isGroup);
        if (r && r.then) r.then((d) => done(null, d), fallback);
      } catch (e) { fallback(); }
    });
  };
  patched.__ryEffect = true;
  api.sendMessage = patched;
  api.sendFx = (threadID, body, effect) =>
    api.sendMessage({ body: String(body), effect: resolve(effect) }, threadID);
  console.log("[Ry Effect] Auto avatar effect ON - Ry Samir");
  return api;
}

module.exports = {
  config: {
    name: "effect", version: "2.0.0", author: "Ry Samir", category: "events",
    shortDescription: { en: "Shob message e auto avatar effect" }
  },
  // Bot start howar shathe shathei patch, prothom message thekei effect
  onLoad: async function ({ api }) { addEffect(api); },
  onStart: async function ({ api }) { addEffect(api); },
  onChat: async function ({ api }) { addEffect(api); },
  addEffect, avatarEffects
};
