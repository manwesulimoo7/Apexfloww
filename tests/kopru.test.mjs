/* Kelime dosyaları ve kitaptan sınava köprü: bekleyen kelimeler, boşluklu cümle, üç görevin sayımı, planlayıcıdaki yeri */
import { test } from "node:test";
import assert from "node:assert/strict";
import { bekleyenler, kopruSoru, kitaptanMi, tekTirnak } from "../src/kopru.js";
import { kelimeHali, karisik, bosluk3, cevapYaz, gunNo, dogruMu } from "../src/ogren.js";
import * as O from "../src/oturum.js";

const T = new Date(2026, 11, 28, 12).getTime(), G = gunNo(T), KART = { a: { id: "a", w: "observe" }, b: { id: "b", w: "conduct" }, c: { id: "c", w: "harbour" } };
const kopru = { kume: new Set(["observe", "conduct"]), bul: (id) => KART[id] };

test("köprü: yalnız kitapta, bugün ya da dün yakalanan ve cümlesi olan kelime bekler", () => {
  const b = (src, g) => ({ ex: "x", src, g });
  assert.deepEqual(bekleyenler({ baglam: { a: b("gurur", G - 1), b: b("alice", G), c: b("alice", G) } }, kopru, G).map((x) => x.id), ["b", "a"], "en yeni önce; cümlesi olmayan yok");
  assert.equal(bekleyenler({ baglam: { a: b("gurur", G - 2) } }, kopru, G).length, 0, "iki gün geçti");
  assert.equal(bekleyenler({ baglam: { a: b("ok:metin", G) } }, kopru, G).length, 0, "kendi metnimizden");
  assert.equal(bekleyenler({ baglam: { a: b("gurur", G) }, kopru: { a: G } }, kopru, G).length, 0, "görüldü");
  assert.equal(bekleyenler({ baglam: { a: { ex: "x", src: "gurur" } } }, kopru, G).length, 0, "eski kayıtta gün yok");
  assert.deepEqual(bekleyenler({ baglam: { a: b("gurur", G) } }, null, G), []); assert.ok(kitaptanMi("gurur") && !kitaptanMi("kd:kanit-1") && !kitaptanMi(undefined));
});
test("köprü: kelimenin yarısı yazılı; kalanı da tamamı da kabul edilir", () => {
  const c = "The survey was conducted in twelve cities.", q = kopruSoru({ c, b: [15, 24] });
  assert.equal(q.q, "The survey was cond____ in twelve cities."); assert.deepEqual(q.a, ["conducted", "ucted"]);
  for (const v of ["ucted", "conducted", " Conducted "]) assert.ok(dogruMu(q, v), v); for (const v of ["ucting", "cond", ""]) assert.ok(!dogruMu(q, v), v);
});
test("köprü: konuşmadan kesilen cümlede tek kalan tırnak atılır, çift tırnak kalır", () => {
  assert.equal(tekTirnak("“No; it would have been strange."), "No; it would have been strange."); assert.equal(tekTirnak("He left at once.”"), "He left at once.");
  assert.equal(tekTirnak("“No,” he said."), "“No,” he said."); assert.equal(tekTirnak('"No; not yet.'), "No; not yet."); assert.equal(tekTirnak("Plain."), "Plain.");
});
test("boşluk bitişik harfinden ve noktalamadan ayrılmaz", () => {
  assert.deepEqual(bosluk3("The survey was cond____ in May."), [["The survey was ", "cond", ""], [" in May.", null, ""]]);
  assert.deepEqual(bosluk3("Left ____, it grows ____."), [["Left ", "", ","], [" it grows ", "", "."], ["", null, ""]]);
  assert.deepEqual(bosluk3("Its ____ (treat) failed."), [["Its ", "", ""], [" (treat) failed.", null, ""]]);
});
test("kelime dosyası: üç görev de ilk değil son cevaba göre sayılır; aynı kelime art arda sorulmaz", () => {
  let s = { soru: {} }; for (const [j, ok] of [[0, 1], [1, 0], [2, 1], [4, 1]]) s = cevapYaz(s, "kd:x-1:" + j, !!ok, {});
  assert.deepEqual([0, 1, 2].map((i) => kelimeHali(s, "x-1", i)), [{ d: 2, g: 3 }, { d: 1, g: 1 }, { d: 0, g: 0 }]);
  s = cevapYaz(s, "kd:x-1:1", true, {}); assert.deepEqual(kelimeHali(s, "x-1", 0), { d: 3, g: 3 });
  assert.deepEqual(karisik([0, 1, 2, 3, 4, 5, 6, 7, 8]), [0, 3, 6, 1, 4, 7, 2, 5, 8]); assert.deepEqual(karisik([2, 3, 5]), [3, 2, 5]);
});
test("oturum: sıra kelime dosyasına gelince üçlü ana iş olur, yakalanan kelime o günün tekrarının yerine geçer", () => {
  const dosya = [{ f: "kanit", l: ["B1", "B2", "C1"].map((lv, i) => ({ id: "kanit-" + (i + 1), lv, w: ["x", "y", "z"], tr: ["x", "y", "z"], q: 9, b: Array(9).fill("esdizim") })) }];
  const K = { paket: [{ f: "yds-kelime", sinav: "YDS", l: [{ id: "k1", lv: "B2", q: 8 }] }], okuma: [], ders: [], dinleme: [], yazma: [], dosya, kopru };
  const st = { level: "B2", plan: { sinav: "YDS", dk: 20 }, soru: {}, yanlis: {}, done: {}, taslak: {}, ders: {}, srs: { b: { due: T - 5 }, a: { due: T - 5 }, c: { due: T - 5 }, d: { due: T - 5 }, e: { due: T - 5 } }, oturum: { say: { YDS: O.SIRA.YDS.indexOf("w") }, gecmis: [], acik: null } };
  const p = O.oturumPlani(st, K, { now: T }), ana = p.adimlar.find((x) => x.s === "ana"); assert.equal(p.kod, "w"); assert.equal(ana.id, "kanit-2", "düzeyine uygun üçlü"); assert.equal(ana.js.length, 9); assert.ok(p.dk <= 26, p.dk);
  const p2 = O.oturumPlani({ ...st, baglam: { a: { ex: "x", src: "gurur", g: G } } }, K, { now: T }); assert.deepEqual(p2.adimlar.filter((x) => x.s === "kopru").map((x) => x.ids), [["a"]]); assert.ok(!p2.adimlar.some((x) => x.tip === "kelime"));
});
