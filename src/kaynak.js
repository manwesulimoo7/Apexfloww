/* ============================================================
   APEXFLOW :: KAYNAK — kitaplık, sözlük, cümle bankası, denemeler
   Büyük veri uygulamaya gömülmez: içerik deposundaki kaynak/ klasöründen
   gerektiğinde iner, cihazda (Cache API) saklanır, internetsiz de açılır.
   Yeni kitap, cümle ya da deneme eklemek için kod değişmez.
============================================================ */
import { lemmas } from "./speech.js";

export const DAL = typeof __ICERIK_DAL__ === "undefined" ? "main" : __ICERIK_DAL__;   // vite.config.js: önizlemede içeriğin de dalı
export const HAM = (dal) => "https://raw.githubusercontent.com/manwesulimoo7/Apexlanguage/refs/heads/" + dal + "/";
export const KAYNAK_URLS = [
  ...(DAL !== "main" ? [HAM(DAL) + "kaynak/"] : []), HAM("main") + "kaynak/",
  "https://cdn.jsdelivr.net/gh/manwesulimoo7/Apexlanguage@main/kaynak/",   // GitHub yoğunsa yedek
];
const KUTU = "apexflow-kaynak";

const mem = new Map();
const kutu = async () => { try { return typeof caches === "undefined" ? null : await caches.open(KUTU); } catch { return null; } };
const kutuAnahtar = (yol) => "https://apexflow.kaynak/" + yol;

async function agdan(yol, init, v) {
  let son = null;
  for (const u of KAYNAK_URLS) {
    try { const r = await fetch(u + yol + (v ? "?v=" + v : ""), init); if (r.ok) return r; son = new Error("HTTP " + r.status); } catch (e) { son = e; }
  }
  throw son || new Error("ağ yok");
}

/* Sürüm dosyası her açılışta ağdan sorulur; değiştiyse eski kopyalar silinir. Ağ yoksa cihazdakiyle devam. */
let bilgiSoz = null;
export function loadBilgi() {
  if (!bilgiSoz) bilgiSoz = (async () => {
    const k = await kutu(), key = kutuAnahtar("bilgi.json");
    const eski = k ? await k.match(key).then((r) => (r ? r.json() : null)).catch(() => null) : null;
    let yeni = null;
    try { yeni = await (await agdan("bilgi.json", { cache: "no-cache" })).json(); } catch (e) { if (!eski) { bilgiSoz = null; throw e; } }
    if (yeni && k) {
      if (eski && eski.v !== yeni.v) { try { await caches.delete(KUTU); } catch { /* sonraki açılışta silinir */ } }
      try { const k2 = await kutu(); await k2.put(key, new Response(JSON.stringify(yeni))); } catch { /* yer yok: sorun değil */ }
    }
    return yeni || eski;
  })();
  return bilgiSoz;
}

export function load(yol, tur = "json") {
  if (!mem.has(yol)) {
    const soz = (async () => {
      const b = await loadBilgi().catch(() => null);
      const k = await kutu(), key = kutuAnahtar(yol);
      const eski = k ? await k.match(key).catch(() => null) : null;
      if (eski) return tur === "json" ? eski.json() : eski.text();
      const metin = await (await agdan(yol, undefined, b && b.v)).text();   // sürüm adreste: aradaki önbellekler eskiyi vermesin
      const deger = tur === "json" ? JSON.parse(metin) : metin;   // bozuk dosya saklanmasın
      if (k) k.put(key, new Response(metin)).catch(() => {});
      return deger;
    })();
    mem.set(yol, soz);
    soz.catch(() => mem.delete(yol));                             // hata kalıcı olmasın, yeniden denenebilsin
  }
  return mem.get(yol);
}
export const loadLibrary = () => load("kitaplik.json").then((d) => d.k);
export const loadBook = (id) => load("kitap/" + id + ".json");
export const loadSentences = (lv, n) => load(`cumle/${lv}-${n}.json`);
export const loadExams = () => load("deneme/dizin.json");
export const loadExam = (id) => load("deneme/" + id + ".json");
/* okuma, dinleme, ders ve paketler: önce dizin, sonra düzey ya da set dosyası */
export const loadDizin = (tur) => load(tur + "/dizin.json").then((x) => x.d);
export const loadBeceri = () => load("beceri.json");
export const loadBirim = (tur, dosya, id) => load(tur + "/" + dosya.toLowerCase() + ".json").then((x) => { const m = (x.m || x.d || x.t).find((y) => y.id === id); if (!m) throw new Error("bulunamadı: " + id); return m; });
/* köprü: kelimenin sınav düzeyindeki cümlesi; dosyalar ilk harfe göre bölünmüştür */
export const loadKopru = (w) => { const h = String(w).toLowerCase()[0]; return /[a-z]/.test(h || "") ? load("kopru/" + h + ".json").then((d) => d[w] || d[String(w).toLowerCase()] || null) : Promise.resolve(null); };
export const loadKopruListe = () => load("kopru/dizin.json").then((x) => new Set(x.w.split(" ")));
export async function isSaved(yol) { const k = await kutu(); return !!(k && (await k.match(kutuAnahtar(yol)).catch(() => null))); }

/* ---------- sözlük özeti: 43 bin kelimenin kısa karşılığı, tek dosya ---------- */
const LV = ["A1", "A2", "B1", "B2", "C1", "C2"];
let sozluk = null;
export function parseDict(txt) {
  const map = new Map(), bicim = new Map(), list = [];
  for (const l of txt.split("\n")) {
    const [w, tr, k] = l.split("\t");
    if (!tr) continue;
    if (tr[0] === ">") { bicim.set(w, tr.slice(1)); continue; }
    const i = "123456".indexOf(k), y = i >= 0 ? i : "abcdef".indexOf(k);
    const e = { w, tr, i: y, lv: LV[y], sure: i >= 0 };           // sure: düzeyi listeden geliyor, tahmin değil
    list.push(e);
    const key = w.toLowerCase();
    if (!map.has(key) || w === key) map.set(key, e);
  }
  return { map, bicim, list };
}
export function loadDict() {
  if (sozluk) return Promise.resolve(sozluk);
  return load("sozluk/ozet.tsv", "text").then((t) => (sozluk = sozluk || parseDict(t)));
}
export const dictNow = () => sozluk;

/* metindeki bir biçimin sözlükteki karşılıkları, en olası önce: "went" -> go; "left" -> left, leave */
export function findAll(d, form) {
  const x = String(form).toLowerCase().replace(/’/g, "'"), out = [];
  const add = (k) => { const e = d.map.get(k); if (e && !out.includes(e)) out.push(e); };
  add(x);
  if (d.bicim.has(x)) add(d.bicim.get(x));
  const kisa = x.replace(/'s$/, "");
  if (kisa !== x) add(kisa);
  if (d.bicim.has(kisa)) add(d.bicim.get(kisa));
  for (const l of lemmas(kisa)) add(l);
  if (!out.length && /in$/.test(kisa)) return findAll(d, kisa + "g");      // "goin'" -> going
  return out;
}
/* tireli yazım: "to-day", "good-natured", "looking-glass" tek kelime sayılır; sözlükte yoksa bitişiğine ya da ayrısına bakılır */
export function tireli(d, text, s, e) {
  const sol = /(?:[A-Za-z'’]+-)+$/.exec(text.slice(0, s)), sag = /^(?:-[A-Za-z'’]+)+/.exec(text.slice(e));
  if (!sol && !sag) return null;
  const a = s - (sol ? sol[0].length : 0), b = e + (sag ? sag[0].length : 0), w = text.slice(a, b);
  for (const x of [w, w.replace(/-/g, ""), w.replace(/-/g, " ")]) { const list = findAll(d, x); if (list.length) return { w, s: a, e: b, list }; }
  return null;
}
export const find = (d, form) => findAll(d, form)[0] || null;

/* dokunulan kelime bir kalıbın parçası mı? ("take care of", "at least") — en uzunu döner */
export function findPhrase(d, words, at) {
  const w = words.map((x) => x.toLowerCase().replace(/’/g, "'"));
  for (let n = 5; n >= 2; n--) for (let s = Math.max(0, at - n + 1); s <= at && s + n <= w.length; s++) {
    const p = w.slice(s, s + n), ilk = [p[0], ...findAll(d, p[0]).map((e) => e.w.toLowerCase())];
    for (const a of ilk) { const e = d.map.get([a, ...p.slice(1)].join(" ")); if (e) return e; }
  }
  return null;
}

/* arama: İngilizce baştan eşleşme ve Türkçe karşılık birlikte */
const kucuk = (s) => s.toLocaleLowerCase("tr").trim();
export function search(d, q, n = 30) {
  const e0 = q.trim().toLowerCase(), t0 = kucuk(q);
  if (e0.length < 1) return { en: [], tr: [] };
  const en = [], tr = [];
  for (const e of d.list) {
    const w = e.w.toLowerCase();
    if (w === e0) en.push([0, e]);
    else if (w.startsWith(e0)) en.push([1 + e.i * 0.4 + (w.includes(" ") ? 1.5 : 0) + (w.length - e0.length) * 0.12, e]);
    if (t0.length >= 2) {
      const k = kucuk(e.tr).split(/,\s*/), j = k.indexOf(t0);
      if (j >= 0) tr.push([j * 0.6 + e.i * 0.35 + (w.includes(" ") ? 0.8 : 0), e]);
      else if (t0.length >= 3) { const m = k.findIndex((x) => x.startsWith(t0) || x.includes(" " + t0)); if (m >= 0) tr.push([4 + m * 0.6 + e.i * 0.35 + (k[m].length - t0.length) * 0.1 + (w.includes(" ") ? 0.8 : 0), e]); }
    }
  }
  if (!en.some((x) => x[0] === 0)) findAll(d, e0).slice(0, 2).forEach((e, i) => { if (!en.some((x) => x[1] === e)) en.push([0.2 + i * 0.1, e]); });
  const al = (a) => a.sort((x, y) => x[0] - y[0]).slice(0, n).map((x) => x[1]);
  return { en: al(en), tr: al(tr) };
}

/* ayrıntı: ilk iki harfe göre bölünmüş dosyalar */
export const parcaAdi = (w) => (w.toLowerCase().replace(/[^a-z]/g, "").slice(0, 2) || "xx");
export async function loadEntry(w) {
  const d = await load("sozluk/" + parcaAdi(w) + ".json");
  return d[w] || d[w.toLowerCase()] || null;
}

/* ---------- metin yardımcıları ---------- */
export const WORD_RE = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’][A-Za-z]+)*/g;
/* düzey gözlüğü: paragraftaki, verilen düzeyin üstündeki kelimelerin yerleri [[baş, son], ...].
   Cümle içinde büyük harfle başlayan ve sözlükte küçük harfle bulunmayan sözcük özel addır, işaretlenmez. */
export function hardSpans(d, text, lvIdx, memo) {
  const out = [];
  for (const m of text.matchAll(WORD_RE)) {
    const w = m[0], key = w.toLowerCase();
    let r = memo.get(key);
    if (r === undefined) { const c = findAll(d, key); r = c.length ? Math.min(...c.map((e) => e.i)) : -1; memo.set(key, r); }
    if (r <= lvIdx) continue;
    if (/^[A-ZÀ-Þ]/.test(w)) { const once = text.slice(0, m.index).trimEnd(); if (once && !/[.!?“"‘'—:]$/.test(once)) continue; }
    out.push([m.index, m.index + w.length]);
  }
  return out;
}
/* paragrafta verilen yerin kelimesi ve cümlesi */
export function wordAt(text, pos) {
  const ws = [...text.matchAll(WORD_RE)];
  const at = ws.findIndex((m) => pos >= m.index && pos <= m.index + m[0].length);
  if (at < 0) return null;
  const m = ws[at], son = m.index + m[0].length;
  let a = 0, b = text.length;
  for (const c of text.matchAll(/[.!?]["”’']?\s+(?=["“‘'A-ZÀ-Þ])/g)) {
    if (/\b(Mr|Mrs|Ms|Dr|St|Prof)\.\s*$/.test(text.slice(0, c.index + c[0].length))) continue;
    const son2 = c.index + c[0].length;
    if (son2 <= m.index) a = son2; else if (c.index >= son - 1) { b = c.index + c[0].trimEnd().length; break; }
  }
  return { w: m[0], s: m.index, e: son, words: ws.map((x) => x[0]), at, sentence: text.slice(a, b).replace(/\n/g, " ").trim() };
}

/* bölümden öğrenilecek kelimeler: düzeyinin bir iki basamak üstünde, bölümde geçen, destende olmayan */
export function chapterWords(d, paras, lvIdx, bilinen, n = 12) {
  const say = new Map();
  for (const p of paras) for (const m of p.matchAll(WORD_RE)) {
    const w = m[0]; if (/^[A-Z]/.test(w) && m.index > 0) continue;
    const c = findAll(d, w), e = c[0]; if (!e || !e.sure || e.w.includes(" ") || e.w.length < 3) continue;
    if (e.i < Math.max(1, lvIdx) || e.i > lvIdx + 2 || c.some((x) => x.i < e.i)) continue;   // "found" -> "find" gibi kolay kökü olanlar öğrenilecek kelime değil
    if (bilinen(e.w)) continue;
    const o = say.get(e.w) || { e, n: 0, p: null, m: 0 }; o.n++; if (o.p === null) { o.p = p; o.m = m.index; } say.set(e.w, o);
  }
  return [...say.values()].sort((a, b) => (b.n - a.n) || (Math.abs(a.e.i - lvIdx - 1) - Math.abs(b.e.i - lvIdx - 1)) || (a.e.w < b.e.w ? -1 : 1)).slice(0, n)
    .map((o) => ({ ...o.e, n: o.n, ex: (wordAt(o.p, o.m) || {}).sentence || "" }));
}
