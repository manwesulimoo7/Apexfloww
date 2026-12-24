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

/* harf tamamlama (TOEFL "Complete the Words"): ilk cümle tam kalır, sonra her ikinci kelimenin ikinci yarısı silinir, toplam 10 kelime.
   Tek harfliler, özel adlar ve sözlükte bulunmayan kelimeler atlanır; onun yerine bir sonraki kelime alınır. */
export function harfKur(metin, d, N = 10) {
  const ilk = /[.!?]["”’']?\s/.exec(metin); if (!ilk) return null;
  const son = ilk.index + ilk[0].length, par = metin.slice(son).split(/([A-Za-z]+(?:[-'’][A-Za-z]+)*)/), s = [], m = [metin.slice(0, son)];
  let n = 0;
  par.forEach((x, k) => {
    if (k % 2 === 0) { m.push(x); return; }
    n++;
    if (s.length < N && n % 2 === 0) {
      const ozel = /^[A-Z]/.test(x) && !/[.!?]["”’']?\s*["“‘']?$/.test(k > 1 ? par[k - 1] : ". "), e = d ? findAll(d, x) : [];
      if (x.length > 1 && !/[-'’]/.test(x) && !ozel && (!d || e.length)) {
        const al = Math.floor(x.length / 2), once = par.slice(Math.max(0, k - 4), k).join("").trim().split(/\s+/).slice(-3).join(" "), sonra = par.slice(k + 1, k + 5).join("").trim().split(/\s+/).slice(0, 3).join(" ");
        s.push({ q: `… ${once} ${x.slice(0, al)}____ ${sonra} …`, on: x.slice(0, al), a: x.slice(al), e: x.toLowerCase() + (e[0] ? ": " + e[0].tr.split(",").map((y) => y.trim()).filter((y) => y && y[0] !== "(" && y.length < 26).slice(0, 2).join(", ") : "") });
        m.push(`{${s.length - 1}}`); return;
      }
      n--;
    }
    m.push(x);
  });
  return s.length === N ? { tur: "harf", m: m.join(""), s } : null;
}
/* kitaptan alınacak parça: kendi başına okunur, konuşmasız, 60-120 kelime */
export const parcaUygun = (p) => { const n = p.split(/\s+/).length; return n >= 60 && n <= 120 && !/["“”‘#\n*_]|\d{2,}|--/.test(p) && /^[A-Z]/.test(p) && /[.!?]$/.test(p); };

/* Ses Laboratuvarı: tarayıcının tahminlerinden (en olası önce) hedef mi, çiftin öteki kelimesi mi duyulmuş? es: söylenişi aynı yazılışlar */
export function neDuyuldu(alts, hedef, oteki, es = {}) {
  const kelime = (s) => s.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(Boolean), kume = (w) => new Set([w.toLowerCase(), ...(es[w] || [])]);
  const H = kume(hedef), O = kume(oteki);
  for (const a of alts) { const w = kelime(a); if (w.some((x) => H.has(x))) return { r: "ok", w: a }; if (w.some((x) => O.has(x))) return { r: "oteki", w: a }; }
  return { r: alts.length ? "baska" : "sessiz", w: alts[0] || "" };
}
