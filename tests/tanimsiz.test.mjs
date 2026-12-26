/* Tanımsız ad ve kullanılmayan içe aktarma: derleyici bunları yakalamaz, ekran ancak o düğmeye basılınca çöker.
   Babel, @vitejs/plugin-react ile zaten geliyor; ek paket yok. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const gerek = createRequire(import.meta.url), babel = createRequire(gerek.resolve("@vitejs/plugin-react"))("@babel/core");

const kok = new URL("../src/", import.meta.url), DISARIDAN = new Set(["__ICERIK_DAL__"]);   // vite.config.js'teki define
const dosyalar = fs.readdirSync(kok).filter((f) => /\.jsx?$/.test(f));
const incele = (f) => {
  const kod = fs.readFileSync(new URL(f, kok), "utf8"), agac = babel.parseSync(kod, { filename: f, babelrc: false, configFile: false, parserOpts: { plugins: ["jsx"] } }), eksik = [], bos = [];
  babel.traverse(agac, { Program: { exit(p) {
    for (const ad of Object.keys(p.scope.globals)) if (!(ad in globalThis) && !TARAYICI.has(ad) && !DISARIDAN.has(ad)) eksik.push(ad);
    for (const [ad, b] of Object.entries(p.scope.bindings)) if (b.kind === "module" && !b.referenced && ad !== "React") bos.push(ad);
  } } });
  return { eksik, bos };
};
const TARAYICI = new Set("window document localStorage navigator history location screen Image Audio SpeechSynthesisUtterance MediaRecorder AudioContext Notification requestAnimationFrame cancelAnimationFrame matchMedia getComputedStyle ResizeObserver IntersectionObserver HTMLElement Node NodeFilter FileReader caches alert confirm Path2D innerWidth innerHeight scrollTo CSS XMLSerializer".split(" "));

const hepsi = (k) => Object.fromEntries(dosyalar.map((f) => [f, incele(f)[k]]).filter(([, l]) => l.length));

test("hiçbir dosyada tanımsız ad yok", () => assert.deepEqual(hepsi("eksik"), {}));
test("kullanılmayan içe aktarma yok", () => assert.deepEqual(hepsi("bos"), {}));
