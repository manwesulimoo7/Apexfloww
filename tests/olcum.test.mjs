import test from "node:test";
import assert from "node:assert/strict";
import { aralik, genelOzet, turOzet, beceriler, tasima, tempo, denemeKayit } from "../src/olcum.js";
import { cevapYaz, yanlisYaz, YETER } from "../src/ogren.js";

const yaz = (s, k, ok, o = {}) => cevapYaz(s, k, ok, { zaman: 1e12, ...o });

test("ölçüm: yalnız yeni sorunun ilk denemesi sayılır; ipucu, deneme sınavı ve dikte dışarıda", () => {
  let s = {};
  s = yaz(s, "ok:a:0", true, { b: "cikarim", m: { id: "a" } });
  s = yaz(s, "ok:a:1", false, { b: "cikarim", m: { id: "a" } });
  s = yaz(s, "ok:a:1", true, { b: "cikarim", m: { id: "a" } });          // aynı soru ikinci kez: ölçüyü yükseltmez
  s = yaz(s, "ok:a:2", true, { b: "cikarim", m: { id: "a" }, ipucu: true });
  s = yaz(s, "dn:yds1:4", true); s = yaz(s, "dk:x:1.0", true);
  const g = genelOzet(s);
  assert.deepEqual([g.n, g.d, g.gn, g.gd], [2, 1, 1, 1]);
  assert.equal(s.soru["ok:a:2"][2], null);
  assert.deepEqual([s.bec.cikarim.n, s.bec.cikarim.d], [2, 1]);
});

test("ölçüm: YÖKDİL'de yalnız seçili alanın soruları, başka sınavın aynı adlı türü karışmaz", () => {
  let s = {};
  for (const k of ["pk:yokdil-kelime_fen-01:0", "pk:yokdil-kelime_saglik-01:0", "pk:yds-kelime-01:0", "pk:yokdil-kelime_fen-02:1"]) s = yaz(s, k, true);
  assert.equal(turOzet(s, "YOKDIL", "kelime", "fen").n, 2);
  assert.equal(turOzet(s, "YOKDIL", "kelime", null).n, 3);
  assert.equal(turOzet(s, "YDS", "kelime", null).n, 1);
});

test("ölçüm: yeterli verisi olan beceri önde ve en zayıfı üstte; sekizden az soruda hüküm yok", () => {
  let s = {};
  const coz = (b, n, d) => { for (let i = 0; i < n; i++) s = yaz(s, `ok:${b}:${i}`, i < d, { b, m: { id: b } }); };
  coz("ana-fikir", YETER, 7); coz("ayrinti", YETER, 3); coz("tutum", YETER - 1, 0); coz("l-ayrinti", 3, 3); coz("ders:x", 9, 9); coz("yds-kelime", 8, 4);
  const l = beceriler(s, "okuma");
  assert.deepEqual(l.map((x) => x.b), ["ayrinti", "ana-fikir", "tutum"]);
  assert.equal(l[2].yeter, false);
  assert.deepEqual(beceriler(s, "dinleme").map((x) => x.b), ["l-ayrinti"]);
  assert.deepEqual(beceriler(s, "ders").map((x) => x.b), ["ders:x"]);
  assert.deepEqual(beceriler(s, "cumle").map((x) => x.b), ["yds-kelime"]);
});

test("ölçüm: belirsizlik payı sonucu içine alır ve soru arttıkça daralır", () => {
  assert.equal(aralik(0, 0), null);
  for (const [d, n] of [[0, 8], [8, 8], [5, 8], [50, 80], [1, 3]]) { const [a, b] = aralik(d, n), p = (100 * d) / n; assert.ok(a <= p + 0.5 && b >= p - 0.5 && a >= 0 && b <= 100, `${d}/${n}: ${a}-${b}`); }
  const dar = (d, n) => { const [a, b] = aralik(d, n); return b - a; };
  assert.ok(dar(50, 80) < dar(5, 8));
});

test("ölçüm: yanlıştan sonra başka metindeki yeni soru ayrıca sayılır", () => {
  let s = yaz({}, "ok:a:0", false, { b: "cikarim", m: { id: "a" } });
  s = yanlisYaz(s, { k: "ok:a:0", b: "cikarim", m: { id: "a" }, q: "x" }, 1e12);
  s = yaz(s, "ok:a:1", true, { b: "cikarim", m: { id: "a" } });          // aynı metin: taşıma değil
  assert.deepEqual(tasima(s), { n: 0, d: 0 });
  s = yaz(s, "ok:b:0", true, { b: "cikarim", m: { id: "b" } });
  assert.deepEqual(tasima(s), { n: 1, d: 1 });
});

test("ölçüm: tempo yalnız okuma ve cümle sorularından, en az sekiz soruyla", () => {
  let s = {};
  for (let i = 0; i < 7; i++) s = yaz(s, `pk:yds-kelime-01:${i}`, true, { b: "yds-kelime", m: { id: "p" }, sn: 60 });
  s = yaz(s, "dl:x:0", true, { b: "l-ayrinti", m: { id: "x" }, sn: 200 });
  assert.equal(tempo(s), null);
  s = yaz(s, "ok:a:0", true, { b: "ayrinti", m: { id: "a" }, sn: 140 });
  assert.deepEqual(tempo(s), { n: 8, sn: 70 });
});

test("ölçüm: denemede yalnız süreli ilk çözüm ölçü sayılır", () => {
  const l = denemeKayit({ deneme: { runs: [{ id: "a", kip: "sinav", no: 1 }, { id: "a", kip: "sinav", no: 2 }, { id: "b", kip: "calisma", no: 1 }] } });
  assert.deepEqual(l.map((x) => x.ilk), [false, false, true]);
  assert.deepEqual(denemeKayit({}), []);
});
