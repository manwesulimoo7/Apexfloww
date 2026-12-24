import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../src/lib.js";
import * as C from "../src/catalog.js";

const DAY = 86400000;
const word = (i, lv) => ({ id: lv + "_" + String(i).padStart(4, "0"), lv, w: lv + i, tr: "x", ex: "x" });
const pool = [...Array(300)].flatMap((_, i) => [word(i, "B1"), word(i, "B2"), word(i, "C1")]);

test("kelime oturumu: C1 öğrencisi ilk oturumda C1 kelimesi görür, sıra alfabetik değildir", () => {
  const s = L.buildVocabSession({}, pool, "C1");
  const lv = s.ids.map((id) => id.slice(0, 2));
  assert.equal(s.ids.length, 14);
  assert.equal(lv.filter((x) => x === "C1").length, 10); assert.equal(lv.filter((x) => x === "B2").length, 4);
  assert.ok(!lv.includes("B1"));
  assert.notDeepEqual(s.ids, [...s.ids].sort());
  assert.deepEqual(L.buildVocabSession({}, pool, "C1").ids, s.ids, "aynı gün yeniden açınca aynı kelimeler");
});
test("kelime oturumu: uzun aradan dönene en çok 24 kart gelir, yeni kelime yığılmaz", () => {
  const srs = {}; pool.slice(0, 300).forEach((v) => (srs[v.id] = { reps: 3, interval: 8, ease: 2.5, due: Date.now() - 150 * DAY }));
  const s = L.buildVocabSession(srs, pool, "C1");
  assert.equal(s.ids.length, 24); assert.equal(s.freshCount, 0); assert.equal(s.dueTotal, 300);
});
test("kelime oturumu: seviye değişse de eski seviyenin vakti gelen kartları kaybolmaz", () => {
  const srs = { B1_0001: { reps: 2, interval: 3, ease: 2.5, due: Date.now() - DAY } };
  assert.ok(L.buildVocabSession(srs, pool, "C1").ids.includes("B1_0001"));
});
test("kelime oturumu: yapacak bir şey yoksa serbest tekrar açılır (takvim bozulmaz)", () => {
  const small = pool.slice(0, 6), srs = {}; small.forEach((v, i) => (srs[v.id] = { reps: 2, interval: 3, ease: 2.5, due: Date.now() + (i + 1) * DAY }));
  const s = L.buildVocabSession(srs, small, "C1"); assert.equal(s.practice, true); assert.equal(s.ids.length, 6);
});
test("soru oturumu: önce çözülmemişler, sonra eskiler", () => {
  const items = [...Array(12)].map((_, i) => ({ id: i })); const done = (x) => x.id < 7;
  const s = L.pickSession(items, done, 10);
  assert.equal(s.length, 10); assert.deepEqual(s.slice(0, 5).map((x) => x.id).sort((a, b) => a - b), [7, 8, 9, 10, 11]);
  assert.equal(new Set(s.map((x) => x.id)).size, 10);
});
test("aynı kelime iki kart olmaz; seviye güncellenir, eski ilerleme korunur", () => {
  const target = [{ id: "v_water", lv: "A2", w: "water", pos: "n", tr: "su", ex: "a" }, { id: "v_house", lv: "A1", w: "house", pos: "n", tr: "ev", ex: "a" }];
  const inc = [{ id: "ext_water", lv: "A1", w: "Water", pos: "n., v.", tr: "su; sulamak", ex: "b" }, { id: "ext_house", lv: "B2", w: "house", pos: "v.", tr: "barındırmak", ex: "b" }];
  assert.equal(L.mergeVocab(target, inc), 1, "yalnız farklı türdeki 'house' eklenir");
  assert.equal(target.length, 3); assert.equal(target[0].lv, "A1"); assert.deepEqual(target[0].aka, ["ext_water"]);
  assert.equal(L.mergeVocab(target, inc), 0, "ikinci yükleme bir şey eklemez");
  assert.equal(L.cardOf({ ext_water: { reps: 4 } }, target[0]).reps, 4, "ikiz kartın ilerlemesi bulunur");
});
test("içerik: ağ yoksa tarayıcıdaki kopya kullanılır; toeflint anahtarı okunur", async () => {
  const calls = [];
  const item = { id: "ti_test_x", type: "writing", lv: "B2", topic: "t", reading: { title: "t", body: "b" }, lecture: { body: "b" }, prompt: "p", keyPoints: ["k"] };
  globalThis.fetch = async (u, o) => { calls.push([u, o.cache].join(" ")); if (o.cache === "no-cache") throw new TypeError("offline"); return { ok: true, json: async () => (u.includes("kelime-ek") ? { vocab: [{ id: "ek_x", lv: "C2", w: "ekkelimesi", pos: "n.", tr: "x", ex: "x" }] } : { toeflint: [item] }) }; };
  const r = await L.loadExternalContent("https://x/content.json");
  assert.deepEqual(calls, ["https://x/content.json no-cache", "https://x/content.json force-cache", "https://x/kaynak/kelime-ek.json no-cache", "https://x/kaynak/kelime-ek.json force-cache"]);
  assert.equal(r.error, null); assert.equal(r.toeflint, 1); assert.equal(r.ek, 1, "ek kelime dosyası da birleşir");
  globalThis.fetch = async () => { throw new TypeError("offline"); };
  assert.equal((await L.loadExternalContent("https://x/content.json")).error, "offline");
});
test("AI: model adı emekli olursa sıradakine geçer, anahtar hatasında durur", async () => {
  const seen = [];
  globalThis.fetch = async (u, o) => { const b = JSON.parse(o.body); seen.push(b); return seen.length === 1 ? { ok: false, status: 404, json: async () => ({ error: { message: "model" } }) } : { ok: true, json: async () => ({ content: [{ type: "thinking" }, { type: "text", text: "tamam" }] }) }; };
  assert.equal(await L.askClaude({ system: "s", user: "u", apiKey: "k", maxTokens: 500 }), "tamam");
  assert.equal(seen[0].model, L.AI_CHAIN[0].model); assert.ok(seen[0].max_tokens > 2000, "düşünme payı"); assert.equal(seen[1].max_tokens, 500);
  let n = 0; globalThis.fetch = async () => { n++; return { ok: false, status: 401, json: async () => ({ error: { message: "invalid x-api-key" } }) }; };
  await assert.rejects(L.askClaude({ system: "s", user: "u", apiKey: "k" }), /401/); assert.equal(n, 1);
});
test("seslendirme uzun metni cümlelere böler, hiçbir kelimeyi kaybetmez", () => {
  const text = "Good morning, everyone. Today we will look at tides! Why do they occur? The Moon pulls on the oceans. It is that simple, more or less, although the full story takes a little longer to tell properly.";
  const c = L.speechChunks(text); assert.ok(c.length >= 3, c.join("|")); assert.equal(c.join(" "), text);
  const long = C.TOEFL_INTEGRATED[0].lecture.body, lc = L.speechChunks(long);
  assert.equal(lc.join(" "), long.replace(/\s+/g, " ").trim()); assert.ok(Math.max(...lc.map((x) => x.length)) <= 190, "en uzun parça " + Math.max(...lc.map((x) => x.length)));
  assert.deepEqual(L.speechChunks("no punctuation here"), ["no punctuation here"]);
  const v = [{ name: "Microsoft Zira", lang: "en-US" }, { name: "Microsoft Aria Online (Natural)", lang: "en-US" }, { name: "Yelda", lang: "tr-TR" }];
  assert.equal(L.pickVoice(v, "en-US").name, "Microsoft Aria Online (Natural)"); assert.equal(L.pickVoice([v[2]], "en-US"), null);
});
test("içerik bütünlüğü: her modül kayıtlı, her soru geçerli ve iki dilli", () => {
  for (const e of C.EXAMS) for (const m of e.modules) assert.ok(C.MODULE_INFO[m], e.id + " → " + m);
  for (const c of C.ACLOZE) for (const b of c.blanks) { assert.ok(c.text.includes(`(${b.n}) ____`)); assert.equal(new Set(b.opts).size, 4); assert.ok(b.opts[b.ans] && b.tr && b.en); }
  for (const o of C.ODDXRAY) { assert.equal(o.sentences.length, 5); assert.ok(o.sentences[o.ans] && o.tr && o.en); }
  for (const x of C.CONNECTOR) { assert.equal(new Set(x.opts).size, 4); assert.ok(x.opts[x.ans] && x.tr && x.en); }
  const ids = [C.ACLOZE, C.ODDXRAY, C.CONNECTOR, C.WRITING, C.VOCAB].flatMap((a) => a.map((x) => x.id)); assert.equal(new Set(ids).size, ids.length);
});

test("her modül ana ekranda tam bir grupta", async () => {
  const { MODULE_INFO, SKILLS } = await import("../src/catalog.js");
  const all = SKILLS.flatMap((g) => g.mods);
  assert.deepEqual([...all].sort(), Object.keys(MODULE_INFO).sort());
  assert.equal(new Set(all).size, all.length);
});
test("arayüz metinleri iki dilde aynı anahtarlara ve yer tutuculara sahip", async () => {
  const { STRINGS } = await import("../src/i18n.js");
  assert.deepEqual(Object.keys(STRINGS.tr).sort(), Object.keys(STRINGS.en).sort());
  const holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  for (const k of Object.keys(STRINGS.tr)) assert.equal(holes(STRINGS.tr[k]), holes(STRINGS.en[k]), k);
});
test("uzun aradan sonra eski seri ekranda görünmez, gün yerel saate göre döner", async () => {
  const { liveStreak, dayKey } = await import("../src/lib.js");
  const s = (last, available = 0) => ({ streak: { count: 12, last }, streakFreeze: { available } });
  assert.equal(liveStreak(s("2026-12-23"), "2026-12-24"), 12);
  assert.equal(liveStreak(s("2026-12-22"), "2026-12-24"), 0);
  assert.equal(liveStreak(s("2026-12-22", 1), "2026-12-24"), 12);
  assert.equal(liveStreak(s("2026-07-02", 2), "2026-12-24"), 0);
  const d = new Date(2026, 11, 24, 0, 30); assert.equal(dayKey(d.getTime()), "2026-12-24");
});
