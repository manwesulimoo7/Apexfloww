/* ============================================================
   APEXFLOW :: SPEECH — konuşma ölçüm motoru (saf fonksiyonlar).
   Tarayıcıya ve React'e dokunmaz; tests/speech.test.mjs ile denenir.
   Ses → konuşma/sessizlik haritası, döküm → kelime düzeyi, bağlaç,
   tekrar, cümle karşılaştırma ve "sıradaki hamle" önerileri.
============================================================ */

/* Seedhouse, Harris, Naeb & Üstünel (2014), IELTS Research Reports — Tablo 2.
   Her bantta 15 sınav. Duraklama = konuşma içi 0,5 sn'den uzun sessizlik (sn / 100 kelime).
   Yazarların uyarısı: duraklamada yalnız Bant 5 ile 8 arası fark istatistiksel olarak anlamlı. */
export const RESEARCH = {
  bands: [5, 6, 7, 8],
  pause100: { 5: 4.21, 6: 2.14, 7: 2.08, 8: 1.38 },
  words: { 5: 763, 6: 970, 7: 1122, 8: 1213 },
  errors100: { 5: 4.05, 6: 3.33, 7: 1.54, 8: 0.78 },
  url: "https://ielts.org/researchers/our-research/research-reports/the-relationship-between-speaking-features-and-band-descriptors-a-mixed-methods-study",
};
export const PAUSE_MIN = 0.5;

/* ---------- metin ---------- */
export const tokenize = (text) =>
  (String(text || "").toLowerCase().replace(/[’‘]/g, "'").match(/[a-zà-ÿ]+(?:'[a-z]+)*|\d+(?:[.,:]\d+)*/g) || []);
const HESITATION = new Set(["um", "uh", "uhm", "umm", "erm", "er", "hmm", "mm", "mhm", "ah", "eh"]);
export const spokenWords = (text) => tokenize(text).filter((w) => !HESITATION.has(w));
export const countWords = (text) => spokenWords(text).length;

const IRREGULAR = {
  be: "am is are was were been being", have: "has had having", do: "does did done doing", go: "goes went gone going",
  say: "said", make: "made making", get: "got gotten getting", know: "knew known", think: "thought", take: "took taken taking",
  see: "saw seen", come: "came coming", give: "gave given giving", find: "found", tell: "told", feel: "felt", leave: "left leaving",
  keep: "kept", begin: "began begun beginning", bring: "brought", write: "wrote written writing", sit: "sat sitting", stand: "stood",
  lose: "lost losing", pay: "paid", meet: "met", run: "ran running", learn: "learnt", speak: "spoke spoken", read: "read",
  spend: "spent", grow: "grew grown", win: "won winning", teach: "taught", buy: "bought", send: "sent", build: "built",
  understand: "understood", hold: "held", break: "broke broken", choose: "chose chosen choosing", eat: "ate eaten", drink: "drank drunk",
  drive: "drove driven driving", fall: "fell fallen", fly: "flew flown", forget: "forgot forgotten forgetting", hear: "heard",
  sell: "sold", sing: "sang sung", sleep: "slept", swim: "swam swum swimming", wear: "wore worn", wake: "woke woken", catch: "caught",
  become: "became becoming", draw: "drew drawn", fight: "fought", hide: "hid hidden", ride: "rode ridden", rise: "rose risen rising",
  shake: "shook shaken", show: "shown", steal: "stole stolen", throw: "threw thrown", lead: "led", lie: "lay lain lying", light: "lit",
  mean: "meant", deal: "dealt", feed: "fed", shoot: "shot", hang: "hung", dig: "dug digging", bear: "bore borne", swear: "swore sworn",
  strike: "struck", tear: "tore torn", bite: "bit bitten", blow: "blew blown", forgive: "forgave forgiven", freeze: "froze frozen",
  child: "children", man: "men", woman: "women", person: "persons", foot: "feet", tooth: "teeth", mouse: "mice", life: "lives", wife: "wives", leaf: "leaves",
  good: "better best", bad: "worse worst", far: "further furthest farther", little: "less least", much: "more most", analysis: "analyses", crisis: "crises", phenomenon: "phenomena", criterion: "criteria",
};
const IRR = new Map();
for (const [base, forms] of Object.entries(IRREGULAR)) for (const f of forms.split(" ")) IRR.set(f, base);

// bir çekimli biçimin olası kökleri (en olasıdan başlayarak)
export function lemmas(w) {
  let x = w.toLowerCase();
  if (x.includes("'")) x = /n't$/.test(x) ? ({ "won't": "will", "can't": "can", "shan't": "shall", "ain't": "be" }[x] || x.replace(/n't$/, "")) : x.split("'")[0];
  const out = [x];
  if (IRR.has(x)) out.push(IRR.get(x));
  const add = (...c) => c.forEach((y) => y.length > 1 && out.push(y));
  if (/ies$/.test(x)) add(x.slice(0, -3) + "y");
  if (/(s|x|z|ch|sh|o)es$/.test(x)) add(x.slice(0, -2));
  if (/s$/.test(x) && !/ss$/.test(x)) add(x.slice(0, -1));
  if (/ied$/.test(x)) add(x.slice(0, -3) + "y");
  if (/ed$/.test(x)) add(x.slice(0, -2), x.slice(0, -1), /(.)\1ed$/.test(x) ? x.slice(0, -3) : "");
  if (/ing$/.test(x)) add(x.slice(0, -3), x.slice(0, -3) + "e", /(.)\1ing$/.test(x) ? x.slice(0, -4) : "");
  if (/ier$/.test(x)) add(x.slice(0, -3) + "y");
  if (/iest$/.test(x)) add(x.slice(0, -4) + "y");
  if (/er$/.test(x)) add(x.slice(0, -2), x.slice(0, -1), /(.)\1er$/.test(x) ? x.slice(0, -3) : "");
  if (/est$/.test(x)) add(x.slice(0, -3), x.slice(0, -2), /(.)\1est$/.test(x) ? x.slice(0, -4) : "");
  if (/ily$/.test(x)) add(x.slice(0, -3) + "y");
  if (/ly$/.test(x)) add(x.slice(0, -2));
  return [...new Set(out)];
}

/* ---------- kelime düzeyi: uygulamanın kendi ~5.000 kelimelik Oxford destesi ---------- */
const LV = ["A1", "A2", "B1", "B2", "C1", "C2"];
const FUNCTION_A1 = new Set("a an the i me my mine myself we us our ours you your yours he him his she her hers it its they them their theirs this that these those who whom whose what which where when why how and or but so if of to in on at by for with from as is am are was were be been not no yes do does did have has had will would can could may might must shall should there here than then very too also just ok okay gonna wanna".split(" "));
// Kelime havuzunda yalnız ender anlamı bulunan sıradan sözcükler ("time" B2, "say" C1 görünür).
// Oxford 3000/5000'deki en düşük düzeyleri; yoksa rapor "time" dedin diye seni överdi.
const EASIER = {
  A1: "arm autumn fine high leave line make map march minute mistake model negative object picture positive price project routine say sentence sound spell spring stand subject time title trip try way well wrong",
  A2: "blow fit hold hurt ideal level low material narrow national novel patient pick pop position power print process produce professional progress rate reach round schedule screen seat sense shape ship speed stage step structure survey target term top track trouble wind yet",
  B1: "accommodation content expedition grade hire host hunt issue medium net official package plot plus range sample shift shoot spot spread stuff switch total value whatever worth specialize",
  B2: "gallon patch physician presidential",
};
export function buildLexicon(vocab) {
  const map = new Map();
  for (const v of vocab) {
    for (const part of String(v.w).toLowerCase().split(/[,/]/)) {
      const k = part.replace(/\(.*?\)/g, "").replace(/[’‘]/g, "'").trim();
      if (!k) continue;
      const old = map.get(k);
      if (!old || LV.indexOf(v.lv) < LV.indexOf(old.lv)) map.set(k, { lv: v.lv, id: v.id, w: k, tr: v.tr });
    }
  }
  for (const [lv, words] of Object.entries(EASIER)) for (const w of words.split(" ")) {
    const old = map.get(w);
    if (!old || LV.indexOf(lv) < LV.indexOf(old.lv)) map.set(w, { lv, w });
  }
  return map;
}
const SPELL = [[/or(?=$|ite|able|ful|hood|less)/, "our"], [/our(?=$|ite|able|ful|hood|less)/, "or"], [/ize$/, "ise"], [/ise$/, "ize"], [/yze$/, "yse"], [/ization$/, "isation"], [/ter$/, "tre"], [/og$/, "ogue"], [/ense$/, "ence"]];
export function levelOf(word, lex) {
  const w = word.toLowerCase();
  if (FUNCTION_A1.has(w) || w.includes("'")) return { lv: "A1", w };
  // aynı biçim birden çok sözcüğe çıkabilir ("said": say A1, sıfat "said" C1): en kolayı sayılır, boş övgü olmasın
  let best = null;
  for (const l of lemmas(w)) {
    if (FUNCTION_A1.has(l)) return { lv: "A1", w: l };
    const hit = lex.get(l); if (hit && (!best || LV.indexOf(hit.lv) < LV.indexOf(best.lv))) best = hit;
  }
  if (best) return best;
  // İngiliz/Amerikan yazımı: favorite ↔ favourite, organize ↔ organise, center ↔ centre
  for (const l of lemmas(w)) for (const [a, b] of SPELL) if (a.test(l)) { const hit = lex.get(l.replace(a, b)); if (hit) return hit; }
  return null;
}
// konuşulan metnin düzey dağılımı + parlayan (B2 ve üstü) kelimeler
export function lexProfile(text, lex) {
  const count = Object.fromEntries(LV.map((l) => [l, 0]));
  const strong = new Map(), seen = new Map();
  let known = 0, off = 0;
  for (const w of spokenWords(text)) {
    if (/^\d/.test(w)) continue;
    const hit = levelOf(w, lex);
    if (!hit) { off++; continue; }
    known++; count[hit.lv]++;
    seen.set(hit.w, (seen.get(hit.w) || 0) + 1);
    if (LV.indexOf(hit.lv) >= 3) strong.set(hit.w, { w: hit.w, lv: hit.lv, id: hit.id });
  }
  const b2 = count.B2 + count.C1 + count.C2;
  return { count, known, off, types: seen.size, seen, strong: [...strong.values()], b2pct: known ? (b2 / known) * 100 : 0 };
}

/* ---------- bağlaçlar: işlevine göre ---------- */
export const LINKS = {
  contrast: ["however", "although", "even though", "whereas", "on the other hand", "despite", "in spite of", "nevertheless", "having said that", "that said", "while"],
  result: ["because", "therefore", "as a result", "consequently", "so that", "that's why", "that is why", "due to", "since"],
  example: ["for example", "for instance", "such as", "in particular", "especially"],
  add: ["moreover", "in addition", "besides", "what's more", "not only", "as well as", "on top of that"],
  opinion: ["in my opinion", "from my point of view", "i would say", "i'd say", "as far as i'm concerned", "i believe", "i suppose", "to some extent", "it depends"],
  order: ["first of all", "to begin with", "firstly", "secondly", "after that", "finally", "in the end", "eventually", "overall", "to sum up", "in conclusion"],
};
export function findLinks(text) {
  const t = " " + tokenize(text).join(" ") + " ";
  const out = {};
  for (const [k, list] of Object.entries(LINKS)) {
    const hit = list.filter((p) => t.includes(" " + p + " "));
    if (hit.length) out[k] = hit;
  }
  return out;
}
// sığınak kelimeler: tanıma motoru "ııı" sesini yazmaz, ama bunları yazar
const LIKE_FILL = new Set(["and", "so", "but", "just", "was", "were", "because", "um", "uh", "er", "yeah"]), LIKE_NEXT = new Set(["you", "um", "uh", "er"]);
const CRUTCH = ["you know", "i mean", "kind of", "sort of", "actually", "basically", "like", "really", "stuff", "things", "something like that"];
export function findCrutches(text, min = 3) {
  const toks = tokenize(text);
  // "like" yalnız takılma sözü olduğunda sayılır; "I would like", "looks like", "like my father" sayılmaz
  const t = " " + toks.map((w, i) => (w === "like" && !(LIKE_FILL.has(toks[i - 1]) || LIKE_NEXT.has(toks[i + 1])) ? "like_" : w)).join(" ") + " ";
  return CRUTCH.map((p) => ({ w: p, n: t.split(" " + p + " ").length - 1 })).filter((x) => x.n >= min).sort((a, b) => b.n - a.n);
}

/* ---------- yükseltme: çok kullanılan düz kelime → konuşmada doğal duran seçenekler ---------- */
// Yalnız hemen her cümlede yerine geçebilenler. get/make/need/old bilerek yok: eşanlamları
// kalıba bağlıdır ("make a decision" → "create a decision" yanlış öğretir).
export const UPGRADES = {
  good: ["beneficial", "valuable", "rewarding"], bad: ["harmful", "unpleasant", "poor"], big: ["considerable", "major", "substantial"],
  small: ["minor", "slight", "modest"], important: ["crucial", "essential", "vital"], nice: ["pleasant", "delightful", "charming"],
  interesting: ["fascinating", "engaging", "intriguing"], happy: ["delighted", "satisfied", "content"], sad: ["upset", "disappointed", "miserable"],
  difficult: ["challenging", "demanding", "tough"], hard: ["challenging", "demanding", "tough"], easy: ["straightforward", "manageable", "effortless"],
  think: ["believe", "suppose", "reckon"], like: ["enjoy", "appreciate", "admire"], say: ["claim", "suggest", "point out"],
  many: ["numerous", "countless"], people: ["individuals", "the public", "society"], thing: ["aspect", "factor", "matter"],
  show: ["demonstrate", "illustrate", "reveal"],
  help: ["support", "assist", "encourage"], problem: ["issue", "challenge", "obstacle"], change: ["transform", "shift", "alter"],
  use: ["rely on", "make use of", "employ"], beautiful: ["stunning", "breathtaking", "picturesque"],
  new: ["recent", "modern", "novel"], job: ["profession", "career", "occupation"], money: ["funds", "income", "savings"],
  child: ["youngsters", "the younger generation"], understand: ["grasp", "appreciate", "realize"], stop: ["prevent", "quit", "cease"],
  always: ["constantly", "invariably"], sometimes: ["occasionally", "from time to time"],
  place: ["spot", "destination", "location"], food: ["cuisine", "dish", "diet"], very: ["extremely", "remarkably", "incredibly"], really: ["genuinely", "truly"],
};
const LIKE_VERB = new Set(["i", "you", "we", "they", "people", "really", "also", "don't", "didn't", "doesn't"]);
export function suggestUpgrades(text, lex, max = 5) {
  const n = {}, toks = spokenWords(text);
  toks.forEach((w, i) => {
    const base = lemmas(w).find((l) => Object.hasOwn(UPGRADES, l));
    // "like a king" (edat) ve "I would like to" (istek kalıbı) yerine "enjoy" denmez
    if (!base || (base === "like" && (!LIKE_VERB.has(toks[i - 1]) || toks[i + 1] === "to"))) return;
    n[base] = (n[base] || 0) + 1;
  });
  const card = (x) => { const h = lex.get(x) || lemmas(x).map((l) => lex.get(l)).find(Boolean); return { w: x, lv: h ? h.lv : null, id: h && LV.indexOf(h.lv) >= 2 ? h.id : null }; };
  return Object.entries(n)
    .filter(([w, c]) => c >= (["very", "think", "people", "like"].includes(w) ? 4 : 3))
    .map(([w, c]) => ({ w, n: c, to: UPGRADES[w].map(card) }))
    .sort((x, y) => y.n - x.n).slice(0, max);
}
// karttaki hazır kalıplar kullanılmış mı? (çekim farkına ve araya giren bir kelimeye izin verir)
export function usedPhrases(text, phrases) {
  const root = (w) => { const l = lemmas(w); return IRR.get(w) || l[l.length > 1 && /(s|ed|ing)$/.test(w) ? 1 : 0]; };
  const hay = tokenize(text).map(root);
  return (phrases || []).filter((p) => {
    const need = tokenize(p).map(root);
    for (let i = 0; i < hay.length; i++) {
      let j = 0, k = i, slack = 1;
      while (k < hay.length && j < need.length) { if (hay[k] === need[j]) j++; else if (j === 0 || slack-- <= 0) break; k++; }
      if (j === need.length) return true;
    }
    return false;
  });
}

/* ---------- ses → konuşma / sessizlik ---------- */
// ham örneklerden konuşma aralıkları; eşik kaydın kendi gürültüsüne göre ayarlanır
export function vad(samples, rate, { hop = 0.02, minSpeech = 0.12, join = PAUSE_MIN } = {}) {
  const n = Math.max(1, Math.round(rate * hop)), frames = Math.floor(samples.length / n);
  if (frames < 5) return { segments: [], silent: true };
  const db = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let sum = 0; for (let i = f * n, e = i + n; i < e; i++) sum += samples[i] * samples[i];
    db[f] = Math.max(-75, 10 * Math.log10(sum / n + 1e-12));
  }
  const sorted = Float32Array.from(db).sort();
  const q = (p) => sorted[Math.min(frames - 1, Math.floor(p * frames))];
  const floor = q(0.08), loud = q(0.95);
  if (loud < -58 || loud - floor < 5) return { segments: loud > -42 ? [{ s: 0, e: frames * hop }] : [], silent: loud <= -42 };
  const open = floor + Math.max(8, (loud - floor) * 0.35), close = open - 4;
  const raw = []; let on = -1;
  for (let f = 0; f < frames; f++) {
    const v = (db[Math.max(0, f - 1)] + db[f] + db[Math.min(frames - 1, f + 1)]) / 3;
    if (on < 0 && v >= open) on = f;
    else if (on >= 0 && v < close) { raw.push({ s: on * hop, e: f * hop }); on = -1; }
  }
  if (on >= 0) raw.push({ s: on * hop, e: frames * hop });
  const segments = [];
  for (const r of mergeNear(raw, 0.15)) if (r.e - r.s >= minSpeech) segments.push(r);
  return { segments: mergeNear(segments, join), silent: segments.length === 0 };
}
function mergeNear(list, gap) {
  const out = [];
  for (const r of list) { const last = out[out.length - 1]; if (last && r.s - last.e < gap) last.e = r.e; else out.push({ ...r }); }
  return out;
}
// çizim için sütun yükseklikleri (0..1)
export function peaks(samples, columns) {
  const out = new Array(columns).fill(0), step = samples.length / columns;
  let max = 0;
  for (let c = 0; c < columns; c++) {
    let sum = 0, n = 0;
    for (let i = Math.floor(c * step), e = Math.min(samples.length, Math.floor((c + 1) * step)); i < e; i += 4) { sum += samples[i] * samples[i]; n++; }
    out[c] = Math.sqrt(sum / (n || 1)); if (out[c] > max) max = out[c];
  }
  return max ? out.map((x) => Math.round(Math.min(1, x / max) * 100) / 100) : out;
}
/* Android'de mikrofonu aynı anda hem kayıt hem tanıma kullanamıyor. O durumda duraklama,
   kelimelerin ekrana düşme anlarından YAKLAŞIK hesaplanır (tanıma ~0,5 sn geriden gelir). */
export function segmentsFromStamps(stamps, { lag = 0.5, gap = 1.2 } = {}) {
  if (!stamps || !stamps.length) return [];
  const out = [{ s: Math.max(0, stamps[0] - lag - 0.3), e: stamps[0] }];
  for (let i = 1; i < stamps.length; i++) {
    const last = out[out.length - 1];
    if (stamps[i] - stamps[i - 1] > gap) { last.e = Math.max(last.s + 0.2, stamps[i - 1] - lag + 0.3); out.push({ s: stamps[i] - lag - 0.2, e: stamps[i] }); }
    else last.e = stamps[i];
  }
  return out;
}
export function timing(segments) {
  if (!segments || !segments.length) return { latency: 0, span: 0, speech: 0, pauses: [], pauseTotal: 0, longest: 0 };
  const pauses = [];
  for (let i = 1; i < segments.length; i++) { const len = segments[i].s - segments[i - 1].e; if (len >= PAUSE_MIN) pauses.push({ at: segments[i - 1].e, len }); }
  const speech = segments.reduce((a, x) => a + (x.e - x.s), 0);
  return {
    latency: segments[0].s, span: segments[segments.length - 1].e - segments[0].s, speech, pauses,
    pauseTotal: pauses.reduce((a, p) => a + p.len, 0), longest: pauses.reduce((a, p) => Math.max(a, p.len), 0),
  };
}

/* ---------- bir denemenin özeti ----------
   answers: [{ part, q, text, segments, dur, approx }] */
export function summarise(answers, lex) {
  const rows = answers.map((a) => { const t = timing(a.segments); return { ...a, words: countWords(a.text), t }; });
  const text = rows.map((r) => r.text).join(" . ");
  const words = rows.reduce((s, r) => s + r.words, 0);
  const timed = rows.filter((r) => r.words > 0 && r.t.span > 0);
  const tw = timed.reduce((s, r) => s + r.words, 0);
  const span = timed.reduce((s, r) => s + r.t.span, 0);
  const pause = timed.reduce((s, r) => s + r.t.pauseTotal, 0);
  const profile = lexProfile(text, lex), upgrades = suggestUpgrades(text, lex);
  return {
    rows, text, words, span,
    wpm: span > 0 && tw >= 8 ? Math.round((tw / span) * 60) : null,
    pause100: tw >= 40 ? Math.round((pause / tw) * 1000) / 10 : null,
    longest: rows.reduce((m, r) => Math.max(m, r.t.longest), 0),
    approx: rows.some((r) => r.approx),
    profile, links: findLinks(text), upgrades,
    crutches: findCrutches(text).filter((c) => !upgrades.some((u) => u.w === c.w || u.w + "s" === c.w)),   // aynı kelimeyi iki kez söyleme
  };
}
// duraklama değeri araştırmadaki hangi gruba yakın?
export const pauseZone = (p) => (p == null ? null : p > 3.2 ? "b5" : p > 1.75 ? "b67" : "b8");

/* "Sıradaki 3 hamle": ölçüme dayanan, öncelik sıralı öneriler → { k: i18n anahtarı, v: değişkenler } */
export function coach(sum, mode) {
  const out = [], push = (w, k, v) => out.push({ w, k, v });
  const n1 = (x) => (Math.round(x * 10) / 10).toString();
  const p2 = sum.rows.find((r) => r.part === 2 && !r.follow);
  if (sum.words < 25) return [{ k: "sx.c.few", v: {} }];
  if (p2 && p2.t.span < 60) push(100, "sx.c.short2", { s: Math.round(p2.t.span) });
  if (sum.pause100 != null && sum.pause100 > 3.2) push(90, "sx.c.pause", { p: n1(sum.pause100), l: n1(sum.longest) });
  else if (sum.longest >= 3) push(70, "sx.c.longest", { l: n1(sum.longest) });
  const p1 = sum.rows.filter((r) => r.part === 1);
  const avg1 = p1.length ? p1.reduce((s, r) => s + r.words, 0) / p1.length : 0;
  if (p1.length && avg1 < 18) push(80, "sx.c.part1", { n: Math.round(avg1) });
  if (mode === "interview") { const a = sum.rows.reduce((s, r) => s + r.words, 0) / sum.rows.length; if (a < 60) push(85, "sx.c.interview", { n: Math.round(a) }); }
  const cats = Object.keys(sum.links);
  if (sum.words >= 80 && !cats.includes("contrast")) push(60, "sx.c.contrast", {});
  if (sum.words >= 80 && !cats.includes("example")) push(50, "sx.c.example", {});
  if (sum.upgrades.length) push(55, "sx.c.upgrade", { w: sum.upgrades[0].w, n: sum.upgrades[0].n, a: sum.upgrades[0].to[0].w });
  if (sum.crutches.length) push(45, "sx.c.crutch", { w: sum.crutches[0].w, n: sum.crutches[0].n });
  if (sum.wpm != null && sum.wpm > 185) push(40, "sx.c.fast", { n: sum.wpm });
  push(20, "sx.c.accuracy", {});
  return out.sort((a, b) => b.w - a.w).slice(0, 3);
}

/* ---------- Dinle & Tekrarla: hedef cümle ile duyulanı hizala ---------- */
const NUM = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const SAME = [["their", "there", "they're"], ["to", "too", "two"], ["your", "you're"], ["its", "it's"], ["hour", "our"], ["for", "four"], ["by", "buy", "bye"], ["right", "write"], ["here", "hear"], ["see", "sea"], ["week", "weak"], ["new", "knew"], ["no", "know"], ["one", "won"], ["whether", "weather"], ["wear", "where"], ["piece", "peace"], ["break", "brake"], ["meet", "meat"], ["would", "wood"], ["ok", "okay"], ["fee", "fees"]];
const SAMEMAP = new Map(); for (const g of SAME) for (const w of g) SAMEMAP.set(w, g[0]);
const EXPAND = { "i'm": "i am", "it's": "it is", "that's": "that is", "you'll": "you will", "we'll": "we will", "don't": "do not", "can't": "can not", cannot: "can not", "won't": "will not", "isn't": "is not", "aren't": "are not", "hasn't": "has not", "haven't": "have not", "didn't": "did not", "doesn't": "does not", "you're": "you are", "we're": "we are", "they're": "they are" };
const canon = (w) => { const x = /^\d+$/.test(w) && +w <= 12 ? NUM[+w] : w; return SAMEMAP.get(x) || x; };
const flat = (text) => spokenWords(text).flatMap((w) => (EXPAND[w] || w).split(" ")).map((w) => ({ raw: w, k: canon(w) }));
export function alignRepeat(target, heard) {
  const A = flat(target); let B = flat(heard);
  // "note book" ↔ "notebook": birleşik yazım farkını hata sayma
  const want = new Set(A.map((x) => x.k)), joined = [];
  for (let i = 0; i < B.length; i++) { const two = B[i + 1] && B[i].k + B[i + 1].k; if (two && want.has(two) && !want.has(B[i].k)) { joined.push({ raw: two, k: two }); i++; } else joined.push(B[i]); }
  B = joined;
  const m = A.length, n = B.length, D = Array.from({ length: m + 1 }, (_, i) => { const r = new Array(n + 1).fill(0); r[0] = i; return r; });
  for (let j = 0; j <= n; j++) D[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) D[i][j] = Math.min(D[i - 1][j - 1] + (A[i - 1].k === B[j - 1].k ? 0 : 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
  const ops = []; let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (A[i - 1].k === B[j - 1].k ? 0 : 1)) { ops.push(A[i - 1].k === B[j - 1].k ? { t: "ok", w: A[i - 1].raw } : { t: "sub", w: A[i - 1].raw, got: B[j - 1].raw }); i--; j--; }
    else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { ops.push({ t: "del", w: A[i - 1].raw }); i--; }
    else { ops.push({ t: "ins", got: B[j - 1].raw }); j--; }
  }
  ops.reverse();
  const ok = ops.filter((o) => o.t === "ok").length, ins = ops.filter((o) => o.t === "ins").length;
  const content = (w) => !FUNCTION_A1.has(w);
  const cAll = A.filter((x) => content(x.raw)).length, cOk = ops.filter((o) => o.t === "ok" && content(o.w)).length;
  const acc = m ? ok / m : 0, cAcc = cAll ? cOk / cAll : acc;
  // ETS'nin 0–5 rubriğine YAKLAŞIK eşleme: birebir 5 · anlam tam, ufak fark 4 · çoğu var 3 · yarım 2 · kırıntı 1
  const score = !n || !ok ? 0 : acc === 1 && ins === 0 ? 5 : cAcc >= 0.85 && acc >= 0.78 ? 4 : acc >= 0.6 ? 3 : acc >= 0.3 ? 2 : 1;
  return { ops, acc, score, ok, total: m };
}

/* ---------- AI değerlendirmesi: istek metni + cevabı okuma ---------- */
const fmt = (x) => (x == null ? "-" : (Math.round(x * 10) / 10).toString());
export function speakingBrief(sum, mode, lang, { json = true } = {}) {
  const en = lang === "en", toefl = mode === "interview";
  const lines = sum.rows.filter((r) => r.text).map((r, i) => `${i + 1}. ${r.part ? "[Part " + r.part + "] " : ""}Q: ${r.q}\nA (${Math.round(r.t.span)} s, ${en ? "longest pause" : "en uzun sessizlik"} ${fmt(r.t.longest)} s): ${r.text}`).join("\n\n");
  const facts = `words: ${sum.words} · words/min: ${fmt(sum.wpm)} · pause seconds per 100 words: ${fmt(sum.pause100)} · longest pause: ${fmt(sum.longest)} s${sum.approx ? " (approximate timing)" : ""}`;
  const system = (en
    ? `You are an experienced ${toefl ? "TOEFL iBT" : "IELTS"} Speaking examiner. You have a speech-recognition transcript and timing data, not the audio. Do NOT score pronunciation. The transcript has no punctuation and may contain recognition mistakes (names, homophones): never count those as the learner's errors. Be strict, fair and concrete. Write explanations in ENGLISH.`
    : `Sen deneyimli bir ${toefl ? "TOEFL iBT" : "IELTS"} Speaking sınav görevlisisin. Elinde ses değil, konuşma tanıma dökümü ve süre ölçümleri var. Telaffuzu PUANLAMA. Dökümde noktalama yoktur ve tanıma hatası olabilir (özel adlar, eş sesliler): bunları öğrencinin hatası sayma. Dürüst, adil ve somut ol. Açıklamaları TÜRKÇE yaz.`);
  const want = json
    ? (en ? "Return ONLY valid JSON, no other text:" : "YALNIZCA geçerli JSON döndür, başka metin yazma:") + "\n" +
      (toefl ? '{"score": 0-5, ' : '{"fc": 0-9, "lr": 0-9, "gra": 0-9, ') +
      '"why": "2-3 sentences", "error_count": <all clear grammar and word-choice errors>, "errors": [{"wrong": "...", "right": "...", "why": "..."}] (max 8, most useful first), "better": [{"said": "...", "try": "..."}] (max 3), "next": ["...", "..."]}'
    : (en
      ? `Please give me: (1) ${toefl ? "an estimated 0–5 score" : "estimated bands for Fluency & Coherence, Lexical Resource and Grammatical Range & Accuracy"} with a one-line reason each, (2) every clear grammar or word-choice error as wrong → right, and the error count per 100 words, (3) three sentences of mine rewritten at Band 7+, (4) the two things I should practise next.`
      : `Benden istediğim: (1) ${toefl ? "0–5 arası tahmini puan" : "Fluency & Coherence, Lexical Resource ve Grammatical Range & Accuracy için tahmini bant"} ve birer cümlelik gerekçe, (2) net dilbilgisi / kelime seçimi hatalarımın hepsi, yanlış → doğru biçiminde, ayrıca 100 kelimede kaç hata yaptığım, (3) üç cümlemin Bant 7+ düzeyinde yeniden yazılmış hâli, (4) sıradaki iki çalışma önerisi.`);
  return { system, user: `${want}\n\n[MEASURED]\n${facts}\n\n[TRANSCRIPT]\n${lines}` };
}
export function parseBrief(raw) {
  const a = raw.indexOf("{"), b = raw.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    const j = JSON.parse(raw.slice(a, b + 1));
    const arr = (x) => (Array.isArray(x) ? x : []);
    const num = (x) => (Number.isFinite(+x) ? +x : null);
    return { fc: num(j.fc), lr: num(j.lr), gra: num(j.gra), score: num(j.score), why: typeof j.why === "string" ? j.why : "", errorCount: num(j.error_count),
      errors: arr(j.errors).filter((e) => e && e.wrong && e.right), better: arr(j.better).filter((e) => e && e.said && e.try), next: arr(j.next).filter((x) => typeof x === "string") };
  } catch { return null; }
}
