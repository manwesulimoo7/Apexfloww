/* Yazma Stüdyosu'nun cihazda çalışan denetimi: kalıp hataları, görselin sayıları, iki taslağın farkı.
   Bütün örnek cevaplar üzerindeki yanlış alarm taraması içerik deposundadır (araclar/icerik/denetim.mjs). */
import test from "node:test";
import assert from "node:assert/strict";
import { olc, kontrol, sayiDenet, genelBakis, fark, farkSay, kelimeler } from "../src/yazi.js";

const CIFT = [
  ["Although it was late, but we stayed.", "Although it was late, we stayed."],
  ["Because he was ill, so he left.", "He was ill, so he left."],
  ["According to me, cities should ban cars.", "In my opinion, cities should ban cars."],
  ["I am agree with this idea.", "I agree with this idea."],
  ["We discussed about the plan.", "We discussed the plan."],
  ["She gave me many informations.", "She gave me a lot of information."],
  ["He can to swim.", "He can swim."],
  ["I didn't went there.", "I didn't go there."],
  ["It depends to the weather.", "It depends on the weather."],
  ["People is happy here.", "People are happy here."],
  ["Every students must register.", "Every student must register."],
  ["One of the biggest problem is noise.", "One of the biggest problems is noise."],
  ["The most of people like music.", "Most people like music."],
  ["The number of tourist rose.", "The number of tourists rose."],
  ["It was overtaked by Ashford.", "It was overtaken by Ashford."],
  ["They failed to produced a result.", "They failed to produce a result."],
  ["If it will rain, we will stay.", "If it rains, we will stay."],
  ["I look forward to hear from you.", "I look forward to hearing from you."],
  ["The price increased with 10 percent.", "The price increased by 10 percent."],
  ["There was a increase in sales.", "There was an increase in sales."],
];
test("sık yapılan kalıp hataları yakalanır, doğrusunda uyarı çıkmaz", () => {
  for (const [y, d] of CIFT) { assert.ok(kontrol(y).length > 0, "yakalanmadı: " + y); assert.deepEqual(kontrol(d).map((x) => x.id), [], "yanlış alarm: " + d); }
});
test("doğru ama kurala benzeyen cümlelerde uyarı çıkmaz", () => {
  for (const d of ["We made the most of the time we had.", "According to my teacher, the exam is easy.", "The seed grew quickly.", "Our research was discussed at length.", "He has lived here since 2015.", "What it depends on is the price.", "She is one of the most useful people here.", "They used to read a lot."]) assert.deepEqual(kontrol(d).map((x) => x.id), [], d);
});
test("resmî yazıda kısaltma ayrıca söylenir, gündelik yazıda söylenmez", () => {
  assert.ok(kontrol("It doesn't matter.", { resmi: true }).some((x) => x.id === "kisaltma")); assert.equal(kontrol("It doesn't matter.").length, 0);
});
test("bulunan yer metnin içindeki gerçek yeridir", () => {
  const m = "First line.\nAccording to me this is good."; const [x] = kontrol(m); assert.equal(x.soz[0], "According to me"); assert.equal(m.slice(...x.yer[0]), "According to me");
});

const G = { tip: "cizgi", ad: "Tourists, 2010–2018", birim: "millions of tourists", x: ["2010", "2014", "2018"], s: [["Ashford", [1.2, 1.9, 2.6]], ["Belport", [2.4, 2.1, 2.2]]] };
test("görselde olmayan sayı bildirilir; değer, fark, toplam ve yıl bildirilmez", () => {
  assert.deepEqual(sayiDenet("In 2010 Belport had 2.4 million, 1.2 million more than Ashford. Together they had 3.6 million.", G), []);
  assert.deepEqual(sayiDenet("Ashford reached 7 million in 2018.", G), ["7"]);
  assert.deepEqual(sayiDenet("Ashford received 2,600,000 visitors.", G), []);
  assert.deepEqual(sayiDenet("The two cities changed in 3 steps.", G), [], "birimsiz küçük sayı sayım olabilir");
  assert.deepEqual(sayiDenet("Anything 99", null), []);
});
test("genel görünüm cümlesi bulunur", () => { assert.ok(genelBakis("Overall, sales rose.")); assert.ok(!genelBakis("Sales rose in every city.")); });

test("sayım: kelime, cümle, paragraf ve bağlaç", () => {
  const o = olc("The city grew. However, prices rose, for example in the centre.\n\nAs a result, many people left e.g. for the suburbs.");
  assert.equal(o.c, 3); assert.equal(o.p, 2); assert.deepEqual(o.bag.sort(), ["as a result", "for example", "however"]);
  assert.equal(kelimeler("It's a well-known 2.5 km road.").length, 6); assert.equal(olc("").k, 0);
});
test("iki taslağın farkı birleşince ikinci taslağı verir", () => {
  const a = "I goed to school yesterday.\n\nIt was good.", b = "I went to school yesterday.\n\nIt was very good.", f = fark(a, b);
  const kur = (atla) => f.filter((x) => x[0] !== atla).map((x) => x[1]).join(" ").replace(/\s+/g, " "); assert.equal(kur("-"), b.replace(/\s+/g, " ")); assert.equal(kur("+"), a.replace(/\s+/g, " "));
  assert.deepEqual(farkSay(f), { ek: 2, cik: 1 }); assert.equal(fark(a, a).length, 1);
});
