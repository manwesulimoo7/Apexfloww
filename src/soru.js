/* ============================================================
   APEXFLOW :: SORU — çevirili cümleden soru kurma (saf; ekran bilmez)
============================================================ */
import { VOCAB, lvIndex } from "./catalog.js";
import { findAll, WORD_RE } from "./kaynak.js";

export function shuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

/* kelime havuzunda ara (havuz büyüdükçe dizin yenilenir) */
let vocabIdx = null, vocabN = -1;
export function vocabOf(w) {
  if (!vocabIdx || vocabN !== VOCAB.length) { vocabIdx = new Map(); vocabN = VOCAB.length; for (const v of VOCAB) { const k = v.w.toLowerCase(); if (!vocabIdx.has(k)) vocabIdx.set(k, v); } }
  return vocabIdx.get(String(w).toLowerCase()) || null;
}

/* boşluk için: cümlenin en öğretici kelimesi (listede olan en yüksek düzeyli) */
export function pickGap(en, d) {
  let iyi = null;
  for (const m of en.matchAll(WORD_RE)) {
    const v = vocabOf(m[0]) || (d ? findAll(d, m[0]).map((e) => vocabOf(e.w)).find(Boolean) : null); if (!v || m[0].length < 3 || /^[A-Z]/.test(m[0])) continue;
    const p = lvIndex(v.lv) + m[0].length * 0.02;
    if (!iyi || p > iyi.p) iyi = { p, v, w: m[0], s: m.index, e: m.index + m[0].length };
  }
  return iyi;
}
/* çeldiriciler biçimce de uysun: "decided" yanına "walked" gelsin, "table" değil */
const ek = (w) => (/(ing|ed|ly|s)$/.exec(w) || [""])[0];
const anlam = (v) => v.tr.toLocaleLowerCase("tr").split(/[,;/(]/).map((x) => x.trim()).filter(Boolean);
const esanlam = (a, b) => { const x = anlam(a); return anlam(b).some((y) => x.includes(y)); };   // "begin" yanına "start" çeldirici olmasın
export function makeGap(en, liste, d, rnd = Math.random) {
  const g = pickGap(en, d); if (!g) return null;
  const son = ek(g.w), havuz = new Set();
  for (let i = 0; i < liste.length && havuz.size < 40; i++) {
    const c = pickGap(liste[(i + Math.floor(rnd() * liste.length)) % liste.length][0], d);
    if (c && c.v.pos === g.v.pos && c.v.w !== g.v.w && ek(c.w) === son && !en.toLowerCase().includes(c.w.toLowerCase()) && !esanlam(c.v, g.v)) havuz.add(c.w.toLowerCase());
  }
  if (havuz.size < 3) for (const v of shuffle(VOCAB)) { if (v.pos === g.v.pos && v.lv === g.v.lv && !v.w.includes(" ") && v.w !== g.v.w && !esanlam(v, g.v)) havuz.add(v.w); if (havuz.size >= 6) break; }
  const yan = shuffle([...havuz]).slice(0, 3); if (yan.length < 3) return null;
  const opts = shuffle([g.w, ...yan]);
  return { once: en.slice(0, g.s), sonra: en.slice(g.e), opts, ans: opts.indexOf(g.w), v: g.v };
}
/* çeviri çeldiricileri: aynı uzunlukta ve ortak kelimesi olan başka cümlelerin çevirileri */
export function makeTr(i, liste, rnd = Math.random) {
  const [en, tr] = liste[i], kel = new Set(en.toLowerCase().match(/[a-z]{3,}/g) || []), n = tr.split(" ").length, a = [];
  for (let j = 0; j < liste.length; j++) { if (j === i || liste[j][1] === tr) continue; const o = (liste[j][0].toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => kel.has(w)).length, f = Math.abs(liste[j][1].split(" ").length - n); a.push([o * 2 - f + rnd() * 0.8, liste[j][1]]); }
  a.sort((x, y) => y[0] - x[0]); const yan = [...new Set(a.slice(0, 12).map((x) => x[1]))].slice(0, 3), opts = shuffle([tr, ...yan]);
  return { opts, ans: opts.indexOf(tr) };
}
export const chipsOf = (en) => en.replace(/["“”]/g, "").split(/\s+/);
