/* Konuşma: sınav adımları, örnek cevaplar, öz değerlendirme, karşılıklı konuşma sahneleri */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "../src/konusma.js";
import { oturumPlani, oturumAc, disBitti, disYol } from "../src/oturum.js";
import { gunNo } from "../src/ogren.js";

const T = new Date(2026, 11, 28, 12).getTime(), cevap = [["c", "Yes."], ["n", "Because it is quiet."]];
const depo = (s) => ({ ...s, o1: s.p1.map((b) => b.qs.map(() => cevap)), o2: [["1", "It was in May."]], of: cevap, o3: s.p3.map(() => cevap) });
const sahne = { id: "x", lv: "A1", ki: "Sam", v: "m", ad: ["Kafede", "At a café"], t: [["a", "Hello!", "Merhaba!"], ["b", ["Çay iste.", "Ask for tea."], ["A tea, please.", "Can I have a tea?"], [["tea"], ["please", "can i"]]], ["a", "Here you are.", "Buyurun."]] };

test("konuşma: depodaki set gömülünün üstüne biner, gömülü set kaybolmaz", () => {
  const ilk = C.GOMULU.ielts[0], l = C.birlestir(C.GOMULU.ielts, [{ id: ilk.id, w: [["x", "y"]] }, { id: "yeni", p1: [] }, null, {}]);
  assert.equal(l.length, C.GOMULU.ielts.length + 1); assert.deepEqual(l[0].w, [["x", "y"]]); assert.equal(l[0].p2, ilk.p2); assert.equal(C.birlestir(C.GOMULU.tekrar, null).length, C.GOMULU.tekrar.length);
});
test("konuşma: adımlar sınavın biçimini izler; örnek cevap varsa her adıma bağlanır", () => {
  for (const s of C.GOMULU.ielts) {
    const a = C.adimlar("full", s); assert.deepEqual(a.map((x) => x.part), [1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 3, 3, 3], s.id); assert.ok(a.every((x) => x.q && x.say && x.limit > 0));
    assert.ok(a.every((x) => !x.or), "gömülü sette örnek cevap yok"); assert.ok(C.adimlar("full", depo(s)).every((x) => x.or && x.or.length), "her soruda örnek");
    const [k] = C.adimlar("part2", s); assert.equal(k.prep, 60); assert.equal(k.limit, 120); assert.equal(C.kontrolListe(k).length, 4);
  }
  for (const s of C.GOMULU.mulakat) { const a = C.adimlar("interview", s); assert.equal(a.length, 4); assert.ok(a.every((x) => x.limit === 45)); assert.ok(a[0].say.startsWith(s.intro)); }
  assert.equal(C.ornekVar(C.GOMULU.ielts[0]), false); assert.equal(C.ornekVar(depo(C.GOMULU.ielts[0])), true);
});
test("öz değerlendirme: en çok atlanan parça yalnız işaretlenen cevaplardan bulunur", () => {
  const a = [{ tur: "p1" }, { tur: "p1" }, { tur: "p3" }];
  assert.equal(C.eksikParca(a, {}), null, "hiç işaret yoksa öneri yok");
  assert.equal(C.eksikParca(a, { 0: ["dogrudan", "neden", "ayrinti"] }), null, "eksik yoksa öneri yok");
  assert.deepEqual(C.eksikParca(a, { 0: ["dogrudan"], 1: ["dogrudan", "neden"], 2: ["dogrudan", "neden", "ornek", "oteki"] }), ["ayrinti", 2, 2]);
  assert.equal(C.enZayif({ akis: 2, kelime: 1, dil: 0 }), null, "dördü de seçilmeden sonuç yok"); assert.equal(C.enZayif({ akis: 2, kelime: 1, dil: 0, ses: 2 }), "dil"); assert.equal(C.enZayif({ akis: 2, kelime: 2, dil: 2, ses: 2 }), null);
  assert.equal(C.yeterli("part2", 12), false); assert.equal(C.yeterli("part2", 75), true); assert.equal(C.yeterli("repeat", 1), false);
});
test("duyulan parça: kısaltma, büyük harf ve noktalama fark etmez; kelime ortasından eşleşmez", () => {
  assert.deepEqual(C.duyulan([["i'd like", "can i have"], ["tea"]], ["I’d like a TEA, please."]), [["i'd like", true], ["tea", true]]);
  assert.deepEqual(C.duyulan([["tea"]], ["The teacher is here."]), [["tea", false]]); assert.deepEqual(C.duyulan([["single"]], []), [["single", false]]);
});
test("sahne: rol değişince sözler karşılıklı yer değiştirir", () => {
  const r = C.rolDegis(sahne); assert.deepEqual(r.t.map((x) => x[0]), ["b", "a", "b"]); assert.deepEqual(r.t[0][1], ["Merhaba!", "Merhaba!"]); assert.deepEqual(r.t[0][2], ["Hello!"]); assert.equal(r.t[1][1], "A tea, please."); assert.equal(sahne.t[0][0], "a", "asıl sahne değişmez");
  assert.equal(C.okunur("Shall we go … ?"), "Shall we go?");
});
test("sahne kaydı: tekrar yalnız takılınan sözleri siler, rol değişimi puanı değiştirmez", () => {
  let S = C.sahneYaz({}, "x", { 1: 2, 3: 1, 5: 0 }, {}, T); assert.deepEqual(S.x, { n: 1, r: 1, t: 3, m: [3, 5], g: gunNo(T) });
  S = C.sahneYaz(S, "x", { 3: 2, 5: 1 }, { tekrar: 1 }, T); assert.deepEqual([S.x.m, S.x.r, S.x.n], [[5], 1, 2]);
  S = C.sahneYaz(S, "x", { 0: 0, 2: 2 }, { ters: 1 }, T); assert.deepEqual([S.x.m, S.x.r, S.x.y], [[5], 1, 1]);
});
test("sıradaki sahne: düzeye en yakın yeni sahne, sonra en eski oynanan", () => {
  const l = ["A1", "A1", "A2", "B1", "B2"].map((lv, i) => ({ id: "s" + i, lv }));
  assert.equal(C.siradakiSahne(l, {}, "A2").id, "s2"); assert.equal(C.siradakiSahne(l, {}, "A1").id, "s0"); assert.equal(C.siradakiSahne(l, { sahne: { s2: { n: 1 } } }, "A2").id, "s0");
  const S = Object.fromEntries(l.map((x, i) => [x.id, { n: 1, g: 10 - i }])); assert.equal(C.siradakiSahne(l, { sahne: S }, "A2", { yeni: true }), null); assert.equal(C.siradakiSahne(l, { sahne: S }, "A2").id, "s4"); assert.equal(C.siradakiSahne([], {}, "A2"), null);
});
test("günün oturumu: genel İngilizcede konuşma günü sahne getirir, sahne oynanınca adım biter", () => {
  const K = { paket: [], okuma: [], ders: [{ id: "d1", lv: "A2", ad: "L", tr: "D", q: 8 }], dinleme: [], yazma: [], konusma: ["A1", "A2"].map((lv, i) => ({ id: "s" + i, lv, ad: ["S", "S"], n: 5 })) };
  const st = { level: "A2", plan: { sinav: "GENEL", dk: 20 }, soru: {}, yanlis: {}, srs: {}, done: {}, taslak: {}, ders: {}, oturum: { say: { GENEL: 5 }, gecmis: [], acik: null } };
  const p = oturumPlani(st, K, { now: T }), a = p.adimlar.find((x) => x.s === "ana"); assert.deepEqual([a.r, a.id], ["sahne", "s1"]); assert.deepEqual(disYol(a), ["sahne", { id: "s1" }]); assert.ok(oturumAc(p, T));
  assert.equal(disBitti(st, a), false); assert.equal(disBitti({ ...st, sahne: { s1: { n: 1 } } }, a), true);
});
