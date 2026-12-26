/* Renk paleti: yazı ve kontrol kenarları her zeminde okunur mu? (WCAG 2.x kontrast oranı) */
import test from "node:test";
import assert from "node:assert/strict";
import { LIGHT, DARK, STAGE, LEVEL_RAMP, LEVEL_INK, PAINT, PAINT_INK, CHART } from "../src/theme.js";

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function oklab(h) {
  const [r, g, b] = rgb(h).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const dE = (a, b) => 100 * Math.hypot(...oklab(a).map((v, i) => v - oklab(b)[i]));
const atLeast = (min, a, b, what) => assert.ok(ratio(a, b) >= min, `${what}: ${ratio(a, b).toFixed(2)}:1, en az ${min}:1 olmalı`);

for (const [ad, T, mod] of [["açık", LIGHT, "light"], ["koyu", DARK, "dark"]]) {
  test(`${ad} tema: bütün yazılar her zeminde en az 4,5:1`, () => {
    for (const ink of ["txt", "txt2", "txt3", "act-txt", "turq-txt", "good-txt", "bad-txt", "gold-txt"])
      for (const bg of ["bg", "panel", "panel2"]) atLeast(4.5, T[ink], T[bg], `${ink} / ${bg}`);
    for (const k of ["act", "turq", "good", "bad", "gold"]) { atLeast(4.5, T[k + "-txt"], T[k + "-soft"], `${k}-txt / ${k}-soft`); atLeast(4.5, T.txt, T[k + "-soft"], `txt / ${k}-soft`); }
    atLeast(4.5, T["act-ink"], T.act, "düğme yazısı"); atLeast(4.5, T["act-ink"], T["act-d"], "düğme yazısı, üstüne gelince");
    for (const k of ["good", "bad"]) atLeast(4.5, T["on-state"], T[k], `${k} üstünde harf`);
    atLeast(4.5, PAINT_INK, T.gold, "yaldız üstünde simge"); atLeast(4.5, T.txt2, T.panel3, "pasif düğme yazısı");
  });
  test(`${ad} tema: kontrol kenarı ve durum renkleri en az 3:1`, () => {
    for (const bg of ["bg", "panel", "panel2"]) atLeast(3, T.edge, T[bg], `edge / ${bg}`);
    for (const k of ["act", "good", "bad"]) atLeast(3, T[k], T.panel, `${k} / panel`);
  });
  test(`${ad} tema: seçili, doğru ve yanlış birbirine karışmaz`, () => {
    for (const [a, b] of [["act", "good"], ["act", "bad"], ["good", "bad"]]) assert.ok(dE(T[a], T[b]) >= 15, `${a}–${b}: ΔE ${dE(T[a], T[b]).toFixed(1)}`);
  });
  test(`${ad} tema: grafik renkleri yüzeyden ve birbirinden ayrılır`, () => {
    CHART[mod].forEach((c, i) => { atLeast(3, c, T.panel, `grafik ${i + 1} / panel`); CHART[mod].slice(i + 1).forEach((d, j) => assert.ok(dE(c, d) >= 15, `grafik ${i + 1}–${i + j + 2}: ΔE ${dE(c, d).toFixed(1)}`)); });
  });
  test(`${ad} tema: kobalt sahnedeki yazılar okunur`, () => {
    for (const k of Object.keys(STAGE)) atLeast(4.5, STAGE[k], T.hero, k);
    atLeast(4.5, STAGE["on-hero"], T["hero-2"], "on-hero / hero-2");
  });
  test(`${ad} tema: seviyeler tek yönde koyulaşır, üstündeki yazı okunur`, () => {
    const L = LEVEL_RAMP[mod].map((c) => oklab(c)[0]);
    for (let i = 1; i < L.length; i++) assert.ok(mod === "light" ? L[i] < L[i - 1] - 0.05 : L[i] > L[i - 1] + 0.05, `adım ${i}`);
    LEVEL_RAMP[mod].forEach((c, i) => atLeast(4.5, c, LEVEL_INK[mod][i], `seviye ${i + 1}`));
  });
  test(`${ad} tema: altı beceri boyası eşit açıklıkta`, () => {
    const L = Object.values(PAINT[mod]).map((c) => oklab(c)[0]);
    assert.ok(Math.max(...L) - Math.min(...L) < 0.015, `fark ${(Math.max(...L) - Math.min(...L)).toFixed(3)}`);
    Object.entries(PAINT[mod]).forEach(([k, c]) => atLeast(7, PAINT_INK, c, k));
  });
}
