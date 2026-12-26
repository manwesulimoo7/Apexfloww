/* Kitaplık, sözlük, cümle bankası, denemeler ve program: ekranın arkasındaki saf mantık */
import test from "node:test";
import assert from "node:assert/strict";
import * as K from "../src/kaynak.js";
import * as S from "../src/sinav.js";
import * as P from "../src/plan.js";
import * as Q from "../src/soru.js";
import { STRINGS } from "../src/i18n.js";
import { MODULE_INFO, VOCAB } from "../src/catalog.js";
import { COVER } from "../src/theme.js";

const SATIR = [
  "go\tgitmek\t1", "went\t>go", "leave\tayrılmak, bırakmak\t1", "left\tsol\t1", "find\tbulmak\t1", "take\talmak\t1", "care\tbakım, özen\t2", "take care of\tilgilenmek, bakmak\tb",
  "splendid\tgörkemli, harika\t4", "bridge\tköprü\t2", "decision\tkarar\t3", "decide\tkarar vermek\t2", "dogged\tkararlı, azimli\tf", "child\tçocuk\t1", "children\t>child", "at least\ten azından\t2", "least\ten az\t2", "ship\tgemi\t2", "abandon\tterk etmek\t4", "abandon ship\tgemiyi terk etmek\tf",
];
const d = K.parseDict(SATIR.join("\n"));

test("sözlük: çekimli biçim köküne gider, olası bütün kökler gelir", () => {
  assert.equal(d.list.length, SATIR.length - 2);
  assert.equal(K.find(d, "went").w, "go"); assert.equal(K.find(d, "children").w, "child"); assert.equal(K.find(d, "Bridges").w, "bridge");
  assert.equal(K.find(d, "ship's").w, "ship"); assert.equal(K.find(d, "ship’s").w, "ship", "kıvrık kesme");
  assert.deepEqual(K.findAll(d, "left").map((e) => e.w), ["left", "leave"], "sol ve ayrıldı"); assert.equal(K.find(d, "zzz"), null);
  assert.equal(K.find(d, "splendid").sure, true); assert.equal(K.find(d, "dogged").sure, false, "tahmini düzey işaretli");
});
test("sözlük: dokunulan kelime bir kalıbın parçasıysa en uzun kalıp bulunur", () => {
  assert.equal(K.findPhrase(d, ["She", "takes", "care", "of", "him"], 2).w, "take care of");
  assert.equal(K.findPhrase(d, ["at", "least", "two"], 0).w, "at least"); assert.equal(K.findPhrase(d, ["a", "bridge"], 1), null);
});
test("sözlük: tireli eski yazım bütün olarak bulunur, lehçe -in' biçimi -ing sayılır", () => {
  const e = K.parseDict("today\tbugün\t1\ngood-natured\tiyi huylu\tf\ntea time\tçay saati\t3\ngo\tgitmek\t1\nday\tgün\t1");
  const bak = (t, w) => { const i = t.indexOf(w), r = K.tireli(e, t, i, i + w.length); return r && [r.w, r.list[0].w, t.slice(r.s, r.e)]; };
  assert.deepEqual(bak("I go to-day.", "day"), ["to-day", "today", "to-day"]); assert.deepEqual(bak("a good-natured man", "good"), ["good-natured", "good-natured", "good-natured"]);
  assert.deepEqual(bak("at tea-time", "tea")[1], "tea time"); assert.equal(bak("a blue-green sea", "blue"), null); assert.equal(bak("the day came", "day"), null);
  assert.equal(K.find(e, "goin").w, "go");
});
test("sözlük araması: İngilizce tam eşleşme önde, Türkçe karşılık da aranır", () => {
  assert.deepEqual(K.search(d, "abandon").en.map((e) => e.w), ["abandon", "abandon ship"]);
  assert.equal(K.search(d, "karar").tr[0].w, "decision"); assert.ok(K.search(d, "karar").tr.some((e) => e.w === "decide"));
  assert.equal(K.search(d, "went").en[0].w, "go"); assert.deepEqual(K.search(d, "  "), { en: [], tr: [] });
  assert.equal(K.search(d, "İLGİLENMEK").tr[0].w, "take care of", "Türkçe büyük harf");
});
test("metin: dokunulan yerin kelimesi ve cümlesi", () => {
  const p = "Mr. Morris came in. \"Look at that splendid bridge!\" he said. Nobody answered.";
  const x = K.wordAt(p, p.indexOf("splendid") + 3);
  assert.equal(x.w, "splendid"); assert.equal(p.slice(x.s, x.e), "splendid"); assert.equal(x.words[x.at], "splendid");
  assert.ok(x.sentence.includes("splendid bridge") && !x.sentence.includes("Morris") && !x.sentence.includes("Nobody"), x.sentence);
  assert.equal(K.wordAt(p, 5).sentence, "Mr. Morris came in.", "Mr. cümleyi bölmez"); assert.equal(K.wordAt("... !", 1), null);
});
test("düzey gözlüğü: düzeyin üstündekiler işaretlenir, bilinmeyen özel adlar işaretlenmez", () => {
  const p = "The splendid ship went to Bistritz.", s = K.hardSpans(d, p, 2, new Map()).map(([a, b]) => p.slice(a, b));
  assert.deepEqual(s, ["The", "splendid", "to"].filter((w) => s.includes(w))); assert.ok(s.includes("splendid")); assert.ok(!s.includes("ship") && !s.includes("went") && !s.includes("Bistritz"));
  assert.ok(!K.hardSpans(d, "A splendid ship.", 3, new Map()).some(([a]) => a === 2), "kendi düzeyindeki kelime çizilmez");
});
test("bölümden öğrenilecek kelimeler: düzeyin bir iki üstü, cümlesiyle, destedekiler hariç", () => {
  const ps = ["The splendid ship left. A splendid decision was made.", "They abandon the ship."];
  const w = K.chapterWords(d, ps, 2, (x) => x === "abandon", 12);
  assert.deepEqual(w.map((x) => x.w), ["splendid", "decision"]); assert.equal(w[0].ex, "The splendid ship left."); assert.equal(w[0].n, 2);
});
test("kaynak: asıl adres düşerse yedekten iner, bozuk dosya saklanmaz, sürüm adrese eklenir", async () => {
  const git = []; let bozuk = true;
  globalThis.fetch = async (u) => {
    git.push(u); if (u.startsWith(K.KAYNAK_URLS[0])) return { ok: false, status: 503 };
    if (u.includes("bilgi.json")) return { ok: true, json: async () => ({ v: 7 }) };
    return { ok: true, text: async () => (bozuk ? "<html>" : '{"d":[1]}') };
  };
  await assert.rejects(K.loadExams()); bozuk = false;
  assert.deepEqual(await K.loadExams(), { d: [1] }, "hatadan sonra yeniden denenir");
  assert.ok(git.at(-1).startsWith(K.KAYNAK_URLS[1])); assert.ok(git.at(-1).endsWith("deneme/dizin.json?v=7"));
});

const YDS = { puan: 1.25, b: [{ ad: "Kelime", en: "Vocabulary" }, { ad: "Dil", en: "Grammar" }], s: [{ b: 0, q: "a", o: ["x", "y"], a: 1 }, { b: 0, q: "b", o: ["x", "y"], a: 0 }, { b: 1, q: "c", o: ["x", "y"], a: 0 }] };
const IELTS = { bolum: [{ ad: "Part 1", g: [{ tur: "fill", s: [{ q: "…", a: ["9.30", "half past nine"] }, { q: "…", a: ["the museum"] }] }, { tur: "tfng", s: [{ q: "…", a: "NOT GIVEN" }] }] }, { ad: "Part 2", g: [{ tur: "mcq", s: [{ q: "…", o: ["a", "b", "c"], a: 2 }] }] }] };
test("deneme puanı: doğru, yanlış, boş ve bölüm dökümü", () => {
  const r = S.scoreExam(YDS, { 0: 1, 1: 1 });
  assert.deepEqual([r.d, r.y, r.bos, r.n, r.puan], [1, 1, 1, 3, 1.25]); assert.deepEqual(r.bol, [{ d: 1, n: 2 }, { d: 0, n: 1 }]);
  assert.equal(S.scoreExam(YDS, { 0: 1, 1: 0, 2: 0 }).puan, 3.75); assert.equal(S.scoreExam(IELTS, {}).bos, 4);
  assert.deepEqual(S.flatQs(IELTS).map((q) => [q.no, q.bol, q.tur]), [[0, 0, "fill"], [1, 0, "fill"], [2, 0, "tfng"], [3, 1, "mcq"]]);
});
test("boşluk doldurma: büyük harf, artikel ve yazım çeşidi kabul, yanlış kelime değil", () => {
  const [saat, muze, tf, mc] = S.flatQs(IELTS);
  for (const v of ["9.30", "Half Past Nine", " half past nine. "]) assert.ok(S.isRight(saat, v), v);
  for (const v of ["museum", "The Museum", "a museum"]) assert.ok(S.isRight(muze, v), v);
  for (const v of ["museums", "", null, "9.03"]) assert.ok(!S.isRight(muze, v) && !S.isRight(saat, v), String(v));
  assert.ok(S.isRight(tf, "NOT GIVEN") && !S.isRight(tf, "FALSE")); assert.ok(S.isRight(mc, 2) && !S.isRight(mc, 0));
});
test("düzey ve bant sınırları resmî eşiklere uyar", () => {
  assert.deepEqual([100, 90, 89.75, 80, 70, 60, 50, 48.75].map(S.ydsDuzey), ["A", "A", "B", "B", "C", "D", "E", ""]);
  assert.equal(S.ieltsBant("listening", 16)[1], 5); assert.equal(S.ieltsBant("reading", 15)[1], 5); assert.equal(S.ieltsBant("reading", 34)[1], 7); assert.equal(S.ieltsBant("reading", 40)[1], 8); assert.equal(S.ieltsBant("listening", 15), null);
});

test("program: her gün oturumla başlar, süreye uyar, sınavda olmayan iş zorunlu değildir", () => {
  for (const sinav of ["YDS", "YOKDIL", "IELTS", "TOEFL", "GENEL"]) for (const dk of P.DAKIKA) for (let g = 0; g < 7; g++) {
    const l = P.gunIsleri({ sinav, dk }, new Date(2026, 11, 28 + g)), top = l.reduce((a, k) => a + P.isDk(k), 0), deneme = g === 5 && dk >= 60 && sinav !== "GENEL";
    assert.equal(new Set(l).size, l.length); assert.equal(l[0], deneme && dk < 90 ? "deneme" : "oturum"); assert.equal(l.includes("deneme"), deneme); assert.ok(top <= dk * 1.12 && top >= dk * 0.7, `${sinav} ${dk} dk, gün ${g}: ${top}`);
    if (["YDS", "YOKDIL"].includes(sinav)) for (const k of ["dinle", "konus", "yaz", "sesler"]) assert.ok(!l.includes(k), `${sinav} programında ${k}`);
    if (sinav === "YOKDIL") for (const k of ["dialogue", "restate"]) assert.ok(!l.includes(k), "YÖKDİL'de sorulmaz: " + k);
  }
  assert.deepEqual(P.gunIsleri({ sinav: "YDS", dk: 20 }, new Date(2026, 11, 28)), ["oturum"], "20 dakikalık günün tek işi oturumdur");
  assert.ok(!P.gunIsleri({ sinav: "YDS", dk: 60 }, new Date(2027, 0, 2), 0, false).includes("deneme"), "çözülmemiş deneme kalmadıysa deneme günü yok");
  for (const [k, x] of Object.entries(P.IS)) { assert.ok(STRINGS.tr["pr.is." + k] && STRINGS.en["pr.is." + k], k); assert.ok(MODULE_INFO[x[0]], x[0]); }
  for (const l of [...Object.values(P.SINAV_ISI), ...Object.values(P.DESTEK)]) for (const k of l) assert.ok(P.IS[k], k);
  assert.ok(P.gunIsleri({ sinav: "YDS", dk: 40 }, new Date(2026, 11, 28), 5).includes("defter")); assert.ok(!P.gunIsleri({ sinav: "YDS", dk: 40 }, new Date(2026, 11, 28), 4).includes("defter"));
  assert.ok(P.gunIsleri(null, new Date()).length >= 1, "plan yokken de öneri var"); assert.deepEqual(P.destek(null), []); assert.ok(P.destek({ sinav: "YDS" }).includes("dinle"));
  assert.equal(P.bitti({ vocab: 15 }, "kelime"), true); assert.equal(P.bitti({}, "kelime"), false);
});

test("cümleden boşluk sorusu: cevap cümlede, seçenekler farklı, eşanlamlı çeldirici yok", () => {
  VOCAB.push(...[["zorbegin", "başlamak"], ["zorstart", "başlamak, çalıştırmak"], ["zorstop", "durmak"], ["zorhide", "saklanmak"], ["zorlaugh", "gülmek"], ["zorteach", "öğretmek"]].map(([w, tr], i) => ({ id: "t_" + i, lv: "C2", w, pos: "v.", tr, ex: w })));
  const l = ["zorbegin", "zorstart", "zorstop", "zorhide", "zorlaugh", "zorteach"].map((w) => [`They zz ${w} qq.`, w]);
  for (let i = 0; i < 40; i++) {
    const g = Q.makeGap(l[0][0], l, null);
    assert.equal(g.once + g.opts[g.ans] + g.sonra, l[0][0]); assert.equal(new Set(g.opts).size, 4); assert.ok(!g.opts.includes("zorstart"), "eşanlamlı");
  }
  const c = Q.makeTr(0, l); assert.equal(c.opts[c.ans], "zorbegin"); assert.equal(new Set(c.opts).size, 4);
  assert.deepEqual(Q.chipsOf('He said, "Go now."'), ["He", "said,", "Go", "now."]);
});

test("harf tamamlama: ilk cümle tam kalır, on kelimenin ikinci yarısı silinir, metin geri kurulabilir", () => {
  const p = "The house was old. Nobody had lived in it for many years, and the garden around it was full of tall grass. One evening a small light appeared behind Mary at the window, and the people of the village began to talk about it again.";
  const g = Q.harfKur(p, null); assert.equal(g.s.length, 10); assert.ok(g.m.startsWith("The house was old. Nobody {0} lived {1} it"), g.m);
  assert.equal(g.m.replace(/\{(\d+)\}/g, (_, i) => g.s[i].on + g.s[i].a), p); assert.ok(g.s.every((x) => x.a.length >= x.on.length && x.on.length + x.a.length > 1)); assert.ok(!g.s.some((x) => /^(M|Mary)$/.test(x.on + x.a)));
  assert.deepEqual([g.s[0].on, g.s[0].a], ["h", "ad"]); assert.ok(S.isRight({ ...g.s[0], tur: "harf" }, "AD ") && !S.isRight({ ...g.s[0], tur: "harf" }, "a")); assert.equal(Q.harfKur("One two. Three four five.", null), null);
  const z = { tur: "dizi", o: ["the bus", "I", "took", "take"], a: ["I took the bus."] }; assert.ok(S.isRight(z, [1, 2, 0])); assert.ok(!S.isRight(z, [1, 3, 0]) && !S.isRight(z, []));
});
test("ses laboratuvarı: en olası tahmin belirler, söylenişi aynı yazılış kabul edilir", () => {
  const es = { beat: ["beet"], there: ["their", "they're"] };
  assert.equal(Q.neDuyuldu(["Sheep."], "sheep", "ship").r, "ok"); assert.equal(Q.neDuyuldu(["ship", "sheep"], "sheep", "ship").r, "oteki"); assert.equal(Q.neDuyuldu(["cheap", "sheep"], "sheep", "ship").r, "ok");
  assert.equal(Q.neDuyuldu(["beet"], "beat", "bit", es).r, "ok"); assert.equal(Q.neDuyuldu(["They’re"], "there", "dare", es).r, "ok"); assert.deepEqual(Q.neDuyuldu(["shape"], "sheep", "ship"), { r: "baska", w: "shape" }); assert.equal(Q.neDuyuldu([], "sheep", "ship").r, "sessiz");
});
test("kitap kapakları: yazı her zeminde en az 7:1", () => {
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const [ad, [zemin, yazi]] of Object.entries(COVER)) { const [a, b] = [lum(zemin), lum(yazi)].sort((x, y) => y - x); assert.ok((a + 0.05) / (b + 0.05) >= 7, `${ad}: ${((a + 0.05) / (b + 0.05)).toFixed(1)}`); }
});
