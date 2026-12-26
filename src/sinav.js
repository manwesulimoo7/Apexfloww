/* ============================================================
   APEXFLOW :: SINAV — denemelerin puanlaması (saf; ekran bilmez)
============================================================ */
const sade = (s) => String(s || "").toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' :.-]/g, " ").replace(/\b(the|a|an)\b/g, " ").replace(/\s+/g, " ").replace(/^[ .]+|[ .]+$/g, "");
export function flatQs(ex) {   // bütün soruları tek sıraya diz: { q, o, a, e, tur, bol, gr, no }
  if (ex.s) return ex.s.map((q, i) => ({ ...q, tur: "mcq", bol: q.b, no: i }));
  const out = []; ex.bolum.forEach((b, bi) => b.g.forEach((g, gi) => g.s.forEach((q) => out.push({ ...q, tur: g.tur, sec: g.sec, bol: bi, gr: gi, no: out.length }))));
  return out;
}
export function isRight(q, v) {
  if (bosMu(v)) return false;
  if (q.tur === "fill") return q.a.some((a) => sade(a) === sade(v));
  if (q.tur === "harf") return String(v).trim().toLowerCase() === q.a.toLowerCase();      // ETS: eksik harflerin hepsi doğru olmalı
  if (q.tur === "dizi") return q.a.some((a) => sade(a) === sade(diziMetin(q, v)));
  return v === q.a;
}
/* bölümlü denemede sorunun dayandığı kaynak: ses satırları ya da metin paragrafları */
export function kaynagi(ex, q) {
  const b = ex.bolum && ex.bolum[q.bol]; if (!b) return {};
  const g = b.g[q.gr] || {}, ses = q.ses || g.ses || b.ses;
  return ses ? { ses, kim: g.kim || b.kim } : { p: b.p };
}
export const diziMetin = (q, v) => (Array.isArray(v) ? v.map((i) => q.o[i]).join(" ") : "");
export const bosMu = (v) => v == null || v === "" || (Array.isArray(v) && !v.length);
export function scoreExam(ex, ans) {
  const qs = flatQs(ex), ad = ex.s ? ex.b.map((b) => [b.ad, b.en]) : ex.bolum.map((b) => [b.ad, b.ad]), bol = ad.map(() => ({ d: 0, n: 0 }));
  let d = 0, bos = 0;
  for (const q of qs) { const v = ans[q.no]; bol[q.bol].n++; if (bosMu(v)) bos++; else if (isRight(q, v)) { d++; bol[q.bol].d++; } }
  return { d, bos, y: qs.length - d - bos, n: qs.length, bol, puan: ex.puan ? Math.round(d * ex.puan * 100) / 100 : null };
}
/* ÖSYM 2026 YDS kılavuzundaki düzey aralıkları */
export const ydsDuzey = (p) => (p >= 90 ? "A" : p >= 80 ? "B" : p >= 70 ? "C" : p >= 60 ? "D" : p >= 50 ? "E" : "");
/* IELTS.org "Scoring in detail": 40 üzerinden ortalama ham puanlar. Aradaki bantlar verilmediği için yalnız bu dört eşik söylenir. */
const ESIK = { listening: [[35, 8], [30, 7], [23, 6], [16, 5]], reading: [[35, 8], [30, 7], [23, 6], [15, 5]] };
export const ieltsBant = (tur, d) => (ESIK[tur] || []).find(([n]) => d >= n) || null;
