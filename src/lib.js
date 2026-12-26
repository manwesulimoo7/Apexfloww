/* ============================================================
   APEXFLOW :: LIB  (engine — state, persistence, SRS, speech)
============================================================ */
import { useState, useEffect, useRef, useCallback } from "react";
import { DAL, HAM } from "./kaynak.js";
import { cevapYaz, yanlisYaz, yanlisYokla, dersYaz } from "./ogren.js";
import { BANDS, VOCAB, LISTENING, ARTICLES, CLOZE, RESTATE, ODDOUT, DIALOGUE, PARACOMP, TRANSLATE, TOEFL_INTEGRATED, PARAPHRASE, ERRORHUNT, GRAMMAR, WRITING, ACLOZE, ODDXRAY, CONNECTOR, lvIndex } from "./catalog.js";

// === DESTEK LİNKİ (Lemon Squeezy checkout) ===
// Boş string ise tüm destek arayüzü (header ikonu, Ayarlar bölümü, bitiş kartı) render edilmez.
export const SUPPORT_URL = "https://apexfloww.lemonsqueezy.com/checkout/buy/35976f5b-2775-4ab8-98d2-8ed10b1a5c7a";


/* ---------- band / score concordance ---------- */
export function tierFor(xp) {
  let cur = BANDS[0], next = null;
  for (let i = 0; i < BANDS.length; i++) {
    if (xp >= BANDS[i].xp) { cur = BANDS[i]; next = BANDS[i + 1] || null; }
  }
  const floor = cur.xp;
  const ceil = next ? next.xp : cur.xp + 200;
  const pct = next ? Math.min(100, ((xp - floor) / (ceil - floor)) * 100) : 100;
  return { cur, next, pct };
}

/* ============================================================
   PERSISTENCE  (single localStorage blob, schema-versioned)
============================================================ */
const KEY = "apexflow_state_v2";

function defaultState() {
  return {
    level: null,            // null => placement not done yet
    xp: 0,
    correct: 0,
    total: 0,
    bestCombo: 0,
    streak: { count: 0, last: null },   // last = "YYYY-MM-DD"
    srs: {},                // cardId -> { reps, interval, ease, due }
    done: {},               // "grammar:g_tobe" -> true, etc.
    stats: {},              // questionType -> { c: correctCount, t: totalCount }  (Gelişim Raporu)
    focusMinutes: 0,        // cumulative completed focus-mode minutes
    supportPrompt: { lastShown: 0, dismissed: false },  // gentle support card gating
    dailyGoal: { target: 20, dateKey: "", progress: 0 },     // daily question goal (ethical retention)
    streakFreeze: { available: 1, lastRefill: "", justFroze: false }, // forgiving streak
    achievements: [],        // unlocked milestone ids
    achievementsSeeded: false,
    topicStats: {},          // grammar topicId -> { seen, correct }  (Konu Kütüphanesi)
    weeklyLog: {},           // "YYYY-MM-DD" -> questions solved that day
    speaking: { runs: [] },  // Konuşma Sınavı ölçümleri (ses KAYDEDİLMEZ, yalnız sayılar)
    kitap: {},               // kitapId -> { c: bölüm, p: paragraf, ok: [biten bölümler], t }
    okunan: 0,               // bitirilen bölümlerdeki toplam kelime
    kart: {},                // sözlükten/kitaptan eklenen, hazır destede olmayan kelimeler: id -> kelime kaydı
    baglam: {},              // kelime id -> { ex, src }: kelimeyi hangi cümlede yakaladın
    cumle: { at: {}, n: 0, ok: 0 },   // cümle bankasında düzey başına sıra, çözülen, doğru
    yanlis: {},              // Yanlış Defteri: anahtar -> { q, o, a, e, en, c, k, n, r, due }
    deneme: { runs: [], open: null }, // tam denemeler: sonuçlar ve yarım kalan sınav
    plan: null,              // { sinav, tarih, dk }
    sonKelime: [],           // sözlükte son bakılanlar
    soru: {},                // soru anahtarı -> [deneme, doğru, ilk denemede doğru mu, son gün, son cevap] (ogren.js)
    bec: {},                 // alt beceri -> ilk deneme / görülmüş soru / yeni metne taşıma sayıları
    duzelen: [],             // düzeltilen yanlışların geçmişi (en son 200)
    ders: {},                // ders id -> { n: tamamlama, a: aralık adımı, v: tekrar günü, o: son başarı % }
    test: null,              // seviye testi gerçekten çözüldüyse { lv, d, n, t }; atlayanda boş kalır
    basla: null,             // ilk açılış akışı tamamlandıysa ya da geçildiyse { t }
    oturum: null,            // günün 20 dakikalık oturumu { gun, sinav, i, ... }
    taslak: {},              // yazma taslakları: görev id -> [{ t, m, w }]
    bildirim: [],            // kullanıcının bildirdiği soru kimlikleri
    daily: { date: null, vocab: 0, xp: 0, grammar: 0, listening: 0, writing: 0 },
    settings: { sound: true, rate: 0.95, apiKey: "", theme: "auto", contentUrl: "", lang: "tr" },
  };
}

function loadState() {
  if (typeof localStorage === "undefined") return defaultState();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    let parsed;
    try { parsed = JSON.parse(raw); } catch { parsed = JSON.parse(localStorage.getItem(KEY + "_yedek")); }   // kayıt bozulduysa dünkü yedekten dön
    if (!parsed || typeof parsed !== "object") return defaultState();
    return { ...defaultState(), ...parsed,
      streak: { ...defaultState().streak, ...(parsed.streak || {}) },
      settings: { ...defaultState().settings, ...(parsed.settings || {}) },
      daily: { ...defaultState().daily, ...(parsed.daily || {}) },
      srs: parsed.srs || {}, done: parsed.done || {},
      stats: parsed.stats || {}, focusMinutes: parsed.focusMinutes || 0,
      supportPrompt: { ...defaultState().supportPrompt, ...(parsed.supportPrompt || {}) },
      dailyGoal: { ...defaultState().dailyGoal, ...(parsed.dailyGoal || {}) },
      streakFreeze: { ...defaultState().streakFreeze, ...(parsed.streakFreeze || {}) },
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      achievementsSeeded: !!parsed.achievementsSeeded,
      topicStats: parsed.topicStats || {},
      weeklyLog: parsed.weeklyLog || {},
      speaking: { runs: parsed.speaking && Array.isArray(parsed.speaking.runs) ? parsed.speaking.runs : [] },
      kitap: parsed.kitap || {}, okunan: parsed.okunan || 0, silinen: parsed.silinen || 0, kart: parsed.kart || {}, baglam: parsed.baglam || {}, yanlis: parsed.yanlis || {},
      cumle: { ...defaultState().cumle, ...(parsed.cumle || {}) },
      deneme: { runs: parsed.deneme && Array.isArray(parsed.deneme.runs) ? parsed.deneme.runs : [], open: (parsed.deneme && parsed.deneme.open) || null },
      plan: parsed.plan || null, sonKelime: Array.isArray(parsed.sonKelime) ? parsed.sonKelime : [],
      soru: parsed.soru || {}, bec: parsed.bec || {}, duzelen: Array.isArray(parsed.duzelen) ? parsed.duzelen : [], ders: parsed.ders || {}, taslak: parsed.taslak || {}, bildirim: Array.isArray(parsed.bildirim) ? parsed.bildirim : [],
      test: parsed.test || null, oturum: parsed.oturum || null, basla: parsed.basla || (parsed.level ? { t: 0 } : null) };   // eski kullanıcıya ilk açılış akışı gösterilmez
  } catch { return defaultState(); }
}

function persist(state) {
  if (typeof localStorage === "undefined") return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota / private mode */ }
}
// günde bir kez, o günün ilk açılışındaki sağlam kaydın kopyası
function yedekle() {
  try {
    const raw = localStorage.getItem(KEY), gun = dayKey(); if (!raw || localStorage.getItem(KEY + "_yedek_gun") === gun) return;
    JSON.parse(raw); localStorage.setItem(KEY + "_yedek", raw); localStorage.setItem(KEY + "_yedek_gun", gun);
  } catch { /* yer yok ya da kayıt bozuk: eski yedek kalsın */ }
}

// gün anahtarı kullanıcının kendi saatine göre: Türkiye'de gün 03.00'te değil gece yarısı döner
export const dayKey = (ms = Date.now()) => {
  const d = new Date(ms), p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const todayStr = () => dayKey();
function dayDiff(a, b) {
  if (!a || !b) return Infinity;
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}
// ekranda gösterilecek seri: araya kapatılamayacak kadar gün girdiyse artık 0'dır
export function liveStreak(s, today = dayKey()) {
  const d = dayDiff(s.streak && s.streak.last, today), frozen = (s.streakFreeze && s.streakFreeze.available) || 0;
  return d <= 1 || (d === 2 && frozen > 0) ? s.streak.count : 0;
}
// coarse year-week key for the weekly streak-freeze refill
function weekKey(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const onejan = new Date(d.getFullYear(), 0, 1);
  const wk = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
  return d.getFullYear() + "-W" + wk;
}
// keep weeklyLog small: drop entries older than ~16 days
function pruneWeekly(log) {
  const cutoff = Date.now() - 16 * 86400000;
  const out = {};
  for (const k of Object.keys(log || {})) {
    if (new Date(k + "T00:00:00").getTime() >= cutoff) out[k] = log[k];
  }
  return out;
}
// reset the per-day task counters when the calendar day changes
function rollDaily(s) {
  const t = todayStr();
  if (s.daily && s.daily.date === t) return s;
  return { ...s, daily: { date: t, vocab: 0, xp: 0, grammar: 0, listening: 0, writing: 0 } };
}

/* ============================================================
   SRS  (simplified SM-2)   grade: "again" | "good" | "easy"
============================================================ */
const MIN_EASE = 1.3;
export function newCard() { return { reps: 0, interval: 0, ease: 2.5, due: Date.now() }; }

export function schedule(card, grade) {
  const c = { ...(card || newCard()) };
  const now = Date.now();
  if (grade === "again") {
    c.reps = 0; c.interval = 0; c.ease = Math.max(MIN_EASE, c.ease - 0.2);
    c.due = now + 60 * 1000;                 // ~1 min, comes back this session
    return c;
  }
  if (grade === "easy") c.ease = c.ease + 0.15;
  c.reps += 1;
  if (c.reps === 1) c.interval = grade === "easy" ? 2 : 1;
  else if (c.reps === 2) c.interval = grade === "easy" ? 5 : 3;
  else c.interval = Math.round(c.interval * c.ease * (grade === "easy" ? 1.3 : 1));
  c.due = now + c.interval * 86400000;
  return c;
}

// bir kelimenin kartı: kendi id'si ya da birleştirilmiş ikizinin id'si altında durabilir
export function cardOf(srs, v) {
  if (!srs || !v) return undefined;
  if (srs[v.id]) return srs[v.id];
  for (const k of v.aka || []) if (srs[k]) return srs[k];
  return undefined;
}

// id'den türeyen sabit "karışık" sıra: alfabetik yığılma olmaz, ama sıra her açılışta aynı kalır
export function stableRank(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return h >>> 0;
}

export const VOCAB_SESSION = 24, VOCAB_NEW = 14;
/* Bir oturumluk kelime destesi.
   - Vakti gelen kartlar SEVİYEDEN BAĞIMSIZ gelir (seviye değişince eski kelimeler kaybolmaz).
   - Oturum en çok `size` kart: uzun aradan dönene yüzlerce kart yığılmaz. Önce hâlâ
     hatırlanma ihtimali yüksek olanlar (gecikmesi aralığına göre küçük olanlar) gelir.
   - Yeni kelimelerin ~%70'i kendi seviyesinden, kalanı bir alttan; alfabetik değil. */
export function buildVocabSession(srs, pool, level, { size = VOCAB_SESSION, maxNew = VOCAB_NEW, now = Date.now() } = {}) {
  const lv = Math.max(0, lvIndex(level));
  const due = [], waiting = [], own = [], below = [];
  for (const v of pool) {
    const card = cardOf(srs, v);
    if (card) {
      if (card.due <= now) due.push({ id: v.id, late: (now - card.due) / (Math.max(card.interval || 0, 0.01) * 86400000) });
      else waiting.push({ id: v.id, due: card.due });
      continue;
    }
    const vi = lvIndex(v.lv);
    if (vi === lv) own.push(v.id);
    else if (vi === lv - 1) below.push(v.id);
  }
  due.sort((a, b) => a.late - b.late);
  const take = due.slice(0, size).map((x) => x.id);
  const nNew = due.length > size ? 0 : Math.min(maxNew, size - take.length);
  const rank = (a, b) => stableRank(a) - stableRank(b);
  own.sort(rank); below.sort(rank);
  let nOwn = Math.min(own.length, Math.ceil(nNew * 0.7));
  const nBelow = Math.min(below.length, nNew - nOwn);
  nOwn = Math.min(own.length, nNew - nBelow);
  const fresh = [...own.slice(0, nOwn), ...below.slice(0, nBelow)].sort(rank);
  const ids = [...take, ...fresh];
  // yapacak bir şey yoksa serbest tekrar: vakti en yakın kartlar, takvimi BOZMADAN
  const practice = ids.length === 0;
  if (practice) ids.push(...waiting.sort((a, b) => a.due - b.due).slice(0, maxNew).map((x) => x.id));
  return { ids, practice, dueTotal: due.length, freshCount: fresh.length };
}

/* Soru destelerinden (YDS tipleri) bir oturumluk seçim: önce çözülmemişler, karışık sırada.
   Doğru yapılan soru "çözüldü" sayılır; yanlış yapılan havuzda kalır ve geri gelir. */
export function pickSession(items, isDone, n = 10, rnd = Math.random) {
  const mix = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const open = items.filter((x) => !isDone(x));
  const set = mix(open).slice(0, n);
  if (set.length < n) set.push(...mix(items.filter(isDone)).slice(0, n - set.length));
  return set;
}

/* ============================================================
   SPEECH  (browser Text-to-Speech — no audio files needed)
============================================================ */
export function speechSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}
// cihazdaki en doğal sesi seç (Edge/Chrome'un "Natural/Online" sesleri > Google > sistem)
const VOICE_HINTS = [/natural|neural/i, /online/i, /google (uk|us) english/i, /samantha|daniel|serena|karen|ava|allison/i, /google/i];
// ses: "f1" / "m1" / "m2" — diyaloglarda konuşanlar ayrışsın diye cinsiyetine uyan ses aranır, bulunamazsa perde değişir
const CINS = { f: /female|samantha|zira|jenny|libby|sonia|aria|susan|karen|kate|hazel|serena|moira|tessa|natasha|emma|ava|michelle/i, m: /\bmale|daniel|david|guy|ryan|james|george|mark|thomas|alex|fred|liam|william|christopher|eric|roger|oliver/i };
export function pickVoice(voices, lang, ses) {
  const norm = (x) => (x || "").replace("_", "-").toLowerCase();
  const exact = voices.filter((v) => norm(v.lang) === norm(lang));
  const pool = exact.length ? exact : voices.filter((v) => norm(v.lang).startsWith(lang.slice(0, 2).toLowerCase()));
  if (!pool.length) return null;
  const uy = ses ? CINS[ses[0]] : null, karsi = ses ? CINS[ses[0] === "f" ? "m" : "f"] : null;
  const score = (v) => { const i = VOICE_HINTS.findIndex((re) => re.test(v.name || "")); return (i < 0 ? VOICE_HINTS.length : i) - (uy && uy.test(v.name || "") ? 20 : 0) + (karsi && karsi.test(v.name || "") && !(uy && uy.test(v.name || "")) ? 10 : 0); };
  return [...pool].sort((a, b) => score(a) - score(b))[0];
}
// uzun metni cümlelere böl: Chrome tek parça uzun seslendirmeyi ~15 sn'de kesebiliyor
export function speechChunks(text, max = 150) {
  const parts = String(text || "").replace(/\s+/g, " ").match(/[^.!?…]+[.!?…]*["”’')\]]*\s*/g) || [];
  const out = [];
  for (let p of parts) {
    while (p.length > max + 40) {                       // çok uzun tek cümle: virgülden böl
      const cut = Math.max(p.lastIndexOf(", ", max), p.lastIndexOf("; ", max), p.lastIndexOf(" — ", max));
      if (cut < 40) break;
      out.push(p.slice(0, cut + 1)); p = p.slice(cut + 1);
    }
    const last = out[out.length - 1];
    if (last && last.length < 40 && (last + p).length <= max) out[out.length - 1] = last + p;
    else out.push(p);
  }
  return out.map((x) => x.trim()).filter(Boolean);
}
let speakToken = 0;
export function speak(text, { lang = "en-US", rate = 0.95, onend, voice: ses } = {}) {
  const token = ++speakToken;
  let ended = false, guard = null;
  const finish = () => { if (ended || token !== speakToken) return; ended = true; clearTimeout(guard); onend && onend(); };
  const chunks = speechChunks(text);
  if (!speechSupported() || !chunks.length) { setTimeout(finish, 0); return; }
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const voice = pickVoice(synth.getVoices(), lang, ses);
    // bazı cihazlarda "bitti" olayı hiç gelmiyor: tahmini süre dolunca akış yine de ilerlesin
    const words = String(text).split(/\s+/).length;
    guard = setTimeout(finish, ((words / (1.9 * rate)) + chunks.length * 0.5 + 6) * 1000);
    chunks.forEach((c, i) => {
      const u = new SpeechSynthesisUtterance(c);
      u.lang = lang; u.rate = rate; u.pitch = { f1: 1.1, m1: 0.9, m2: 0.78 }[ses] || 1;
      if (voice) u.voice = voice;
      if (i === chunks.length - 1) u.onend = finish;
      u.onerror = finish;
      synth.speak(u);
    });
  } catch { finish(); }
}
// iOS/Safari ilk seslendirmeyi yalnız kullanıcı dokunuşu içinde kabul eder: sessiz bir selamla kilidi aç
export function primeVoice() {
  if (!speechSupported()) return;
  try { const u = new SpeechSynthesisUtterance("ok"); u.volume = 0; u.lang = "en-US"; window.speechSynthesis.speak(u); } catch { /* sessizce geç */ }
}
export function stopSpeak() { speakToken++; if (speechSupported()) window.speechSynthesis.cancel(); }

/* ============================================================
   useStore — the persistent app store hook
============================================================ */
// "auto": telefonun/bilgisayarın koyu-açık tercihini izler
const darkQuery = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null);
export function themeOf(settings) {
  const th = settings && settings.theme;
  if (th === "light" || th === "dark") return th;
  const q = darkQuery();
  return q && !q.matches ? "light" : "dark";
}
export function useTheme(settings) {
  const [, tick] = useState(0);
  useEffect(() => {
    const q = darkQuery(), f = () => tick((n) => n + 1);
    if (!q || !q.addEventListener) return;
    q.addEventListener("change", f);
    return () => q.removeEventListener("change", f);
  }, []);
  return themeOf(settings);
}

export function useStore() {
  const [state, setState] = useState(loadState);
  const stateRef = useRef(state);
  stateRef.current = state;

  // persist on every change
  useEffect(() => { if (typeof localStorage !== "undefined") yedekle(); }, []);
  useEffect(() => { persist(state); }, [state]);

  const update = useCallback((fn) => {
    setState((s) => {
      const next = fn(s);
      return next === s ? s : next;
    });
  }, []);

  // daily streak: call whenever the user is active.
  // Forgiving: a single missed day is auto-covered by a streak-freeze if available.
  // Freezes refill +1 per calendar week (capped at 2). No blame, no fake pressure.
  const touchStreak = useCallback(() => {
    update((s) => {
      const t = todayStr();
      // weekly freeze refill
      let sf = s.streakFreeze || { available: 1, lastRefill: "", justFroze: false };
      const wk = weekKey(t);
      if (sf.lastRefill !== wk) sf = { ...sf, available: Math.min(2, (sf.available || 0) + 1), lastRefill: wk };
      const d = dayDiff(s.streak.last, t);
      if (d <= 0) return sf === s.streakFreeze ? s : { ...s, streakFreeze: sf };   // aynı gün (ya da saat dilimi geri aldı)
      let count, froze = false;
      if (s.streak.last == null) count = 1;
      else if (d === 1) count = s.streak.count + 1;
      else if (d === 2 && (sf.available || 0) > 0) { count = s.streak.count + 1; sf = { ...sf, available: sf.available - 1 }; froze = true; }
      else count = 1;
      return { ...s, streak: { count, last: t }, streakFreeze: { ...sf, justFroze: froze } };
    });
  }, [update]);
  const clearFreezeNotice = useCallback(() => update((s) =>
    (s.streakFreeze && s.streakFreeze.justFroze) ? { ...s, streakFreeze: { ...s.streakFreeze, justFroze: false } } : s), [update]);

  // daily question goal + weekly activity log (resets progress on a new day)
  const addProgress = useCallback((n = 1) => update((s) => {
    const t = todayStr();
    const dg = s.dailyGoal || { target: 20, dateKey: "", progress: 0 };
    const target = dg.target || 20;
    const before = dg.dateKey === t ? (dg.progress || 0) : 0;
    const progress = before + n;
    const justCompleted = (before < target && progress >= target) || (dg.dateKey === t && dg.justCompleted);
    const wl = pruneWeekly({ ...(s.weeklyLog || {}) });
    wl[t] = (wl[t] || 0) + n;
    return { ...s, dailyGoal: { target, dateKey: t, progress, justCompleted }, weeklyLog: wl };
  }), [update]);
  const setDailyGoal = useCallback((target) => update((s) => {
    const t = todayStr();
    const dg = s.dailyGoal || { target: 20, dateKey: t, progress: 0 };
    return { ...s, dailyGoal: { ...dg, target, dateKey: dg.dateKey || t } };
  }), [update]);
  const clearGoalCelebration = useCallback(() => update((s) =>
    (s.dailyGoal && s.dailyGoal.justCompleted) ? { ...s, dailyGoal: { ...s.dailyGoal, justCompleted: false } } : s), [update]);

  // milestone achievements (ids); seed silently for existing users
  const unlockAchievements = useCallback((ids) => update((s) => {
    const have = new Set(s.achievements || []);
    const add = (ids || []).filter((id) => !have.has(id));
    if (!add.length) return s;
    return { ...s, achievements: [...(s.achievements || []), ...add] };
  }), [update]);
  const seedAchievements = useCallback((ids) => update((s) =>
    s.achievementsSeeded ? s : { ...s, achievements: Array.from(new Set([...(s.achievements || []), ...(ids || [])])), achievementsSeeded: true }), [update]);

  // per-grammar-topic accuracy (Konu Kütüphanesi); defensive on s.topicStats
  const recordTopic = useCallback((topicId, isCorrect) => update((s) => {
    if (!topicId) return s;
    const ts = s.topicStats || {};
    const prev = ts[topicId] || { seen: 0, correct: 0 };
    return { ...s, topicStats: { ...ts, [topicId]: { seen: prev.seen + 1, correct: prev.correct + (isCorrect ? 1 : 0) } } };
  }), [update]);

  // award(points, isCorrect, combo) — combo passed from session
  const award = useCallback((points, isCorrect, combo = 0) => {
    update((s) => {
      const r = rollDaily(s);
      const total = r.total + 1;
      if (!isCorrect) return { ...r, total };
      const mult = combo >= 3 ? 2 : 1;
      const gain = points * mult;
      const nc = combo + 1;
      return {
        ...r,
        total,
        correct: r.correct + 1,
        xp: r.xp + gain,
        bestCombo: Math.max(r.bestCombo, nc),
        daily: { ...r.daily, xp: r.daily.xp + gain },
      };
    });
  }, [update]);

  // increment a per-day task counter (resets automatically each day)
  const bumpDaily = useCallback((key, n = 1) => update((s) => {
    const r = rollDaily(s);
    return { ...r, daily: { ...r.daily, [key]: (r.daily[key] || 0) + n } };
  }), [update]);

  const setLevel = useCallback((lv) => update((s) => ({ ...s, level: lv })), [update]);

  const gradeCard = useCallback((cardId, grade, aka) => {
    update((s) => {
      const card = schedule(cardOf(s.srs, { id: cardId, aka }), grade);
      return { ...s, srs: { ...s.srs, [cardId]: card } };
    });
  }, [update]);

  // kelimeleri tekrar destesine ekle (Konuşma Sınavı raporundan); zaten destede olana dokunma
  const addWords = useCallback((ids) => update((s) => {
    const add = (ids || []).filter((id) => !s.srs[id]);
    if (!add.length) return s;
    const srs = { ...s.srs };
    for (const id of add) srs[id] = newCard();
    return { ...s, srs };
  }), [update]);

  // bir konuşma sınavının ölçümlerini geçmişe yaz (en son 60 deneme)
  const recordSpeaking = useCallback((run) => update((s) => {
    const runs = [...((s.speaking && s.speaking.runs) || []), run].slice(-60), r = rollDaily(s);
    return { ...r, speaking: { runs }, daily: { ...r.daily, konus: (r.daily.konus || 0) + 1 } };
  }), [update]);

  /* ---------- kitaplık, sözlük, cümle, deneme, plan ---------- */
  const setBook = useCallback((id, v) => update((s) => {
    const old = (s.kitap || {})[id] || {};
    if (old.c === v.c && old.p === v.p) return s;
    return { ...s, kitap: { ...(s.kitap || {}), [id]: { ...old, ...v, t: Date.now() } } };
  }), [update]);
  const finishChapter = useCallback((id, bi, words, toplam) => update((s) => {
    const old = (s.kitap || {})[id] || { c: bi, p: 0 }, ok = old.ok || [];
    if (ok.includes(bi)) return s;
    const r = rollDaily(s);
    return { ...r, okunan: (s.okunan || 0) + words, kitap: { ...(s.kitap || {}), [id]: { ...old, ok: [...ok, bi], t: Date.now(), ...(toplam && ok.length + 1 >= toplam ? { son: 1 } : {}) } }, daily: { ...r.daily, read: (r.daily.read || 0) + words } };
  }), [update]);
  // soru dışı çalışma (okuma, dikte) için XP: doğruluk oranına karışmaz, günlük hedefe sayılır
  const addXp = useCallback((n, soru = 3) => { update((s) => { const r = rollDaily(s); return { ...r, xp: r.xp + n, daily: { ...r.daily, xp: r.daily.xp + n } }; }); addProgress(soru); }, [update, addProgress]);
  // sözlükten ya da kitaptan kelime ekle: hazır destede varsa onun kartı açılır, yoksa kendi kartı oluşur
  const addCard = useCallback((k, baglam) => {
    const w = String(k.w).trim(), v = VOCAB.find((x) => x.w.toLowerCase() === w.toLowerCase());
    const kart = v ? null : { id: "u-" + w.toLowerCase().replace(/\s+/g, "-"), lv: k.lv || "B2", w, pos: k.pos || "", tr: k.tr, ex: k.ex || w };
    if (kart) mergeVocab(VOCAB, [kart]);
    const id = v ? v.id : kart.id;
    update((s) => ({ ...s,
      kart: kart ? { ...(s.kart || {}), [id]: kart } : s.kart,
      srs: cardOf(s.srs, v || kart) ? s.srs : { ...s.srs, [id]: newCard() },
      baglam: baglam && baglam.ex ? { ...(s.baglam || {}), [id]: baglam } : s.baglam }));
  }, [update]);
  const addSentences = useCallback((lv, adim, n, ok) => update((s) => {
    const c = s.cumle || { at: {}, n: 0, ok: 0 }, r = rollDaily(s);
    return { ...r, cumle: { at: { ...c.at, [lv]: ((c.at || {})[lv] || 0) + adim }, n: (c.n || 0) + n, ok: (c.ok || 0) + ok }, daily: { ...r.daily, cumle: (r.daily.cumle || 0) + n } };
  }), [update]);
  // Yanlış Defteri: yanlış yapılan soru yazılır; araya gün girerek iki kez doğru bilinince geçmişe taşınır
  const logMiss = useCallback((m) => update((s) => yanlisYaz(s, m)), [update]);
  const hitMiss = useCallback((k, dogru) => update((s) => {
    if (!(s.yanlis || {})[k]) return s;
    const r = rollDaily(yanlisYokla(s, k, dogru));
    return { ...r, daily: { ...r.daily, defter: (r.daily.defter || 0) + 1 } };
  }), [update]);
  // bir sorunun cevabı: geçmişe ve alt beceriye işlenir
  const kaydet = useCallback((k, dogru, o) => update((s) => cevapYaz(s, k, dogru, o)), [update]);
  const dersBitir = useCallback((id, o) => update((s) => { const r = rollDaily(dersYaz(s, id, o)); return o.bitti ? { ...r, daily: { ...r.daily, grammar: (r.daily.grammar || 0) + 1 } } : r; }), [update]);
  const setAlan = useCallback((k, v) => update((s) => ({ ...s, [k]: typeof v === "function" ? v(s[k]) : v })), [update]);   // test, basla, oturum, taslak
  const bildir = useCallback((k) => update((s) => ((s.bildirim || []).includes(k) ? s : { ...s, bildirim: [...(s.bildirim || []), k].slice(-200) })), [update]);
  const setExam = useCallback((open) => update((s) => ({ ...s, deneme: { runs: (s.deneme && s.deneme.runs) || [], open } })), [update]);
  const finishExam = useCallback((run) => update((s) => { const r = rollDaily(s); return { ...r, deneme: { runs: [...((s.deneme && s.deneme.runs) || []), run].slice(-60), open: null }, daily: { ...r.daily, deneme: (r.daily.deneme || 0) + 1 } }; }), [update]);
  const seen = useCallback((w) => update((s) => ((s.sonKelime || [])[0] === w ? s : { ...s, sonKelime: [w, ...(s.sonKelime || []).filter((x) => x !== w)].slice(0, 24) })), [update]);
  const setPlan = useCallback((plan) => update((s) => ({ ...s, plan })), [update]);

  const markDone = useCallback((key) => update((s) => ({ ...s, done: { ...s.done, [key]: true } })), [update]);

  // per-question-type accuracy tally (defensive on s.stats); feeds Gelişim Raporu
  const recordStat = useCallback((type, isCorrect) => update((s) => {
    const stats = s.stats || {};
    const prev = stats[type] || { c: 0, t: 0 };
    return { ...s, stats: { ...stats, [type]: { c: prev.c + (isCorrect ? 1 : 0), t: prev.t + 1 } } };
  }), [update]);

  // add completed focus minutes (defensive on s.focusMinutes)
  const addFocusMinutes = useCallback((min) => update((s) => {
    const m = Math.max(0, Math.floor(min || 0));
    if (!m) return s;
    return { ...s, focusMinutes: (s.focusMinutes || 0) + m };
  }), [update]);

  const setSetting = useCallback((k, v) =>
    update((s) => ({ ...s, settings: { ...s.settings, [k]: v } })), [update]);

  // support prompt: stamp last-shown (preserve dismissed) / dismiss permanently
  const noteSupportShown = useCallback(() => update((s) => ({
    ...s, supportPrompt: { ...(s.supportPrompt || { dismissed: false }), lastShown: Date.now() },
  })), [update]);
  const dismissSupport = useCallback(() => update((s) => ({
    ...s, supportPrompt: { ...(s.supportPrompt || { lastShown: 0 }), dismissed: true },
  })), [update]);

  const resetProgress = useCallback(() => setState(defaultState()), []);

  return { state, touchStreak, clearFreezeNotice, award, bumpDaily, addProgress, setDailyGoal, clearGoalCelebration, unlockAchievements, seedAchievements, recordTopic, setLevel, gradeCard, markDone, recordStat, addWords, recordSpeaking, setBook, finishChapter, addXp, addCard, addSentences, logMiss, hitMiss, kaydet, dersBitir, setAlan, bildir, setExam, finishExam, setPlan, seen, addFocusMinutes, noteSupportShown, dismissSupport, setSetting, resetProgress };
}

/* ============================================================
   WRITING FEEDBACK
   1) analyzeWriting — fully offline heuristic (works for everyone)
   2) scoreWithAI — optional, uses the user's OWN Anthropic key
============================================================ */
const LINKERS = [
  "however", "moreover", "therefore", "for example", "for instance", "in addition",
  "on the other hand", "on the one hand", "firstly", "secondly", "finally",
  "in conclusion", "although", "whereas", "furthermore", "nevertheless", "despite",
  "while", "because", "such as", "overall", "in contrast", "as a result", "admittedly",
];
const STOP = new Set(
  "the a an and or but of to in on at for with is are was were be been being this that these those it its as by from have has had will would can could should about into than then so very more most much many".split(" ")
);

export function analyzeWriting(text, item, lang = "tr") {
  const en = lang === "en";
  const clean = (text || "").trim();
  const words = clean ? clean.split(/\s+/) : [];
  const wc = words.length;
  const sentences = clean ? clean.split(/[.!?]+/).map((x) => x.trim()).filter(Boolean) : [];
  const sc = sentences.length;
  const paras = clean ? clean.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean) : [];
  const pc = paras.length || (clean ? 1 : 0);
  const avgLen = sc ? Math.round((wc / sc) * 10) / 10 : 0;
  const longSentences = sentences.filter((s) => s.split(/\s+/).length > 40).length;
  const lower = " " + clean.toLowerCase().replace(/\s+/g, " ") + " ";
  const linkersUsed = LINKERS.filter((l) => lower.includes(" " + l + " ") || lower.includes(" " + l + ","));
  const freq = {};
  for (const w of words) {
    const k = w.toLowerCase().replace(/[^a-zçğıiöşü]/gi, "");
    if (k.length > 4 && !STOP.has(k)) freq[k] = (freq[k] || 0) + 1;
  }
  const repeats = Object.entries(freq).filter(([, n]) => n >= 4)
    .sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w, n]) => ({ w, n }));
  const minW = (item && item.minWords) || 0;

  let score = 5;
  if (minW && wc >= minW) score += 1;
  if (minW && wc < minW * 0.7) score -= 1;
  if (pc >= 3) score += 0.5;
  if (pc <= 1 && wc > 80) score -= 0.5;
  if (linkersUsed.length >= 4) score += 1; else if (linkersUsed.length <= 1) score -= 0.5;
  if (avgLen >= 12 && avgLen <= 24) score += 0.5;
  if (longSentences >= 2) score -= 0.5;
  if (repeats.length >= 2) score -= 0.5;
  score = Math.max(4, Math.min(8, score));
  const band = score.toFixed(1);

  const notes = [];
  if (minW && wc < minW) notes.push(en
    ? `Target ${minW} words; currently ${wc}. Add about ${minW - wc} more — falling short loses marks in the exam.`
    : `Hedef ${minW} kelime; şu an ${wc}. Yaklaşık ${minW - wc} kelime daha ekle — eksik uzunluk sınavda puan kırar.`);
  if (pc <= 1 && wc > 80) notes.push(en
    ? "The text looks like a single paragraph. Split ideas into separate paragraphs (intro / body / conclusion)."
    : "Metin tek paragraf görünüyor. Fikirleri ayrı paragraflara böl (giriş / gövde / sonuç).");
  if (linkersUsed.length <= 2) notes.push(en
    ? "Low linker variety. Add transitions like however, moreover, on the other hand, for example."
    : "Bağlaç çeşitliliği düşük. however, moreover, on the other hand, for example gibi geçişler ekle.");
  if (longSentences >= 2) notes.push(en
    ? "There are very long sentences (40+ words). Split some of them; excessive length hurts clarity."
    : "Çok uzun cümleler var (40+ kelime). Bazılarını böl; aşırı uzunluk netliği düşürür.");
  if (repeats.length) notes.push(en
    ? "Frequently repeated words: " + repeats.map((r) => r.w).join(", ") + ". Vary them with synonyms."
    : "Sık tekrarlanan kelimeler: " + repeats.map((r) => r.w).join(", ") + ". Eşanlamlılarla çeşitlendir.");
  if (avgLen && avgLen < 8) notes.push(en
    ? "Sentences are very short/simple. Combine some with linkers to show structural variety."
    : "Cümleler çok kısa/basit. Bazılarını bağlaçlarla birleştirip yapı çeşitliliği göster.");
  if (!notes.length) notes.push(en
    ? "The basics look good. Now focus on depth of content and quality of examples."
    : "Temel ölçütler iyi görünüyor. Artık içerik derinliğine ve örnek kalitesine odaklan.");
  return { wc, sc, pc, avgLen, longSentences, linkersUsed, repeats, band, notes, minW };
}

/* Model zinciri: ilki çalışmazsa (ad emekli olduysa / parametre reddedildiyse) sıradaki denenir.
   Yeni modeller cevaptan önce düşünür ve bu da max_tokens'tan yer: `pad` o payı ekler. */
export const AI_CHAIN = [
  { model: "claude-sonnet-5-6", pad: 2400, extra: { output_config: { effort: "low" } } },
  { model: "claude-sonnet-4-6", pad: 0, extra: {} },
];
export async function askClaude({ system, user, apiKey, maxTokens = 1024 }) {
  let last = null;
  for (const m of AI_CHAIN) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({ model: m.model, max_tokens: maxTokens + m.pad, system, messages: [{ role: "user", content: user }], ...m.extra }),
    });
    if (res.ok) {
      const data = await res.json();
      const txt = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
      if (txt) return txt;
      last = new Error("API · " + (data.stop_reason || "empty"));
      continue;
    }
    let detail = "";
    try { const j = await res.json(); detail = (j.error && j.error.message) || ""; } catch (e) { /* gövde yok */ }
    last = new Error("API " + res.status + (detail ? " · " + detail : ""));
    if (res.status !== 404 && res.status !== 400) break;   // anahtar/kota sorunu: başka model denemenin anlamı yok
  }
  throw last;
}

export async function scoreWithAI({ text, item, apiKey, lang = "tr" }) {
  const isToefl = item && item.exam && item.exam.includes("TOEFL");
  const isIelts = item && item.exam && item.exam.includes("IELTS");
  const exam = isToefl && !isIelts ? "TOEFL iBT" : isIelts ? "IELTS Academic" : (lang === "en" ? "academic English" : "akademik İngilizce");
  const user =
    "GÖREV TÜRÜ: " + (item ? item.type : "") + "\nSORU: " + (item ? item.prompt : "") +
    "\n\nÖĞRENCİ CEVABI:\n" + text;
  // görev kendi çıktı biçimini tarif ediyorsa (Puan: X/30, X/10) rubrik başlıklarını dayatma
  if (item && item.brief) {
    const system = lang === "en"
      ? "You are an experienced " + exam + " examiner. Follow the output format requested in the task exactly. Write feedback in ENGLISH, brief and concrete."
      : "Sen deneyimli bir " + exam + " değerlendiricisisin. Görevde istenen çıktı biçimine aynen uy. Geri bildirimi TÜRKÇE, kısa ve somut yaz.";
    return askClaude({ system, user, apiKey });
  }
  const scale = isToefl && !isIelts ? "0-5 (TOEFL iBT 2026 yazma rubriği)" : "0-9 (IELTS band)";
  const system = lang === "en"
    ? "You are an experienced " + exam + " writing examiner. Evaluate how well the student met the task. " +
      "Write all feedback in ENGLISH; use English wrong→right pairs in correction examples. Be brief and concrete. " +
      "Answer with exactly these headings:\n" +
      "1) Estimated score [" + scale + "] (one-line rationale)\n" +
      "2) Task Response\n3) Coherence & Cohesion\n4) Lexical Resource\n" +
      "5) Grammar & Accuracy\n6) 3 concrete fixes (wrong → right)\n7) 2 suggestions for next time"
    : "Sen deneyimli bir " + exam + " yazma değerlendiricisisin. Öğrencinin görevi nasıl karşıladığını değerlendir. " +
      "Açıklamaları TÜRKÇE yaz; düzeltme örneklerinde İngilizce yanlış→doğru biçimini kullan. Kısa ve somut ol. " +
      "Tam olarak şu başlıklarla yanıtla:\n" +
      "1) Tahmini puan [" + scale + "] (tek satır gerekçe)\n" +
      "2) Görev Karşılama\n3) Tutarlılık & Bağdaşıklık\n4) Sözcük Dağarcığı\n" +
      "5) Dilbilgisi & Doğruluk\n6) Düzeltilecek 3 somut hata (yanlış → doğru)\n7) Sonraki sefer için 2 öneri";
  return askClaude({ system, user, apiKey, maxTokens: 1400 });
}

/* ============================================================
   EXTERNAL CONTENT  (Option 2)
   Fetch a content.json at startup and merge it into the catalog.
   Edit the file (e.g. on GitHub) -> everyone updates, no redeploy.
============================================================ */
// Default content source. Put your OWN raw content.json URL here (e.g.
// https://raw.githubusercontent.com/<user>/<repo>/main/content.json) and the
// app will load it for every visitor. Leaving it "" disables remote content.
// (Can also be overridden per-device in Ayarlar > İçerik kaynağı.)
export const CONTENT_URL = HAM(DAL) + "content.json";

const _isStr = (x) => typeof x === "string" && x.length > 0;
const _validItems = (items) =>
  Array.isArray(items) && items.length > 0 &&
  items.every((q) => _isStr(q.q) && Array.isArray(q.opts) && q.opts.length >= 2 &&
    Number.isInteger(q.ans) && q.ans >= 0 && q.ans < q.opts.length);
const _validVocab = (v) => _isStr(v.id) && _isStr(v.lv) && _isStr(v.w) && _isStr(v.tr);
const _validListening = (l) => _isStr(l.id) && _isStr(l.lv) && _isStr(l.title) && _isStr(l.script) && _validItems(l.items);
const _validArticle = (a) => _isStr(a.id) && _isStr(a.lv) && _isStr(a.title) && _isStr(a.body) && _validItems(a.items);
const _validBlanks = (blanks) =>
  Array.isArray(blanks) && blanks.length > 0 &&
  blanks.every((b) => Array.isArray(b.opts) && b.opts.length >= 2 &&
    Number.isInteger(b.ans) && b.ans >= 0 && b.ans < b.opts.length);
const _validCloze = (c) => _isStr(c.id) && _isStr(c.lv) && _isStr(c.title) && _isStr(c.text) && _validBlanks(c.blanks);
const _validRestate = (r) => _isStr(r.id) && _isStr(r.lv) && _isStr(r.stem) &&
  Array.isArray(r.opts) && r.opts.length >= 2 &&
  Number.isInteger(r.ans) && r.ans >= 0 && r.ans < r.opts.length;
const _validOddout = (o) => _isStr(o.id) && _isStr(o.lv) &&
  Array.isArray(o.sentences) && o.sentences.length >= 2 && o.sentences.every(_isStr) &&
  Number.isInteger(o.ans) && o.ans >= 0 && o.ans < o.sentences.length;
const _validOpts4 = (opts, ans) => Array.isArray(opts) && opts.length >= 2 && opts.every(_isStr) &&
  Number.isInteger(ans) && ans >= 0 && ans < opts.length;
const _validDialogue = (d) => _isStr(d.id) && _isStr(d.lv) &&
  Array.isArray(d.lines) && d.lines.length >= 2 && d.lines.every((ln) => _isStr(ln.sp) && _isStr(ln.t)) &&
  Number.isInteger(d.blankIndex) && d.blankIndex >= 0 && d.blankIndex < d.lines.length &&
  _validOpts4(d.opts, d.ans);
const _validParacomp = (p) => _isStr(p.id) && _isStr(p.lv) && _isStr(p.text) && p.text.includes("----") &&
  _validOpts4(p.opts, p.ans);
const _validTranslate = (t) => _isStr(t.id) && _isStr(t.lv) && _isStr(t.source) &&
  (t.dir === "en2tr" || t.dir === "tr2en") && _validOpts4(t.opts, t.ans);
const _validToeflInt = (t) => _isStr(t.id) && _isStr(t.lv) &&
  (t.type === "writing" || t.type === "speaking") &&
  t.reading && _isStr(t.reading.title) && _isStr(t.reading.body) &&
  t.lecture && _isStr(t.lecture.body) && _isStr(t.prompt) &&
  Array.isArray(t.keyPoints) && t.keyPoints.length >= 1 && t.keyPoints.every(_isStr);
const _validParaphrase = (p) => _isStr(p.id) && _isStr(p.lv) && _isStr(p.source) && _isStr(p.instruction);
const _validErrorhunt = (e) => _isStr(e.id) && _isStr(e.lv) && _isStr(e.text) &&
  Array.isArray(e.errors) && e.errors.length >= 1 &&
  e.errors.every((x) => _isStr(x.find) && _isStr(x.fix) && _isStr(x.tr));
const _validConnector = (c) => _isStr(c.id) && _isStr(c.lv) && _isStr(c.left) && _isStr(c.right) && _validOpts4(c.opts, c.ans);
const _validGrammar = (g) => _isStr(g.id) && _isStr(g.lv) && _isStr(g.title) && _isStr(g.exp) && _validItems(g.items);
const _validWriting = (w) => _isStr(w.id) && _isStr(w.lv) && _isStr(w.type) && _isStr(w.prompt) && Number.isInteger(w.minWords);

function mergeById(target, incoming, validate) {
  if (!Array.isArray(incoming)) return 0;
  const have = new Set(target.map((x) => x.id));
  let n = 0;
  for (const item of incoming) {
    if (item && validate(item) && !have.has(item.id)) { target.push(item); have.add(item.id); n++; }
  }
  return n;
}

/* Kelimeler id'ye göre değil KELİMEYE göre tekilleşir: çekirdek listedeki "water" ile
   content.json'daki "water" iki ayrı kart olmasın. Aynı kelime + aynı tür ise yeni kart
   açılmaz; güncel seviye/karşılık alınır, eski id (ve ilerleme) korunur. */
const _posSet = (pos) => new Set(String(pos || "").toLowerCase().match(/[a-z]+/g) || []);
const _samePos = (a, b) => { const A = _posSet(a.pos), B = _posSet(b.pos); if (!A.size || !B.size) return true; for (const x of A) if (B.has(x)) return true; return false; };
const _wkey = (w) => String(w || "").trim().toLowerCase();
export function mergeVocab(target, incoming) {
  if (!Array.isArray(incoming)) return 0;
  const have = new Set(), byWord = new Map();
  const index = (v) => { have.add(v.id); (v.aka || []).forEach((k) => have.add(k)); const k = _wkey(v.w); if (byWord.has(k)) byWord.get(k).push(v); else byWord.set(k, [v]); };
  target.forEach(index);
  let n = 0;
  for (const item of incoming) {
    if (!item || !_validVocab(item) || have.has(item.id)) continue;
    const twin = (byWord.get(_wkey(item.w)) || []).find((x) => _samePos(x, item));
    if (twin) {
      twin.aka = [...(twin.aka || []), item.id]; have.add(item.id);
      twin.lv = item.lv; twin.tr = item.tr; twin.pos = item.pos || twin.pos; if (item.ex) twin.ex = item.ex;
      continue;
    }
    target.push(item); index(item); n++;
  }
  return n;
}

// "no-cache" = "değişti mi?" diye sor; değişmediyse ~1,4 MB yeniden inmez (304).
// Bağlantı yoksa ya da GitHub yoğunsa tarayıcıdaki son sağlam kopyayla devam et.
async function fetchContent(url) {
  if (DAL !== "main" && url.startsWith(HAM(DAL))) { try { const r = await fetch(url, { cache: "no-cache" }); if (r.ok) return await r.json(); } catch { /* önizleme dalı yoksa ana içerik */ } url = url.replace(HAM(DAL), HAM("main")); }
  try {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  } catch (e) {
    let old = null;
    try { old = await fetch(url, { cache: "force-cache" }); } catch { /* önbellekte de yok */ }
    if (!old || !old.ok) throw e;
    return old.json();
  }
}

// fetch + merge; mutates the catalog arrays in place (modules read them live)
export async function loadExternalContent(url) {
  const report = { total: 0, error: null };
  if (!url) { report.error = "no-url"; return report; }
  const SOURCES = [
    ["listening", LISTENING, _validListening], ["articles", ARTICLES, _validArticle],
    ["cloze", CLOZE, _validCloze], ["acloze", ACLOZE, _validCloze],
    ["restate", RESTATE, _validRestate], ["oddout", ODDOUT, _validOddout], ["oddxray", ODDXRAY, _validOddout],
    ["dialogue", DIALOGUE, _validDialogue], ["paracomp", PARACOMP, _validParacomp],
    ["translate", TRANSLATE, _validTranslate], ["connector", CONNECTOR, _validConnector],
    ["toeflIntegrated", TOEFL_INTEGRATED, _validToeflInt], ["toeflint", TOEFL_INTEGRATED, _validToeflInt],
    ["paraphrase", PARAPHRASE, _validParaphrase], ["errorhunt", ERRORHUNT, _validErrorhunt],
    ["grammar", GRAMMAR, _validGrammar], ["writing", WRITING, _validWriting],
  ];
  try {
    const data = await fetchContent(url);
    report.vocab = mergeVocab(VOCAB, data.vocab);
    report.total += report.vocab;
    for (const [key, target, valid] of SOURCES) {
      const n = mergeById(target, data[key], valid);
      report[key] = n; report.total += n;
    }
  } catch (e) { report.error = (e && e.message) || "yükleme hatası"; }
  // C1/C2 boşluğunu kapatan ek kelimeler: aynı deponun kaynak/ klasöründe
  try { report.ek = mergeVocab(VOCAB, (await fetchContent(url.replace(/content\.json.*$/, "kaynak/kelime-ek.json"))).vocab); report.total += report.ek; } catch { /* yoksa ana içerikle devam */ }
  return report;
}
// kullanıcının sözlükten eklediği kelimeler açılışta havuza katılır: tekrar destesi ve liste onları da görür
export function restoreCards(state) { mergeVocab(VOCAB, Object.values((state && state.kart) || {})); }
