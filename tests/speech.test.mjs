import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/speech.js";
import { VOCAB } from "../src/catalog.js";

const RATE = 16000;
// konuşmaya benzer sinyal: 4 Hz hece ritminde modüle edilmiş harmonik + zemin gürültüsü
function talk(plan, noise = 0.002) {
  const total = plan.reduce((a, p) => a + p[1], 0), out = new Float32Array(Math.round(total * RATE));
  let at = 0, seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const [kind, sec] of plan) {
    const n = Math.round(sec * RATE);
    for (let i = 0; i < n && at + i < out.length; i++) {
      const t = i / RATE;
      const v = kind === "speak" ? (0.35 + 0.65 * Math.abs(Math.sin(2 * Math.PI * 2 * t))) * 0.2 * (Math.sin(2 * Math.PI * 140 * t) + 0.5 * Math.sin(2 * Math.PI * 560 * t)) : 0;
      out[at + i] = v + rnd() * noise;
    }
    at += n;
  }
  return out;
}

test("VAD: bilinen sessizlikleri 0,1 sn hassasiyetle bulur", () => {
  const { segments } = S.vad(talk([["gap", 0.6], ["speak", 3], ["gap", 1.4], ["speak", 2], ["gap", 0.3], ["speak", 2], ["gap", 2.6], ["speak", 3], ["gap", 0.8]]), RATE);
  const t = S.timing(segments);
  assert.equal(t.pauses.length, 2, "0,3 sn'lik nefes duraklama sayılmaz");
  assert.ok(Math.abs(t.pauses[0].len - 1.4) < 0.12, "ilk: " + t.pauses[0].len);
  assert.ok(Math.abs(t.pauses[1].len - 2.6) < 0.12, "ikinci: " + t.pauses[1].len);
  assert.ok(Math.abs(t.latency - 0.6) < 0.12);
});
test("VAD: gürültülü odada da çalışır, sessiz kayıtta konuşma uydurmaz", () => {
  const noisy = S.timing(S.vad(talk([["speak", 3], ["gap", 1.5], ["speak", 3]], 0.02), RATE).segments);
  assert.equal(noisy.pauses.length, 1); assert.ok(Math.abs(noisy.pauses[0].len - 1.5) < 0.15);
  assert.equal(S.vad(talk([["gap", 5]], 0.0008), RATE).silent, true);
});
test("kelime sayımı tereddüt seslerini saymaz, kısaltmaları tek sayar", () => {
  assert.equal(S.countWords("Um, I don't, uh, know what it's like"), 6);
});
test("kök bulma: çekimli biçimler doğru seviyeye bağlanır", () => {
  for (const [w, base] of [["stories", "story"], ["went", "go"], ["stopped", "stop"], ["making", "make"], ["children", "child"], ["happily", "happy"], ["bigger", "big"], ["didn't", "did"]])
    assert.ok(S.lemmas(w).includes(base), w + " → " + S.lemmas(w).join(","));
});
test("düzey profili B2+ kelimeleri bulur", () => {
  const lex = S.buildLexicon([...VOCAB, { id: "x1", lv: "B2", w: "beneficial", tr: "yararlı" }, { id: "x2", lv: "A1", w: "good", tr: "iyi" }]);
  const p = S.lexProfile("It was good and good and beneficial, albeit robust", lex);
  assert.deepEqual(p.strong.map((x) => x.w).sort(), ["albeit", "beneficial", "robust"]);
  assert.equal(p.seen.get("good"), 2);
});
test("bağlaçlar işlevine göre ayrılır; 'so' tek başına sonuç sayılmaz", () => {
  const l = S.findLinks("However, I stayed because it rained. For example, on the other hand");
  assert.deepEqual(Object.keys(l).sort(), ["contrast", "example", "result"]);
  assert.deepEqual(S.findLinks("so I went home"), {});
});
test("karttaki kalıplar çekimli kullanılınca da tanınır", () => {
  assert.deepEqual(S.usedPhrases("I have always looked up to my grandfather and it has really stayed with me ever since", ["look up to", "it has stayed with me ever since", "down to earth"]), ["look up to", "it has stayed with me ever since"]);
});
test("Dinle & Tekrarla puanı", () => {
  const T = "Books that have been reserved must be picked up before the desk closes.";
  assert.equal(S.alignRepeat(T, "books that have been reserved must be picked up before the desk closes").score, 5);
  assert.equal(S.alignRepeat(T, "books that have been reserved must be picked up before desk closes").score, 4);
  assert.equal(S.alignRepeat(T, "books must be picked up before the desk").score, 3);
  assert.equal(S.alignRepeat(T, "books that are picked up before").score, 2);
  assert.equal(S.alignRepeat(T, "").score, 0);
  assert.equal(S.alignRepeat("The notebook is over there.", "the note book is over their").score, 5, "birleşik yazım ve eş ses farkı hata değil");
  assert.equal(S.alignRepeat("You will not be able to borrow anything.", "you won't be able to borrow anything").score, 5, "kısaltma farkı hata değil");
});
test("yaklaşık zamanlama (Android): uzun boşluk duraklama olur", () => {
  const t = S.timing(S.segmentsFromStamps([1, 1.4, 1.9, 2.3, 5.3, 5.7, 6.2]));
  assert.equal(t.pauses.length, 1); assert.ok(t.pauses[0].len > 1.8 && t.pauses[0].len < 3);
});
test("özet + öneriler: kısa Part 2 ve uzun sessizlik önce söylenir", () => {
  const lex = S.buildLexicon(VOCAB);
  const text = "I think it was a good story and I think it was good because my grandmother told it and it was a good good story about a good king and people people people people liked it very much and I remember it well today";
  const sum = S.summarise([{ part: 2, q: "Describe", text, segments: [{ s: 0.5, e: 12 }, { s: 16, e: 30 }], dur: 31 }], lex);
  assert.equal(sum.pause100 > 3.2, true); assert.equal(S.pauseZone(sum.pause100), "b5");
  assert.deepEqual(S.coach(sum, "part2").map((x) => x.k), ["sx.c.short2", "sx.c.pause", "sx.c.upgrade"]);
});
test("AI cevabı: çevresinde yazı olsa da JSON okunur, bozuksa null", () => {
  const j = S.parseBrief('Tabii! {"fc":6.5,"lr":6,"gra":6,"why":"x","error_count":4,"errors":[{"wrong":"he go","right":"he goes","why":""}],"better":[],"next":["a"]} umarım');
  assert.equal(j.fc, 6.5); assert.equal(j.errors.length, 1); assert.equal(S.parseBrief("puan veremem"), null);
});

test("sıradan kelimeler ender anlamları yüzünden yüksek düzey sayılmaz", () => {
  const lex = S.buildLexicon([{ id: "a", w: "say", lv: "C1", tr: "söz hakkı" }, { id: "b", w: "said", lv: "C1", tr: "sözü geçen" }, { id: "c", w: "time", lv: "B2", tr: "zamanlamak" }, { id: "d", w: "inevitable", lv: "C1", tr: "kaçınılmaz" }]);
  for (const w of ["say", "said", "time", "times", "make", "making", "try", "tried", "well"]) assert.equal(S.levelOf(w, lex).lv, "A1", w);
  assert.equal(S.levelOf("inevitable", lex).lv, "C1");
});

test("“I would like to” ne dolgu sözü ne de değiştirilecek kelime sayılır", () => {
  const lex = S.buildLexicon(VOCAB);
  const polite = Array(6).fill("I would like to talk about places like my home town, it looks like a village.").join(" ");
  assert.ok(!S.findCrutches(polite).some((x) => x.w === "like"));
  assert.ok(!S.suggestUpgrades(polite, lex).some((x) => x.w === "like"));
  assert.ok(S.findCrutches(Array(4).fill("and like you know it was like so late").join(". ")).some((x) => x.w === "like"));
  assert.ok(S.suggestUpgrades(Array(5).fill("I like music and we like films").join(". "), lex).some((x) => x.w === "like"));
});
