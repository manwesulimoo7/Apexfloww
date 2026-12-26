/* ============================================================
   APEXFLOW :: KONUŞMA — konuşma içeriğinin saf mantığı (ekran bilmez)
   Setler uygulamada gömülüdür (speakbank.js); içerik deposundakiler
   onların üstüne biner: örnek cevaplar ve yeni setler oradan gelir.
   Depoya ulaşılamazsa sınav gömülü setlerle, örnek cevapsız çalışır.
============================================================ */
import { IELTS_SETS, REPEAT_SETS, INTERVIEWS } from "./speakbank.js";
import { gunNo } from "./ogren.js";

export const GOMULU = { ielts: IELTS_SETS, tekrar: REPEAT_SETS, mulakat: INTERVIEWS };
export const DOSYASI = { full: "ielts", part2: "ielts", repeat: "tekrar", interview: "mulakat" };
/* aynı kimlikte depodaki alanlar kazanır; depoda olmayan gömülü set kaybolmaz */
export const birlestir = (gomulu, gelen) => { const m = new Map(gomulu.map((x) => [x.id, x])); for (const x of gelen || []) if (x && x.id) m.set(x.id, { ...m.get(x.id), ...x }); return [...m.values()]; };

/* sınavın adımları; or: örnek cevap [[parça, metin], …], tur: öz değerlendirme soruları bununla seçilir */
export function adimlar(mode, set) {
  if (mode === "interview") return set.qs.map((q, i) => ({ part: 0, tur: "iv", q, say: (i ? "" : set.intro + " ") + q, limit: 45, hard: true, or: (set.o || [])[i] }));
  const p2 = { part: 2, tur: "p2", q: set.p2.card, card: set.p2, prep: 60, limit: 120, hard: true, or: set.o2,
    say: "I am going to give you a topic. You have one minute to prepare, and you can make notes. After that, please talk about it for one to two minutes.",
    go: "All right. Please start speaking now." };
  if (mode === "part2") return [p2];
  const p1 = set.p1.flatMap((b, k) => b.qs.map((q, i) => ({ part: 1, tur: "p1", q, limit: 45, or: ((set.o1 || [])[k] || [])[i], say: (k === 0 && i === 0 ? "Hello, and welcome. In this first part, I would like to ask you some questions about yourself. " : "") + (i === 0 ? b.say + " " : "") + q })));
  const follow = { part: 2, tur: "f", follow: true, q: set.p2.follow, say: "Thank you. " + set.p2.follow, limit: 30, or: set.of };
  const p3 = set.p3.map((q, i) => ({ part: 3, tur: "p3", q, limit: 75, or: (set.o3 || [])[i], say: (i ? "" : "Now I would like to ask you some more general questions related to this topic. ") + q }));
  return [...p1, p2, follow, ...p3];
}
export const ornekVar = (set) => !!(set && (set.o1 || set.o || set.b));

/* ---------- öz değerlendirme ----------
   Bir şey ölçülmez: öğrenci cevabının düzenini kendi işaretler. Kart cevabında maddeler kartın kendisinden gelir. */
export const KONTROL = { p1: ["dogrudan", "neden", "ayrinti"], f: ["dogrudan", "ayrinti"], p3: ["dogrudan", "neden", "ornek", "oteki"], iv: ["dogrudan", "neden", "ornek", "kapanis"] };
export const kontrolListe = (a) => (a.tur === "p2" ? [...a.card.say, a.card.last.replace(/^and /, "")].map((x, i) => ["m" + (i + 1), x]) : (KONTROL[a.tur] || KONTROL.p1).map((k) => [k, null]));
/* isaret: { cevap sırası: [işaretlenenler] } → en çok atlanan düzen parçası [anahtar, kaç cevapta yok, kaç cevapta sorulmuş] */
export function eksikParca(cevaplar, isaret) {
  const say = {}; cevaplar.forEach((a, i) => { if (a.tur === "p2" || !isaret[i]) return; for (const [k] of kontrolListe(a)) { const x = (say[k] = say[k] || [0, 0]); x[1]++; if (!isaret[i].includes(k)) x[0]++; } });
  return Object.entries(say).filter(([, [y]]) => y).map(([k, [y, n]]) => [k, y, n]).sort((a, b) => b[1] / b[2] - a[1] / a[2] || b[1] - a[1])[0] || null;
}
export const GENEL_OLCUT = ["akis", "kelime", "dil", "ses"];           // her biri 2 rahat, 1 zorlandım, 0 olmadı
export const enZayif = (o) => (GENEL_OLCUT.every((k) => o[k] != null) ? GENEL_OLCUT.filter((k) => o[k] < 2).sort((a, b) => o[a] - o[b])[0] || null : null);
/* mikrofonsuz çalışma yeterince uzun sürdü mü: cevaplara ayrılan süre, o sınavın en az üçte biri */
export const yeterli = (mode, sn) => sn >= { full: 240, part2: 40, interview: 60, repeat: 20 }[mode];

/* ---------- Karşılıklı Konuşma ---------- */
const duz = (s) => String(s || "").toLowerCase().replace(/[’‘`´]/g, "'").replace(/[^a-z0-9çğıöşü' ]+/g, " ").replace(/\s+/g, " ").trim();
const kisaltmasiz = (s) => s.replace(/'(?:s|re|ll|ve|d|m)\b/g, "");
/* her kilit parça grubundan biri duyuldu mu: [[parça, duyuldu mu], …]. Duyulmayan parça yanlış sayılmaz, tarayıcı da kaçırabilir */
export function duyulan(gruplar, metinler) {
  const l = metinler.flatMap((m) => { const d = " " + duz(m) + " "; return [d, " " + kisaltmasiz(d.trim()) + " "]; });
  return gruplar.map((g) => { const x = g.find((p) => l.some((m) => m.includes(" " + duz(p) + " "))); return [x || g[0], !!x]; });
}
/* rol değişince: karşıdakinin sözleri öğrenciye geçer, ipucu o sözün Türkçesidir; öğrencinin eski sözlerini uygulama söyler */
export function rolDegis(s) {
  return { ...s, ters: 1, t: s.t.map((x) => (x[0] === "a" ? ["b", [x[2], x[2]], [x[1]], []] : ["a", x[2][0], x[1][0]])) };
}
/* sıradaki sahne: düzeyine en yakın, hiç oynanmamış olan; hepsi oynandıysa en eskisi. yeni: yalnız oynanmamış olanlar */
const LV = ["A1", "A2", "B1", "B2", "C1", "C2"], no = (x) => Math.max(0, LV.indexOf(x));
export function siradakiSahne(l, state, lv, { yeni = false, haric } = {}) {
  const S = state.sahne || {}, u = no(lv), d = (l || []).filter((x) => x.id !== haric), k = d.filter((x) => !S[x.id] && no(x.lv) <= u + 1);
  const uz = (x) => (no(x.lv) > u ? 1.5 : u - no(x.lv));
  if (k.length) return k.map((x, i) => [uz(x) + i * 0.001, x]).sort((a, b) => a[0] - b[0])[0][1];
  return yeni ? null : [...d].sort((a, b) => ((S[a.id] || {}).g || 0) - ((S[b.id] || {}).g || 0))[0] || null;
}
/* bir sahne bitti. notlar: { söz sırası: 2 rahat, 1 takıldım, 0 söyleyemedim }
   n: kaç kez, r / t: son tam oynayışta rahat söz sayısı ve toplam, m: hâlâ takıldığı sözler, y: rol değiştirerek de oynadı, g: gün */
export function sahneYaz(S, id, notlar, { ters, tekrar } = {}, zaman = Date.now()) {
  const e = (S || {})[id] || { n: 0 }, l = Object.keys(notlar).map(Number).sort((a, b) => a - b), zor = l.filter((k) => notlar[k] < 2), o = { ...e, n: e.n + 1, g: gunNo(zaman) };
  if (ters) o.y = 1; else if (tekrar) o.m = (e.m || []).filter((k) => !l.includes(k) || zor.includes(k)); else Object.assign(o, { r: l.length - zor.length, t: l.length, m: zor });
  return { ...(S || {}), [id]: o };
}
/* "Shall we go …?" gibi kalıplar okunmadan önce üç noktasından ayrılır */
export const okunur = (s) => s.replace(/\s*…\s*/g, " ").replace(/\s+([?.!,])/g, "$1").trim();
