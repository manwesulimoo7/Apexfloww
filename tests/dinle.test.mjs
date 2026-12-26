/* Dinleme: beceri okumadan ayrı ölçülür, parça bölünmez, kanıtın geçtiği cümle bulunur, iki kadın sesi ayrılır */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as O from "../src/oturum.js";
import * as G from "../src/ogren.js";
import { pickVoice } from "../src/lib.js";

const T = new Date(2026, 11, 28, 12).getTime();
const parca = (id, lv, n, b, sinav = ["IELTS"]) => ({ id, lv, konu: "egitim", ad: id, tr: id, tip: "konusma", n, q: b.length, b, gv: ["secme"], sinav });
const K = { paket: [], okuma: [], ders: [], yazma: [], dinleme: [
  parca("uzun", "B2", 380, ["tutum", "ayrinti", "tutum", "cikarim", "ayrinti", "sayi-ad", "ayrinti", "ayrinti"]),
  parca("kisa", "B2", 120, ["tutum", "ayrinti", "ayrinti"]), parca("genel", "B2", 110, ["sayi-ad", "ayrinti", "ayrinti"], []), parca("kolay", "A1", 90, ["ayrinti", "ayrinti", "sayi-ad"]) ] };
const st = (o = {}) => ({ level: "B2", plan: { sinav: "IELTS", dk: 20 }, soru: {}, bec: {}, yanlis: {}, srs: {}, done: {}, taslak: {}, ders: {}, oturum: { say: { IELTS: 1 }, gecmis: [], acik: null }, ...o });
const ana = (p) => p.adimlar.find((x) => x.s === "ana");

test("dinleme oturumunda parçanın bütün soruları birlikte sorulur, uygulama kısa bir parçadır", () => {
  const p = O.oturumPlani(st(), K, { now: T }), a = ana(p); assert.deepEqual([p.kod, a.r, a.id, a.js.length, a.yedek], ["l", "dinleme", "uzun", 8, undefined]);
  const u = p.adimlar.find((x) => x.s === "uyg"); assert.deepEqual([u.r, u.id, u.js.length], ["dinleme", "kisa", 3]); assert.equal(O.adres(a, 2), "dl:uzun:2");
});
test("dinlemede yanlış yapılan beceri okumayı değil dinlemeyi öne getirir", () => {
  const z = { n: 8, d: 3, gn: 0, gd: 0, tn: 0, td: 0, sn: 80, son: "00100110" }, p = O.oturumPlani(st({ bec: { "l-sayi-ad": z }, oturum: null }), K, { now: T });
  assert.deepEqual([p.kod, p.neden.k, p.neden.b], ["l", "zayif", "l-sayi-ad"]); assert.ok(K.dinleme.find((m) => m.id === ana(p).id).b.includes("sayi-ad"));
});
test("dinlemedeki cevap okuma becerisinin sayısını değiştirmez; benzer soru yine de bulunur", () => {
  const s = G.cevapYaz({}, "dl:uzun:0", false, { b: G.dinBec("tutum"), m: { id: "uzun" } }); assert.equal(s.bec["l-tutum"].n, 1); assert.equal(s.bec.tutum, undefined);
  assert.equal(G.yalinBec("l-tutum"), "tutum"); assert.equal(G.yalinBec("tutum"), "tutum"); assert.equal(G.benzerSoru(K.dinleme, s, { b: "l-tutum", id: "uzun", lv: "B2", on: "dl" }).id, "kisa");
  const okuyarak = G.cevapYaz({}, "dl:uzun:1", true, { b: "l-ayrinti", ipucu: true }); assert.deepEqual(okuyarak.bec || {}, {}, "metni okuyarak çözülen soru ölçüme girmez");
});
test("bir sorunun sesteki anı: yalnız kanıtın geçtiği cümle", () => {
  const ses = [["Ruth", "Welcome. The first building is the old school. It closed in 1962."], ["Tom", "Thanks!"]];
  assert.deepEqual(G.kanitSoz(ses, [[0, "the old school"]]), [[0, "The first building is the old school."]]); assert.deepEqual(G.kanitSoz(ses, [[0, "olmayan"], [1, "Thanks"]]), [[0, ses[0][1]], [1, "Thanks!"]]); assert.deepEqual(G.kanitSoz(ses, null), []);
});
test("iki kadın konuşana iki ayrı ses; ikincisi yoksa aynı ses kalır", () => {
  const v = [{ name: "Microsoft Aria Online (Natural)", lang: "en-US" }, { name: "Samantha", lang: "en-US" }, { name: "Microsoft Guy Online (Natural)", lang: "en-US" }];
  assert.notEqual(pickVoice(v, "en-US", "f1").name, pickVoice(v, "en-US", "f2").name); assert.equal(pickVoice(v, "en-US", "m1").name, "Microsoft Guy Online (Natural)");
  assert.equal(pickVoice(v.slice(0, 1).concat(v[2]), "en-US", "f2").name, "Microsoft Aria Online (Natural)");
});
