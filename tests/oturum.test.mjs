/* Günün oturumu: ne çalışılacağı, neden, hiç görülmemiş malzeme, zayıf beceri, yarım ve atlanan iş */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as O from "../src/oturum.js";
import * as G from "../src/ogren.js";
import { BICIM } from "../src/bicim.js";

const GUN = 86400000, T = new Date(2026, 11, 28, 12).getTime();
const cumle = (f, sinav, n, q = 8, ek = {}) => ({ f, sinav, l: Array.from({ length: n }, (_, i) => ({ id: `${f}-${i}`, lv: ["B1", "B2", "C1"][i % 3], q, ...ek })) });
const metin = (f, sinav, n, b, ek = {}) => ({ f, sinav, l: Array.from({ length: n }, (_, i) => ({ id: `${f}-${i}`, lv: ["B2", "C1"][i % 2], q: b.length, n: 220, b, ...ek })) });
const okuma = (n, sinav) => Array.from({ length: n }, (_, i) => ({ id: "m" + i, lv: ["A1", "A2", "B1", "B2", "C1", "C2"][i % 6], konu: "k" + (i % 5), ad: "Text " + i, tr: "Metin " + i, n: 240, q: 6, b: ["ana-fikir", "ayrinti", "cikarim", "verilmemis", "kelime-baglam", "tutum"], sinav }));
const K = {
  paket: [cumle("yds-kelime", "YDS", 2), cumle("yds-yapi", "YDS", 2), cumle("yds-tamamla", "YDS", 2), cumle("yds-ceviri", "YDS", 2), cumle("yds-yakin", "YDS", 2), cumle("yds-diyalog", "YDS", 1), cumle("yds-paragraf", "YDS", 1), cumle("yds-akis", "YDS", 1), metin("yds-cloze", "YDS", 2, ["yapi", "yapi", "yapi", "kelime-baglam", "yapi"]), metin("yds-okuma", "YDS", 2, ["ana-fikir", "ayrinti", "cikarim", "tutum"]),
    ...["kelime", "tamamla", "ceviri", "paragraf", "akis"].map((x) => { const d = cumle("yokdil-" + x, "YOKDIL", 3); d.l.forEach((s, i) => (s.alan = ["fen", "saglik", "sosyal"][i])); return d; }), (() => { const d = metin("yokdil-okuma", "YOKDIL", 3, ["ana-fikir", "ayrinti", "cikarim"]); d.l.forEach((s, i) => (s.alan = ["fen", "saglik", "sosyal"][i])); return d; })(),
    metin("ielts-tfng", "IELTS", 2, ["verilmemis", "ayrinti", "verilmemis", "kesinlik", "ayrinti", "verilmemis"]), metin("ielts-baslik", "IELTS", 1, ["ana-fikir", "ana-fikir", "ana-fikir", "ana-fikir"]), cumle("toefl-cevap", "TOEFL", 2), metin("toefl-akademik", "TOEFL", 2, ["ana-fikir", "ayrinti", "cikarim", "kelime-baglam", "amac"])],
  okuma: okuma(18, ["IELTS", "TOEFL", "YDS", "YOKDIL"]), ders: ["A1", "A1", "A2", "B1", "B2"].map((lv, i) => ({ id: "gr" + i, lv, ad: "L" + i, tr: "D" + i, q: 11 })), dinleme: [], yazma: [{ id: "w1", gr: "i1", lv: "B2", ad: "W", tr: "Y", dk: 20 }],
};
const bos = (o = {}) => ({ level: "B2", plan: { sinav: "YDS", dk: 20 }, soru: {}, yanlis: {}, srs: {}, done: {}, taslak: {}, ders: {}, ...o });
const gor = (st, ks, ok = 1, t = T) => { for (const k of ks) st.soru[k] = ok ? [1, 1, 1, t] : [1, 0, 0, t]; return st; };
const ana = (p) => p.adimlar.find((x) => x.s === "ana");

test("oturum: her sınav kendi sırasıyla başlar, gerekçe uydurulmaz", () => {
  for (const sinav of ["YDS", "YOKDIL", "IELTS", "TOEFL", "GENEL"]) {
    const p = O.oturumPlani(bos({ plan: { sinav, dk: 20 } }), K, { now: T }); assert.equal(p.sinav, sinav); assert.equal(p.kod, O.SIRA[sinav][0]); assert.equal(p.neden.k, sinav === "GENEL" ? "ders" : "ilk");
    assert.ok(!p.adimlar.some((x) => x.s === "tekrar"), "yeni öğrencide tekrar adımı yok"); assert.ok(p.dk >= 8 && p.dk <= 26, sinav + " " + p.dk);
  }
  assert.equal(O.oturumPlani(bos({ plan: null }), K, { now: T }).sinav, "GENEL");
});
test("oturum: sınavda olmayan bölüm sırada yok, bütün soru türleri sırada var", () => {
  for (const s of ["YDS", "YOKDIL"]) assert.ok(!O.SIRA[s].some((x) => x === "l" || x === "k" || x[0] === "y"), s);
  for (const x of ["p:yakin", "p:diyalog"]) assert.ok(!O.SIRA.YOKDIL.includes(x) && O.SIRA.YDS.includes(x), x);
  for (const s of ["YDS", "YOKDIL"]) for (const b of BICIM[s].b) if (b.tur) assert.ok(O.SIRA[s].includes("p:" + b.tur) || b.tur === "yapi", s + " " + b.tur);
});
test("oturum: görülen soru yeniden sorulmaz; seti biten tür öteki havuza geçer ve bunu söyler", () => {
  const st = bos(), ilk = ana(O.oturumPlani(st, K, { now: T })); assert.ok(ilk.js.length >= 6);
  gor(st, ilk.js.map((j) => O.adres(ilk, j))); const iki = ana(O.oturumPlani(st, K, { now: T })); assert.ok(iki.js.every((j) => !st.soru[O.adres(iki, j)]), "görülmüş soru seçildi");
  for (const f of ["yds-kelime"]) for (const s of K.paket.find((x) => x.f === f).l) gor(st, Array.from({ length: s.q }, (_, j) => `pk:${s.id}:${j}`));
  const uc = ana(O.oturumPlani(st, K, { now: T })); assert.equal(uc.f, "yokdil-kelime"); assert.equal(uc.baska, "YOKDIL");
});
test("oturum: YÖKDİL öğrencisi önce kendi alanının sorularını görür", () => {
  for (const alan of ["fen", "saglik", "sosyal"]) { const p = O.oturumPlani(bos({ plan: { sinav: "YOKDIL", dk: 20, alan } }), K, { now: T }), a = ana(p), s = K.paket.find((x) => x.f === "yokdil-kelime").l.find((x) => x.id === a.id); assert.equal(p.alan, alan); assert.equal(s.alan, alan); assert.ok(!a.baska); }
});
test("oturum: hiç yeni soru kalmadıysa tekrar açıkça işaretlenir, sıra bozulmaz", () => {
  const st = bos(); for (const d of K.paket) for (const s of d.l) gor(st, Array.from({ length: s.q }, (_, j) => `pk:${s.id}:${j}`)); for (const m of K.okuma) gor(st, Array.from({ length: m.q }, (_, j) => `ok:${m.id}:${j}`)); for (const d of K.ders) st.ders[d.id] = { n: 1, d: 8, t: 9, due: T + 90 * GUN };
  const p = O.oturumPlani(st, K, { now: T }); assert.equal(p.tekrar, 1); assert.equal(p.neden.k, "tekrar"); assert.ok(!p.adimlar.some((x) => x.s === "uyg"));
});
test("oturum: zayıf beceri gerçek sayılarla öne geçer, arka arkaya dayatılmaz", () => {
  const zayif = (son, ek = {}) => bos({ plan: { sinav: "IELTS", dk: 20 }, bec: { "ana-fikir": { n: son.length, d: [...son].filter((c) => c === "1").length, son } }, ...ek });
  const p = O.oturumPlani(zayif("01001001"), K, { now: T }); assert.equal(p.kod, "p:baslik"); assert.deepEqual(p.neden, { k: "zayif", b: "ana-fikir", y: 5, n: 8 }); assert.equal(p.z, 1);
  assert.notEqual(O.oturumPlani(zayif("0100"), K, { now: T }).neden.k, "zayif", "dört cevapla hüküm verilmez");
  assert.notEqual(O.oturumPlani(zayif("11111011"), K, { now: T }).neden.k, "zayif", "sekizde bir yanlış zayıflık değildir");
  const g = (x) => ({ oturum: { say: { IELTS: 3 }, gecmis: x, acik: null } });
  assert.notEqual(O.oturumPlani(zayif("01001001", g([{ g: 1, s: "IELTS", kod: "p:tfng", z: 1 }, { g: 2, s: "IELTS", kod: "o" }])), K, { now: T }).neden.k, "zayif", "üç oturumda bir");
  const son = O.oturumBitir({ ...O.kayitOku({}), say: { IELTS: 3 }, acik: O.oturumAc(p, T) }, T); assert.equal(son.say.IELTS, 3, "araya giren oturum sırayı kaydırmaz");
});
test("oturum: vakti gelen yanlışlar ilk adımdır; yoksa vakti gelen kelimeler", () => {
  const st = bos(); st.yanlis = { "pk:x:1": { due: T - 1, kay: "pk:x:1", m: "tur" }, "pk:x:2": { due: T + GUN, kay: "pk:x:2" }, "pk:x:3": { due: T - 5, kay: "pk:x:3" } };
  const p = O.oturumPlani(st, K, { now: T }); assert.equal(p.adimlar[0].s, "tekrar"); assert.equal(p.adimlar[0].ks.length, 2); assert.ok(!p.adimlar[0].ks.includes("pk:x:2"));
  const ke = O.oturumPlani(bos({ srs: { a: { due: T - 1 }, b: { due: T + GUN } } }), K, { now: T }); assert.deepEqual([ke.adimlar[0].tip, ke.adimlar[0].n], ["kelime", 1]);
});
test("oturum: B1 altındaki sınav öğrencisi önce temel İngilizce çalışır ve bunun nedeni yazılır", () => {
  const p = O.oturumPlani(bos({ level: "A2", plan: { sinav: "IELTS", dk: 20 } }), K, { now: T }); assert.deepEqual([p.sinav, p.hedef, p.neden.k], ["GENEL", "IELTS", "temel"]);
});
test("oturum: yarıda kalan aynı yerden sürer, bitince sıra ilerler, sonuç kaydedilir", () => {
  const st = bos(); assert.deepEqual(O.kayitOku(st), { say: {}, gecmis: [], acik: null }); assert.deepEqual(O.kayitOku({ oturum: "bozuk" }), { say: {}, gecmis: [], acik: null });
  const p = O.oturumPlani(st, K, { now: T }), acik = O.oturumAc(p, T), a = ana(acik); a.js.forEach((j, i) => { acik.c[O.adres(a, j)] = [i % 2, 1]; });
  const kopya = JSON.parse(JSON.stringify(acik)); assert.equal(O.adimSonuc(kopya, ana(kopya)).length, a.js.length, "yeniden yüklemede cevaplar durur");
  const son = O.oturumBitir({ ...O.kayitOku(st), acik }, T); assert.equal(son.acik, null); assert.equal(son.say.YDS, 1); assert.deepEqual([son.gecmis[0].n, son.gecmis[0].d], [a.js.length, Math.floor(a.js.length / 2)]);
  assert.equal(O.bugunBiten({ oturum: son }, T).length, 1); assert.equal(O.bugunBiten({ oturum: son }, T + GUN).length, 0);
  const erte = O.oturumPlani({ ...st, oturum: son }, K, { now: T + GUN }); assert.equal(erte.kod, O.SIRA.YDS[1]);
});
test("oturum: atlanan ders bitmiş sayılmaz", () => {
  const st = bos({ level: "A1", plan: null }), p = O.oturumPlani(st, K, { now: T }), a = ana(p); assert.equal(a.r, "ders"); assert.equal(O.disBitti(st, a), false);
  const son = O.oturumBitir({ ...O.kayitOku(st), acik: { ...O.oturumAc(p, T), gec: 1 } }, T); assert.equal(son.gecmis[0].a, 1);
  assert.equal(O.disBitti({ ...st, ders: { [a.id]: { n: 1 } } }, a), true); assert.deepEqual(O.disYol(a), ["grammar", { id: a.id }]);
});
test("sınavını tanı: yalnız sınav seçen yeni kullanıcıya, düzeyi yetiyorsa ve bir kez", () => {
  const yeni = (o = {}) => bos({ basla: { t: 1, tani: 1 }, ...o });
  for (const [sinav, tur] of [["YDS", 4], ["YOKDIL", 4]]) { const p = O.oturumPlani(yeni({ plan: { sinav, dk: 20, alan: "fen" } }), K, { now: T }); assert.equal(p.kod, "tani", sinav); assert.equal(p.neden.k, "tani"); assert.equal(p.adimlar.length, tur); assert.ok(p.dk <= 20); if (sinav === "YOKDIL") for (const a of p.adimlar) assert.equal(K.paket.find((d) => d.f === a.f).l.find((x) => x.id === a.id).alan, "fen"); }
  assert.notEqual(O.oturumPlani(bos({ basla: { t: 0 } }), K, { now: T }).kod, "tani", "eski kullanıcı");
  assert.notEqual(O.oturumPlani(yeni({ plan: { sinav: "GENEL", dk: 20 } }), K, { now: T }).kod, "tani", "genel İngilizce");
  assert.equal(O.oturumPlani(yeni({ level: "A2" }), K, { now: T }).neden.k, "temel", "önce temel");
  assert.notEqual(O.oturumPlani(yeni({ basla: { t: 1, tani: 0 } }), K, { now: T }).kod, "tani", "geçen kullanıcı");
});
test("sınavını tanı: sonraki oturum en çok takılınan türden kurulur, gerekçe gerçek sayıdır", () => {
  const coz = (yanlis) => { const st = bos({ basla: { t: 1, tani: 1 } }), p = O.oturumPlani(st, K, { now: T }), acik = O.oturumAc(p, T); for (const a of p.adimlar) a.js.forEach((j, i) => { const k = O.adres(a, j), ok = i < (yanlis[a.kod] || 0) ? 0 : 1; st.soru[k] = [1, ok, ok, 0, ok]; acik.c[k] = [ok, 0]; }); return { ...st, oturum: O.oturumBitir({ ...O.kayitOku(st), acik }, T) }; };
  const st = coz({ "p:yapi": 2, "p:kelime": 1 }), g = st.oturum.gecmis[0]; assert.deepEqual([g.kod, g.t["p:yapi"], g.t["p:kelime"]], ["tani", [0, 2], [1, 2]]); assert.deepEqual(st.oturum.say, {}, "sıra kaymaz");
  const p = O.oturumPlani(st, K, { now: T + GUN }); assert.equal(p.kod, "p:yapi"); assert.deepEqual(p.neden, { k: "taniSon", y: 2, n: 2 });
  const temiz = coz({}), q = O.oturumPlani(temiz, K, { now: T + GUN }); assert.ok(!Object.keys(temiz.oturum.gecmis[0].t).includes(q.kod), "önce hiç bakılmamış tür: " + q.kod); assert.equal(q.neden.k, "ilk");
});
test("cümle bölücü kısaltmada bölmez, kanıtın cümlesini bulur", () => {
  const p = "Dr. Smith left at 5 p.m. on Monday. Was it late? “It was,” said Ms. Lee. The U.S. team, i.e. three people, arrived.", l = G.cumleler(p).map(([a, b]) => p.slice(a, b).trim());
  assert.equal(l.length, 4, JSON.stringify(l)); assert.ok(l[0].startsWith("Dr. Smith") && l[0].endsWith("Monday.")); assert.deepEqual(G.kanitCumle(p, "three people"), [3]); assert.deepEqual(G.kanitCumle(p, "olmayan"), []);
});
test("gerekçe sorusunda şıkkın kendisi gizlenir", () => {
  assert.equal(G.maskele("*run out* nesne almaz", "run out"), "*…* nesne almaz"); assert.equal(G.maskele("Trunk başka kelime", "run"), "Trunk başka kelime"); assert.equal(G.maskele("either … or ister", "either / or"), "… … … ister");
});
