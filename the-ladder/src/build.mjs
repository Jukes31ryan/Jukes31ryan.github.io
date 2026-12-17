// Checks the content, then writes index.html and sw.js. Run: node src/build.mjs
import fs from "fs"; import crypto from "crypto";
import ACTIONS, { RUNGS } from "./actions.js"; import deck from "./cards.js";
const S = new URL("./", import.meta.url), O = new URL("../", import.meta.url), bad = [], ids = new Set();
const need = (o, keys, at) => keys.forEach(k => { if (typeof o[k] !== "string" || !o[k].trim()) bad.push(`${at}: needs ${k}`); });
for (const e of ACTIONS) { need(e, ["id", "act", "when", "limit", "source", "verified"], e.id); if (![0, 1, 2, 3, "own"].includes(e.rung)) bad.push(e.id + ": rung"); if (e.rung === "own") need(e, ["std"], e.id); if (!e.need?.length) bad.push(e.id + ": need"); }
for (const c of deck.cards) {
  if (ids.has(c.id)) bad.push(c.id + ": duplicate"); ids.add(c.id); need(c, ["id", "source", "verified", "cat"], c.id);
  if (c.type === "flip") need(c, ["front", "back"], c.id); else need(c, ["q", "explain"], c.id);
  if (c.choices && !(c.answer >= 0 && c.answer < c.choices.length)) bad.push(c.id + ": answer");
}
if (bad.length) { console.error(bad.join("\n")); process.exit(1); }
const j = v => JSON.stringify(v).replace(/</g, "\\u003c"), rd = f => fs.readFileSync(new URL(f, S), "utf8");
const html = rd("template.html").replace("/*@DATA@*/", () => `const ACTIONS=${j(ACTIONS)};\nconst RUNGS=${j(RUNGS)};\nconst CARDS=${j(deck.cards)};`).replace("/*@APP@*/", () => rd("app.js"));
fs.writeFileSync(new URL("index.html", O), html);
const v = crypto.createHash("sha256").update(html + rd("sw.js")).digest("hex").slice(0, 10);
fs.writeFileSync(new URL("sw.js", O), rd("sw.js").replace("@V@", v));
console.log(`OK: ${ACTIONS.length} actions, ${deck.cards.length} cards, ${(html.length / 1024) | 0} KB, ladder-${v}`);
