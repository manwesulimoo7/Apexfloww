/* ============================================================
   APEXFLOW :: ÖĞREN — soru geçmişi, beceri ölçümü, yanlışın yolculuğu
   (saf; ekran bilmez). XP emeği anlatır; burada tutulan sayılar ise
   ölçülen başarıyı: ilk deneme, görülmüş soru ve yeni metne taşıma ayrıdır.
============================================================ */
import { isRight, bosMu, diziMetin } from "./sinav.js";

export const GUN = 86400000;
export const gunNo = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / GUN);

/* ---------- cevap denetimi ----------
   Dil bilgisinde "a / an / the" farkı da ölçülür; sınav puanlamasındaki artikel hoşgörüsü burada kapalıdır.
   Kısaltma ile açık yazım (don't / do not) aynı sayılır. */
const acik = (s) => String(s || "").toLowerCase().replace(/[’‘`´]/g, "'").replace(/\bcan't\b/g, "cannot").replace(/\bcan not\b/g, "cannot").replace(/\bwon't\b/g, "will not").replace(/\bshan't\b/g, "shall not")
  .replace(/n't\b/g, " not").replace(/\bi'm\b/g, "i am").replace(/'re\b/g, " are").replace(/'ve\b/g, " have").replace(/'ll\b/g, " will").replace(/[.?!,;:]+/g, " ").replace(/\s+/g, " ").trim();
export function dogruMu(q, v, kati) {
  if (bosMu(v)) return false;
  if (kati && q.tur === "fill") return q.a.some((a) => acik(a) === acik(v));
  if (kati && q.tur === "dizi") return q.a.some((a) => acik(a) === acik(diziMetin(q, v)));
  return isRight(q, v);
}

/* ---------- soru geçmişi ----------
   soru[anahtar] = [deneme, doğru, ilk denemede doğru mu (ipucuyla açıldıysa null), son gün, son cevap doğru mu]
   bec[beceri]   = { n, d: ilk deneme · gn, gd: görülmüş soru · tn, td: yanlıştan sonra BAŞKA metindeki yeni soru · sn: süre · son: son 20 ilk deneme } */
const BOS = { n: 0, d: 0, gn: 0, gd: 0, tn: 0, td: 0, sn: 0, son: "" };
export const cozuldu = (state, k) => !!((state.soru || {})[k] || [0, 0])[1];
export const goruldu = (state, k) => !!(state.soru || {})[k];
const baska = (a, b) => !a || !b || a.id !== b.id;
export function cevapYaz(s, k, ok, { b, m, sn = 0, ipucu = false, zaman = Date.now() } = {}) {
  const soru = s.soru || {}, old = soru[k], gun = gunNo(zaman), d = ok ? 1 : 0;
  const kayit = old ? [old[0] + 1, old[1] + d, old[2], gun, d] : [1, d, ipucu ? null : d, gun, d];
  const out = { ...s, soru: { ...soru, [k]: kayit } };
  if (!b || (ipucu && !old)) return out;                              // ipucuyla çözülen soru beceri ölçümüne girmez
  const x = { ...BOS, ...((s.bec || {})[b] || {}) }, yan = s.yanlis || {};
  const izler = Object.keys(yan).filter((y) => yan[y].b === b && baska(yan[y].m, m)), eskiler = (s.duzelen || []).filter((y) => y.b === b && baska(y.m, m));
  const tasima = !old && (izler.length || eskiler.length) ? 1 : 0;
  out.bec = { ...(s.bec || {}), [b]: old ? { ...x, gn: x.gn + 1, gd: x.gd + d } : { ...x, n: x.n + 1, d: x.d + d, tn: x.tn + tasima, td: x.td + tasima * d, sn: x.sn + Math.min(300, Math.max(0, Math.round(sn))), son: (x.son + d).slice(-20) } };
  if (tasima && ok) {                                                  // aynı beceri yeni bir metinde doğrulandı
    if (izler.length) { out.yanlis = { ...yan }; for (const y of izler) out.yanlis[y] = { ...yan[y], tr: (yan[y].tr || 0) + 1 }; }
    if (eskiler.length) out.duzelen = s.duzelen.map((y) => (y.b === b && baska(y.m, m) ? { ...y, tr: (y.tr || 0) + 1 } : y));
  }
  return out;
}

/* aynı beceri okurken ve dinlerken ayrı ölçülür: dinlemedeki kaydın adı "l-" ile başlar */
export const dinBec = (b) => "l-" + b;
export const yalinBec = (b) => String(b || "").replace(/^l-/, "");

/* ---------- beceri durumu ---------- */
export const YETER = 8;                                                // bundan az ilk denemeyle beceri hakkında hüküm verilmez
export function beceriOzet(state, b) {
  const x = { ...BOS, ...((state.bec || {})[b] || {}) }, son = x.son.slice(-YETER);
  return { ...x, yeter: x.n >= YETER, yuzde: x.n ? Math.round((100 * x.d) / x.n) : null, son8: son.length, yan8: [...son].filter((c) => c === "0").length, dk: x.n ? Math.round(x.sn / x.n) : 0 };
}
/* en çok çalışılması gereken beceri: yeterli veri olanlar içinde son sekizde en çok yanlış */
export function zayifBeceri(state, kodlar, en = 3) {
  const l = kodlar.map((b) => ({ b, ...beceriOzet(state, b) })).filter((x) => x.son8 >= 5 && x.yan8 / x.son8 >= 0.25).sort((a, b) => b.yan8 / b.son8 - a.yan8 / a.son8 || b.n - a.n);
  return l.slice(0, en);
}

/* ---------- yanlışın yolculuğu ----------
   yeni → bir kez düzeldi (3 gün sonra yine sorulur) → iki kez üst üste doğru: geçmişe taşınır.
   Başka bir metinde aynı beceri doğrulanmadıysa geçmişte "henüz yeni metinde ölçülmedi" diye durur. */
export function yanlisYaz(s, m, zaman = Date.now()) {
  const y = { ...(s.yanlis || {}) }, old = y[m.k];
  y[m.k] = { ...(old && old.tr ? { tr: old.tr } : {}), ...m, n: ((old && old.n) || 0) + 1, r: 0, t: zaman, due: zaman + 10 * 60000 };
  const ids = Object.keys(y);
  if (ids.length > 300) ids.sort((a, b) => y[a].t - y[b].t).slice(0, ids.length - 300).forEach((k) => delete y[k]);
  return { ...s, yanlis: y };
}
export function yanlisYokla(s, k, ok, zaman = Date.now()) {
  const y = { ...(s.yanlis || {}) }, m = y[k]; if (!m) return s;
  if (ok && m.r >= 1) {
    delete y[k]; const { due, r, o, a, e, en, c, ...oz } = m;            // geçmişte metin değil, özet durur
    return { ...s, yanlis: y, silinen: (s.silinen || 0) + 1, duzelen: [{ ...oz, k, bt: zaman }, ...(s.duzelen || []).filter((x) => x.k !== k)].slice(0, 200) };
  }
  y[k] = { ...m, r: ok ? m.r + 1 : 0, n: m.n + (ok ? 0 : 1), due: zaman + (ok ? 3 * GUN : GUN) };
  return { ...s, yanlis: y };
}
export const vadesiGelen = (state, now = Date.now()) => Object.entries(state.yanlis || {}).map(([k, m]) => ({ ...m, k })).filter((m) => m.due <= now).sort((a, b) => a.due - b.due);

/* ---------- benzer soru ----------
   dizin: [{ id, lv, b: [soru becerileri] }]. Aynı beceriyi başka metinde ölçen, mümkünse hiç görülmemiş soru; önce aynı düzey. */
const LV = ["A1", "A2", "B1", "B2", "C1", "C2"];
export function benzerSoru(dizin, state, { b: bec, id, lv, on = "ok" }) {
  const b = yalinBec(bec), u = LV.indexOf(lv), out = [];
  for (const m of dizin) {
    if (m.id === id) continue;
    const js = m.b.map((x, j) => (x === b ? j : -1)).filter((j) => j >= 0), yeni = js.filter((j) => !goruldu(state, on + ":" + m.id + ":" + j)); if (!js.length) continue;
    out.push({ id: m.id, lv: m.lv, j: yeni.length ? yeni : js, yeni: yeni.length, puan: (yeni.length ? 0 : 100) + Math.abs(LV.indexOf(m.lv) - u) * 10 - Math.min(3, yeni.length) + (LV.indexOf(m.lv) > u ? 1 : 0) });
  }
  return out.sort((a, c) => a.puan - c.puan)[0] || null;
}

/* ---------- sıradaki parça: önce hiç açılmamış, düzeyine uyan, hedef sınavına ve zayıf becerisine yarayan ---------- */
export function siradaki(dizin, state, { lv, sinav, zayif = [], on = "ok", haric } = {}) {
  const u = LV.indexOf(lv), l = dizin.filter((m) => m.id !== haric).map((m) => {
    const acilan = m.b.filter((_, j) => goruldu(state, on + ":" + m.id + ":" + j)).length, f = LV.indexOf(m.lv) - u;
    const uzak = f === 0 ? 0 : f === 1 ? 14 : f === -1 ? 18 : 40 + Math.abs(f) * 20;
    return { m, kalan: m.b.length - acilan, puan: uzak + (acilan ? (acilan === m.b.length ? 200 : -6) : 0) - (sinav && (m.sinav || []).includes(sinav) ? 9 : 0) - 4 * Math.min(2, m.b.filter((x) => zayif.includes(x)).length) };
  });
  l.sort((a, b) => a.puan - b.puan);
  return l.length ? l[0] : null;
}
/* sorusu yalnız "(3)" ya da "Paragraph B" olan maddelerde bağlam: telefonda metne dönmeden görülsün
   → [metin, tam mı]; tam: paragrafın bütünü (geniş ekranda metin zaten yanda durur) */
export function soruBag(p, q) {
  const b = /^\((\d+)\)$/.exec(q.q || ""), h = /^Paragraph ([A-J])$/.exec(q.q || "");
  if (!p || (!b && !h)) return null;
  if (h) { const x = p[h[1].charCodeAt(0) - 65]; return x ? [x, 1] : null; }
  for (const x of p) {
    const i = x.search(new RegExp("\\(" + b[1] + "\\) ?_{3,}")); if (i < 0) continue;
    const bas = Math.max(...[". ", "? ", "! "].map((n) => x.lastIndexOf(n, i))), son = x.slice(i).search(/[.?!](?=\s|$)/);
    return [x.slice(bas < 0 ? 0 : bas + 2, son < 0 ? x.length : i + son + 1), 0];
  }
  return null;
}
/* bir metnin durumu: kaç soru görüldü, ilk denemede kaçı doğruydu */
export function metinDurum(state, on, id, n) {
  let g = 0, d = 0, son = 0;
  for (let j = 0; j < n; j++) { const x = (state.soru || {})[on + ":" + id + ":" + j]; if (x) { g++; d += x[2] || 0; son = Math.max(son, x[3]); } }
  return { g, d, tam: n > 0 && g >= n, son };
}

/* ---------- kelime dosyaları: her kelimenin üç görevi var (soru 3i, 3i+1, 3i+2) ----------
   d: son cevabı doğru olan görev sayısı, g: görülen görev sayısı */
export function kelimeHali(state, id, i) { let d = 0, g = 0; for (let j = 3 * i; j < 3 * i + 3; j++) { const x = (state.soru || {})["kd:" + id + ":" + j]; if (x) { g++; d += x[4] ? 1 : 0; } } return { d, g }; }
/* aynı kelimenin görevleri art arda gelmesin: önce her kelimenin birincisi, sonra ikincisi */
export const karisik = (js) => [...js].sort((a, b) => (a % 3) - (b % 3) || a - b);

/* yazılacak boşluk, bitişiğindeki harflerden ("cond____") ve noktalamadan satır sonunda ayrılmasın: [önceki metin, bitişik kök, bitişik noktalama] */
export const bosluk3 = (s) => { const p = s.split("____"); return p.map((x, j) => { const on = j ? x.replace(/^[^\sA-Za-z(]+/, "") : x; if (j === p.length - 1) return [on, null, ""]; const kok = (on.match(/[A-Za-z'’-]+$/) || [""])[0]; return [on.slice(0, on.length - kok.length), kok, (p[j + 1].match(/^[^\sA-Za-z(]+/) || [""])[0]]; }); };

/* ---------- ders tekrarı: 2, 7 ve 21 gün ---------- */
export const ARALIK = [2, 7, 21];
export function dersYaz(s, id, { bitti, oran }, zaman = Date.now()) {
  const old = (s.ders || {})[id] || { n: 0, a: 0 }, gun = gunNo(zaman);
  if (!bitti) return { ...s, ders: { ...(s.ders || {}), [id]: { ...old, y: 1 } } };
  const a = oran >= 0.75 ? Math.min(ARALIK.length, old.a + 1) : Math.max(0, old.a - 1);
  return { ...s, ders: { ...(s.ders || {}), [id]: { n: old.n + 1, a, s: gun, o: Math.round(oran * 100), v: gun + (ARALIK[Math.max(0, a - 1)] || 2) } } };
}
export const dersVade = (state, id, gun = gunNo()) => { const x = (state.ders || {})[id]; return !!(x && x.n && x.v <= gun); };

/* ---------- okuma süresi: yabancı dilde dikkatli okuma için temkinli varsayım (kelime/dk) ---------- */
export const HIZ = { A1: 60, A2: 80, B1: 100, B2: 130, C1: 150, C2: 170 };
export const metinDk = (n, lv) => n / (HIZ[lv] || 120);

/* sıradaki ders: önce tekrarı gelen, sonra yarım kalan, sonra düzeyindeki ilk açılmamış ders */
export const dersDurum = (state, id) => (state.ders || {})[id] || null;
export function siradakiDers(dizin, state, level) {
  const u = LV.indexOf(level), gr = dizin.filter((d) => !d.bec), vade = gr.find((d) => dersVade(state, d.id)); if (vade) return { d: vade, neden: "tekrar" };
  const yarim = gr.find((d) => { const x = dersDurum(state, d.id); return x && x.y && !x.n; }); if (yarim) return { d: yarim, neden: "yarim" };
  const bitmis = (d) => (dersDurum(state, d.id) || {}).n, l = gr.filter((d) => LV.indexOf(d.lv) === u && !bitmis(d))[0] || gr.filter((d) => LV.indexOf(d.lv) > u && !bitmis(d))[0] || gr.filter((d) => LV.indexOf(d.lv) < u && !bitmis(d)).pop();
  return l ? { d: l, neden: l.lv === level ? "duzey" : "yakin" } : null;
}

/* ---------- metni cümlelere ayır: [[baş, son], …]; kısaltma ve ondalık nokta cümle bitirmez ---------- */
const KISALTMA = /\b(?:Mr|Mrs|Ms|Dr|St|Prof|Mt|No|vs|e\.g|i\.e|a\.m|p\.m|U\.S|U\.K|[A-Z])\.["”’')\]]*\s*$/;
export function cumleler(text) {
  const out = []; let a = 0;
  for (const m of text.matchAll(/[.!?]+["”’')\]]*\s+(?=["“‘'([]*[A-ZÀ-Þ0-9])/g)) {
    const son = m.index + m[0].length; if (KISALTMA.test(text.slice(a, son)) && !/[!?]/.test(m[0])) continue;
    out.push([a, m.index + m[0].trimEnd().length]); a = son;
  }
  if (text.slice(a).trim()) out.push([a, text.trimEnd().length]);
  return out;
}
/* alıntının geçtiği cümlelerin sırası */
export function kanitCumle(text, alinti) { const i = text.indexOf(alinti); return i < 0 ? [] : cumleler(text).map((c, k) => (c[0] < i + alinti.length && c[1] > i ? k : -1)).filter((k) => k >= 0); }
/* bir sorunun sesteki anı: kanıtın geçtiği cümleler, [[satır, söz], …] */
export const kanitSoz = (ses, k) => (k || []).filter(([i]) => ses[i]).map(([i, q]) => { const x = ses[i][1], c = cumleler(x), n = kanitCumle(x, q); return [i, n.length ? x.slice(c[n[0]][0], c[n[n.length - 1]][1]) : x]; });
/* gerekçenin içinden şıkkın kendisini gizler (NedenSec sorusu cevabı ele vermesin diye) */
export const maskele = (s, o) => { let x = String(s); for (const y of String(o).split(/\s*\/\s*/)) if (y.length > 1 && y.length <= 28) x = x.replace(new RegExp("(^|[^A-Za-z])" + y.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![A-Za-z])", "gi"), "$1…"); return x; };
