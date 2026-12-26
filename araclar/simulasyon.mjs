/* ============================================================
   APEXFLOW :: DÖRT HAFTA DENEMESİ
   Her sınav için bir öğrenci günde 20 dakika, haftada beş gün çalışır.
   Uygulamanın kendi planlayıcısı (src/oturum.js) gerçek içerik dizinleriyle
   çalıştırılır; ilk zorunlu tekrar ve ilk "başka havuz" günü yazılır.

   Çalıştır:  node araclar/simulasyon.mjs [içerik klasörü] [hafta] [doğru oranı]
   Varsayım:  öğrenci yeni soruyu 0,7 olasılıkla ilk denemede doğru çözer,
              her gün tek oturum yapar, isteğe bağlı çalışma yapmaz.
============================================================ */
import fs from "node:fs";
import path from "node:path";
import { oturumPlani, oturumAc, oturumBitir, kayitOku, adres } from "../src/oturum.js";
import { sahneYaz } from "../src/konusma.js";
import { cevapYaz, yanlisYaz, yanlisYokla, dersYaz, gunNo, GUN } from "../src/ogren.js";

const [klasor = "../apexlanguage", hafta = "4", oran = "0.7"] = process.argv.slice(2);
const oku = (f) => { try { return JSON.parse(fs.readFileSync(path.join(klasor, "kaynak", f), "utf8")).d; } catch { return []; } };
const K = { paket: oku("paket/dizin.json"), okuma: oku("okuma/dizin.json"), ders: oku("ders/dizin.json"), dinleme: oku("dinleme/dizin.json"), yazma: oku("yazma/dizin.json"), dosya: oku("dosya/dizin.json"), konusma: oku("konusma/dizin.json") };
const OGRENCI = [
  { ad: "IELTS B2", plan: { sinav: "IELTS" }, level: "B2" }, { ad: "TOEFL B2", plan: { sinav: "TOEFL" }, level: "B2" }, { ad: "YDS B2", plan: { sinav: "YDS" }, level: "B2" },
  { ad: "YÖKDİL Fen B2", plan: { sinav: "YOKDIL", alan: "fen" }, level: "B2" }, { ad: "YÖKDİL Sağlık B2", plan: { sinav: "YOKDIL", alan: "saglik" }, level: "B2" }, { ad: "YÖKDİL Sosyal B2", plan: { sinav: "YOKDIL", alan: "sosyal" }, level: "B2" },
  { ad: "Genel A2", plan: { sinav: "GENEL" }, level: "A2" }, { ad: "Genel B1", plan: { sinav: "GENEL" }, level: "B1" },
];
const rasgele = (t) => () => { t |= 0; t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

export function dene({ plan, level }, { hafta: H = 4, oran: P = 0.7, tohum = 7, yaz } = {}) {
  let s = { level, plan, basla: { t: 1, tani: plan.sinav === "GENEL" ? 0 : 1 }, srs: {}, done: {}, soru: {}, bec: {}, yanlis: {}, duzelen: [], ders: {}, taslak: {}, speaking: { runs: [] }, oturum: null };
  const r = rasgele(tohum), bas = new Date(2027, 0, 4, 19).getTime(), out = [];                             // pazartesi
  for (let g = 0; g < H * 7; g++) {
    if (g % 7 > 4) continue;                                                                               // hafta sonu dinlenme
    const now = bas + g * GUN, p = oturumPlani(s, K, { now }); if (!p) { out.push({ g, bos: 1 }); break; }
    let acik = oturumAc(p, now), yeni = 0, eski = 0;
    for (const a of p.adimlar) {
      if (a.tip === "yanlis") for (const k of a.ks) s = yanlisYokla(s, k, r() < 0.8, now);
      if (a.r === "ders") { s = dersYaz(s, a.id, { bitti: false }, now); s = dersYaz(s, a.id, { bitti: true, oran: P + 0.1 }, now); }
      else if (a.r === "yazma") s = { ...s, taslak: { ...s.taslak, [a.id]: { a: (a.a0 || 0) < 2 ? 2 : 4 } }, ...(a.a0 >= 2 ? { done: { ...s.done, ["writing:" + a.id]: true } } : {}) };
      else if (a.r === "konusma") s = { ...s, speaking: { runs: [...s.speaking.runs, {}] } };
      else if (a.r === "sahne") s = { ...s, sahne: sahneYaz(s.sahne, a.id, { 1: 2, 3: 1 }, {}, now) };
      else for (const j of a.js || []) {
        const k = adres(a, j), ok = r() < P; if (s.soru[k]) eski++; else yeni++;
        s = cevapYaz(s, k, ok, { b: a.bec, m: { r: a.r, id: a.id }, sn: 45, zaman: now }); acik.c[k] = [ok ? 1 : 0, 0];
        if (!ok) s = yanlisYaz(s, { k, b: a.bec, m: { r: a.r, id: a.id }, kay: [a.r, a.f, a.id, j] }, now);
      }
    }
    const ana = p.adimlar.find((x) => x.s === "ana") || p.adimlar[0], uyg = p.adimlar.find((x) => x.s === "uyg");
    out.push({ g, kod: p.kod, id: ana.id || "", dk: p.dk, tekrar: !!p.tekrar, baska: ana.baska || (ana.metin ? "metin" : ""), ub: uyg && uyg.baska, uyg: uyg ? uyg.id : "-", z: !!p.z, yeni, eski });
    s = { ...s, oturum: oturumBitir({ ...kayitOku(s), acik }, now) };
    if (yaz) console.log(`  gün ${String(g + 1).padStart(2)}  ${p.kod.padEnd(11)} ${String(ana.id || "").padEnd(24)} uyg: ${(uyg ? uyg.id : "-").padEnd(24)} ${String(p.dk).padStart(2)} dk  ${p.neden.k}${ana.baska ? "  [havuz: " + ana.baska + "]" : ""}${ana.metin ? "  [okuma metni]" : ""}${p.tekrar ? "  TEKRAR" : ""}`);
  }
  const say = (f) => out.filter(f), ilk = (f) => { const x = out.find(f); return x ? `gün ${x.g + 1} (${x.kod})` : "yok"; };
  return { gunler: out, oturum: out.length, yeni: out.reduce((a, x) => a + (x.yeni || 0), 0), ilkTekrar: ilk((x) => x.tekrar || x.eski || x.bos), ilkBaska: ilk((x) => x.baska), dk: Math.round(out.reduce((a, x) => a + (x.dk || 0), 0) / Math.max(1, out.length)), uygsuz: say((x) => x.uyg === "-" && x.kod !== "tani" && !/^[yk]/.test(x.kod || "y")).length };
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const ayrinti = process.argv.includes("--ayrinti");
  for (const o of OGRENCI) {
    if (ayrinti) console.log(o.ad);
    const x = dene(o, { hafta: +hafta, oran: +oran, yaz: ayrinti });
    console.log(`${o.ad.padEnd(18)} oturum ${x.oturum}  yeni soru ${String(x.yeni).padStart(3)}  ortalama ${x.dk} dk  ilk zorunlu tekrar: ${x.ilkTekrar}  ilk başka havuz: ${x.ilkBaska}`);
  }
}
