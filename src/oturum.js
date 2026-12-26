/* ============================================================
   APEXFLOW :: OTURUM — günün 20 dakikalık çalışması (saf; ekran bilmez)
   "Bugün ne çalışacağım?" sorusunun cevabı burada kurulur:
     sıra     her sınavın kendi sırası vardır, aynı plan herkese dağıtılmaz
     malzeme  önce hiç görülmemiş sorular; biterse başka havuz, o da biterse
              tekrar ve ekran bunu açıkça söyler
     gerekçe  yalnız kullanıcının gerçek kayıtlarından yazılır
   Ekran (bugun.jsx) ve dört haftalık deneme (araclar/simulasyon.mjs) aynı planlayıcıyı kullanır.
============================================================ */
import { goruldu, zayifBeceri, dersVade, dersDurum, siradakiDers, vadesiGelen, gunNo, metinDk, dinBec, yalinBec } from "./ogren.js";
import { bekleyenler } from "./kopru.js";
import { siradakiSahne } from "./konusma.js";

const LV = ["A1", "A2", "B1", "B2", "C1", "C2"], lvNo = (x) => Math.max(0, LV.indexOf(x));

/* p:tür soru seti · o okuma metni · w üç kelimenin dosyası · d gramer dersi · t soru tekniği dersi · l dinleme · y:grup yazma
   k konuşma: sınav programında konuşma sınavı, genel İngilizcede oynanmamış sahne kaldıkça karşılıklı konuşma */
export const SIRA = {
  IELTS: ["p:tfng", "l", "p:baslik", "y:i1", "p:doldur", "k", "w", "p:ynng", "l", "p:secme", "y:i2", "p:ozellik", "o", "p:bilgi", "l", "w", "p:sonu", "k", "p:kisa", "o"],
  TOEFL: ["p:akademik", "l", "p:gunluk", "y:te", "p:cevap", "w", "k", "p:dizi", "o", "y:td", "l"],
  YDS: ["p:kelime", "p:okuma", "p:tamamla", "p:yapi", "w", "p:cloze", "o", "p:ceviri", "p:paragraf", "d", "p:okuma", "p:yakin", "p:akis", "p:tamamla", "w", "p:diyalog", "o", "p:cloze", "t", "p:kelime", "p:ceviri", "o"],
  YOKDIL: ["p:kelime", "p:okuma", "p:ceviri", "p:cloze", "w", "p:tamamla", "o", "p:paragraf", "p:akis", "d", "p:kelime", "p:okuma", "w", "p:ceviri", "t", "p:tamamla", "o"],
  GENEL: ["d", "o", "w", "d", "l", "k", "o", "d", "y:ge", "w", "o", "d", "k"],
};
/* ilk oturum: "sınavını tanı". Sınavda en çok soru gelen türlerden birkaç gerçek soru, [kod, kaç soru];
   metin ve ses bölünmez, bütün soruları birlikte sorulur. Puan ya da seviye söylemez, sonraki oturumun başlığını seçer. */
export const TANI = {
  YDS: [["p:kelime", 2], ["p:yapi", 2], ["p:ceviri", 2], ["p:okuma"]],
  YOKDIL: [["p:kelime", 3], ["p:tamamla", 2], ["p:ceviri", 2], ["p:okuma"]],
  IELTS: [["p:tfng"], ["l"]],
  TOEFL: [["p:gunluk"], ["p:cevap", 3], ["p:dizi", 2]],
};
/* bir türün kendi seti bitince: aynı beceriyi ölçen öteki setler */
const YEDEK = {
  YDS: { kelime: ["YOKDIL:kelime"], yapi: ["YOKDIL:kelime"], cloze: ["YOKDIL:cloze"], tamamla: ["YOKDIL:tamamla"], ceviri: ["YOKDIL:ceviri"], paragraf: ["YOKDIL:paragraf"], akis: ["YOKDIL:akis"], okuma: ["YOKDIL:okuma"] },
  YOKDIL: { kelime: ["YDS:kelime", "YDS:yapi"], cloze: ["YDS:cloze"], tamamla: ["YDS:tamamla"], ceviri: ["YDS:ceviri"], paragraf: ["YDS:paragraf"], akis: ["YDS:akis"], okuma: ["YDS:okuma"] },
};
/* metinli türler: seti biterse aynı beceri bir okuma metninde çalışılır */
const BECERISI = { tfng: "verilmemis", ynng: "tutum", baslik: "ana-fikir", bilgi: "ayrinti", ozellik: "esanlam", sonu: "neden-sonuc", doldur: "ayrinti", kisa: "ayrinti", secme: "cikarim", akademik: "cikarim", gunluk: "amac", okuma: "cikarim" };
/* cümle düzeyindeki türlerde "yeni uygulama" hangi türlerden gelebilir */
const IKIZ = { kelime: ["kelime", "yapi"], yapi: ["yapi", "kelime"], cloze: ["yapi", "kelime"], tamamla: ["tamamla", "yapi"], ceviri: ["ceviri", "yakin"], yakin: ["yakin", "ceviri"], diyalog: ["diyalog", "yakin"], paragraf: ["paragraf", "akis"], akis: ["akis", "paragraf"], cevap: ["cevap"], dizi: ["dizi"] };
/* zayıf beceri hangi türde çalışılır */
const TURU = {
  IELTS: { verilmemis: "p:tfng", tutum: "p:ynng", "ana-fikir": "p:baslik", esanlam: "p:ozellik", "neden-sonuc": "p:sonu", "sayi-ad": "p:doldur", ayrinti: "p:kisa", cikarim: "p:secme", kesinlik: "p:ynng" },
  TOEFL: { cikarim: "p:akademik", "kelime-baglam": "p:akademik", amac: "p:gunluk", konusan: "p:cevap", yapi: "p:dizi" },
  YDS: { esanlam: "p:yakin", konusan: "p:diyalog", yapi: "p:paragraf" }, YOKDIL: { yapi: "p:paragraf" }, GENEL: {},
};
const ZOR = ["cikarim", "kesinlik", "tutum", "amac", "verilmemis", "ana-fikir", "yapi"];                  // sona saklanan "bir adım zor" soru
const SORU_DK = { metin: 0.9, cumle: 1.2 }, EN = { metin: 6, cumle: 8 };                                 // açıklamayı okumak dahil, tahmin

const KELIME = ["esdizim", "sozcuk", "karisan", "kullanim"];                                            // kelime dosyalarının ölçtüğü beceriler
const on = (r) => (r === "okuma" ? "ok" : r === "dinleme" ? "dl" : r === "dosya" ? "kd" : "pk");
export const adres = (m, j) => `${on(m.r)}:${m.id}:${j}`;
const kalan = (state, m) => Array.from({ length: m.q }, (_, j) => j).filter((j) => !goruldu(state, adres(m, j)));
const uzaklik = (lv, u) => { const f = lvNo(lv) - u; return f === 0 ? 0 : f > 0 ? f * 10 : 1 - f * 11; };           // bir üst düzey, bir alttan önce gelir

const setler = (K, sinav, tur, alan) => { const d = (K.paket || []).find((x) => x.f === sinav.toLowerCase() + "-" + tur); return d && d.l ? d.l.filter((s) => !alan || !s.alan || s.alan === alan).map((s) => ({ ...s, r: "paket", f: d.f, tur })) : []; };
const metinler = (K, r, sinav) => (K[r] || []).filter((m) => !sinav || sinav === "GENEL" || (m.sinav || []).includes(sinav)).map((m) => ({ ...m, r, f: m.lv }));

/* hiç görülmemiş ya da en az görülmüş malzeme: l içinden en uygunu */
function sec(state, l, { lv, haric = [], az = 3, bec, yarimOnce, konu, kisa, azSoru } = {}) {
  const u = lvNo(lv);
  return l.filter((m) => !haric.includes(m.id)).map((m, i) => {
    const js = kalan(state, m), b = bec && m.b ? js.filter((j) => m.b[j] === bec) : js, yarim = js.length < m.q;
    return { m, js, b, p: uzaklik(m.lv, u) + (yarim ? (yarimOnce ? -8 : 6) : 0) + (konu && m.konu === konu ? 15 : 0) + (kisa ? Math.max(0, (m.n || 0) - 260) / 12 : 0) + (azSoru ? Math.max(0, m.q - 4) * 4 : 0) - (bec ? Math.min(3, b.length) * 3 : 0) + i * 0.01 };
  }).filter((x) => x.js.length >= Math.min(az, x.m.q) && x.b.length).sort((a, b) => a.p - b.p)[0] || null;
}
/* sorulardan kaçı sorulacak: beceri önce, metnin sırası korunur; biri sona saklanır */
function ayir(x, { en, bec, yedek }) {
  const { m } = x, puan = (j) => (bec && m.b && m.b[j] === bec ? 0 : 1); let js = [...x.js];
  if (js.length > en + (yedek ? 1 : 0)) { const tut = [...js].sort((a, b) => puan(a) - puan(b) || a - b).slice(0, en + (yedek ? 1 : 0)); js = js.filter((j) => tut.includes(j)); }
  let y = null;
  if (yedek && js.length >= 5) { const b = m.b || [], s = [...js].reverse().sort((p, q) => (ZOR.indexOf(b[p]) + 1 || 9) - (ZOR.indexOf(b[q]) + 1 || 9)); y = s[0]; js = js.filter((j) => j !== y); }
  return { js, yedek: y };
}
const malzeme = (x, o) => {
  if (x.m.r === "dinleme") { const m = x.m; return { r: m.r, f: m.f, id: m.id, lv: m.lv, js: x.js, ad: m.ad, tr: m.tr, konu: m.konu, n: m.n, dk: Math.max(3, Math.round((m.n / 150) * 1.6 + x.js.length * 0.7)) }; }      // ses bölünmez: sorular birlikte sorulur, parça bir buçuk kez dinlenir
  const { m } = x, metinli = !!m.n, { js, yedek } = ayir(x, { en: metinli ? EN.metin : EN.cumle, yedek: m.tur !== "cloze", ...o });
  return { r: m.r, f: m.f, id: m.id, lv: m.lv, js, ...(yedek != null ? { yedek } : {}), ...(m.ad ? { ad: m.ad, tr: m.r === "paket" ? undefined : m.tr } : {}), ...(m.konu ? { konu: m.konu } : {}), ...(m.n ? { n: m.n } : {}), dk: Math.max(3, Math.round((m.n ? metinDk(m.n, m.lv) : 0) + js.length * SORU_DK[metinli ? "metin" : "cumle"])) };
};
const baskin = (m, js) => { if (!m.b) return null; const s = {}; for (const j of js) s[m.b[j]] = (s[m.b[j]] || 0) + 1; return Object.keys(s).sort((a, b) => s[b] - s[a])[0] || null; };

/* bir sıra adımının malzemesi; taze yoksa null */
export function bul(state, K, sinav, kod, o) {
  const { lv, alan, zayif } = o, [t, a] = kod.split(":");
  if (t === "p") {
    const havuz = [[setler(K, sinav, a, alan), {}], ...((YEDEK[sinav] || {})[a] || []).map((x) => { const [s, y] = x.split(":"); return [setler(K, s, y, alan), { baska: s }]; }), ...(alan ? [[setler(K, sinav, a, null), { baska: "alan" }]] : [])];
    for (const [l, ek] of havuz) { const x = sec(state, l, { lv, az: 4 }); if (x) return { kod, ...malzeme(x, {}), bec: baskin(x.m, x.js) || x.m.f, ...ek }; }
    if (BECERISI[a]) { const x = sec(state, metinler(K, "okuma", sinav), { lv, bec: BECERISI[a] }); if (x) return { kod, ...malzeme(x, { bec: BECERISI[a] }), bec: BECERISI[a], metin: 1 }; }
    return null;
  }
  if (t === "o" || t === "l") {
    const r = t === "o" ? "okuma" : "dinleme", x = (zayif && sec(state, metinler(K, r, sinav), { lv, bec: zayif })) || sec(state, metinler(K, r, sinav), { lv }) || (t === "o" ? sec(state, metinler(K, r), { lv }) : null); if (!x || Math.abs(lvNo(x.m.lv) - lvNo(lv)) > 2) return null;
    return { kod, ...malzeme(x, { bec: zayif }), bec: zayif && x.m.b.includes(zayif) ? zayif : baskin(x.m, x.js) };
  }
  if (t === "w") {                                                       // yarım kalan üçlü önce; dosyalar bir üst düzeyden yukarı önerilmez
    const l = (K.dosya || []).flatMap((d) => d.l.map((m) => ({ ...m, r: "dosya", f: d.f, konu: d.f, ad: m.w.join(", ") }))), ara = (bec) => sec(state, l, { lv, az: 3, yarimOnce: 1, bec }), x = (zayif && ara(zayif)) || ara(); if (!x || lvNo(x.m.lv) - lvNo(lv) > 1) return null;
    const { m, js } = x; return { kod, r: "dosya", f: m.f, id: m.id, lv: m.lv, js, ad: m.ad, konu: m.konu, dk: Math.round((js.length === m.q ? 4.5 : 1.5) + js.length * 0.85), bec: zayif && x.b.length < js.length ? zayif : baskin(m, js) };
  }
  if (t === "d") { const x = siradakiDers(K.ders || [], state, lv); return x ? { kod, r: "ders", id: x.d.id, lv: x.d.lv, ad: x.d.ad, tr: x.d.tr, dk: x.neden === "tekrar" ? 4 : 12, ders: x.neden, n0: (dersDurum(state, x.d.id) || {}).n || 0, bec: "ders:" + x.d.id } : null; }
  if (t === "t") { const l = (K.ders || []).filter((d) => d.bec), x = l.find((d) => dersVade(state, d.id)) || l.find((d) => d.bec === zayif && !(dersDurum(state, d.id) || {}).n) || l.find((d) => !(dersDurum(state, d.id) || {}).n && uygunTeknik(d, sinav)); return x ? { kod, r: "ders", id: x.id, lv: x.lv, ad: x.ad, tr: x.tr, dk: 12, ders: "teknik", n0: (dersDurum(state, x.id) || {}).n || 0, bec: "ders:" + x.id } : null; }
  if (t === "y") {
    const T = state.taslak || {}, l = (K.yazma || []).filter((g) => g.gr === a), yarim = l.find((g) => T[g.id] && T[g.id].a > 0 && T[g.id].a < 4), u = lvNo(lv);
    const g = yarim || l.filter((x) => !state.done["writing:" + x.id] && !(x.eski && state.done["writing:" + x.eski])).map((x, i) => [uzaklik(x.lv, u) + i * 0.01, x]).sort((p, q) => p[0] - q[0]).map((p) => p[1])[0];
    return g ? { kod, r: "yazma", id: g.id, lv: g.lv, ad: g.ad, tr: g.tr, dk: Math.min(20, g.dk), a0: yarim ? T[g.id].a : 0 } : null;
  }
  if (t === "k") {
    const x = sinav === "GENEL" || lvNo(lv) < 2 ? siradakiSahne(K.konusma, state, lv, { yeni: true }) : null;
    if (x) return { kod, r: "sahne", id: x.id, lv: x.lv, ad: x.ad[1], tr: x.ad[0], dk: Math.max(4, x.n), n0: ((state.sahne || {})[x.id] || { n: 0 }).n };
    if (lvNo(lv) < 2) return null; const n0 = ((state.speaking && state.speaking.runs) || []).length; return { kod, r: "konusma", sinav: ["IELTS", "TOEFL"].includes(sinav) ? sinav : "IELTS", dk: 12, n0 };
  }
  return null;
}
/* Türkçe konuşana özgü teknik dersleri her sınava uyar; yalnız IELTS'e özgü olan ikisi çeviri sınavlarına önerilmez */
const uygunTeknik = (d, sinav) => !(["YDS", "YOKDIL"].includes(sinav) && ["bc_tfng", "bc_ynng"].includes(d.id));

/* 4 dakikalık yeni uygulama: aynı beceri, başka metin ya da başka cümleler */
export function uygulama(state, K, sinav, ana, o) {
  const { lv, alan } = o, haric = [ana.id], bec = ana.r === "dosya" ? "kelime-baglam" : ana.bec, cumle = (turler) => { for (const y of turler) for (const [s, al] of [[sinav, alan], ...((YEDEK[sinav] || {})[y] || []).map((x) => [x.split(":")[0], null])]) { const x = sec(state, setler(K, s, y, al), { lv, haric, az: 2, yarimOnce: 1 }); if (x) return { ...malzeme(x, { en: 3, yedek: false }), bec: x.m.f }; } return null; };
  if (ana.r === "konusma" || (ana.r === "yazma" && ana.dk > 12)) return null;
  if (ana.r === "yazma") return sinav === "TOEFL" ? cumle(["dizi"]) : null;
  if (ana.r === "ders") { const y = sinav === "YDS" ? ["yapi"] : sinav === "YOKDIL" ? ["kelime"] : sinav === "TOEFL" ? ["dizi"] : null, x = y && cumle(y); if (x) return x; }
  if (ana.r === "dosya" && ["YDS", "YOKDIL"].includes(sinav)) { const x = cumle(["kelime"]); if (x) return x; }          // iki sınavda da kelime sorusu cümle içinde sorulur; ötekilerde bir metinde
  const tur = ana.kod && ana.kod[0] === "p" ? ana.kod.slice(2) : null;
  if (tur && IKIZ[tur] && !ana.metin) { const x = cumle(IKIZ[tur]); if (x) return x; }
  if (ana.r === "dinleme" || ana.r === "sahne") {                       // az sorulu, kısa bir parça; aynı beceri varsa önce o. Karşılıklı konuşmadan sonra da kısa bir kayıt
    const l = [metinler(K, "dinleme", sinav), metinler(K, "dinleme")], k = { haric, kisa: 1, azSoru: 1, az: 2 };
    for (const o2 of [{ bec: ana.bec }, {}]) for (const d of l) { const x = sec(state, d, { lv, ...k, ...o2 }); if (x && Math.abs(lvNo(x.m.lv) - lvNo(lv)) < 2) return { ...malzeme(x), bec: x.m.b.includes(ana.bec) ? ana.bec : baskin(x.m, x.js) }; }
    return null;
  }
  const r = "okuma", alt = LV[Math.max(0, lvNo(lv) - (lvNo(lv) > 1 ? 1 : 0))], l = metinler(K, r, sinav);
  const x = sec(state, l, { lv: alt, haric, bec, konu: ana.konu, kisa: 1, az: 2 }) || sec(state, l, { lv: alt, haric, konu: ana.konu, kisa: 1, az: 2 }) || sec(state, metinler(K, r), { lv: alt, haric, konu: ana.konu, kisa: 1, az: 2 });
  return x ? { ...malzeme(x, { en: 3, bec, yedek: false }), bec } : null;
}

/* defterden vakti gelen iki soru; yoksa vakti gelen kelimeler; o da yoksa bu adım hiç konmaz */
function tekrarAdimi(state, now) {
  const ks = vadesiGelen(state, now).filter((m) => m.kay || m.ref || Array.isArray(m.o)).slice(0, 2).map((m) => m.k);
  if (ks.length) return { s: "tekrar", tip: "yanlis", ks, dk: ks.length + 1 };
  const n = Math.min(5, Object.values(state.srs || {}).filter((c) => c && c.due <= now).length);
  return n ? { s: "tekrar", tip: "kelime", n, dk: 2 } : null;
}

export const kayitOku = (state) => ({ say: {}, gecmis: [], acik: null, ...(state.oturum && state.oturum.say ? state.oturum : {}) });
export const alanOf = (plan) => (plan && plan.sinav === "YOKDIL" ? plan.alan || "sosyal" : null);

/* günün oturumu: { sinav, alan, kod, neden, dk, adimlar } */
export function oturumPlani(state, K, { now = Date.now(), sinav, alan } = {}) {
  const plan = state.plan || { sinav: "GENEL" }, hedef = sinav || (SIRA[plan.sinav] ? plan.sinav : "GENEL"), lv = state.level || "B1";
  const temel = lvNo(lv) < 2 && hedef !== "GENEL", s = temel ? "GENEL" : hedef, al = s === "YOKDIL" ? alan || alanOf(plan) : null;   // sınav soruları B1'den başlar: önce temel
  const kayit = kayitOku(state), sira = SIRA[s], pos = (kayit.say[s] || 0) % sira.length, son = kayit.gecmis.slice(-2), o = { lv, alan: al };
  if (!temel && !sinav && taniGerek(state, s)) { const x = taniPlani(state, K, s, o); if (x) return { ...x, hedef }; }
  const z = son.some((x) => x.z) ? null : zayifBeceri(state, becerileri(K, s), 9).find((x) => x.yan8 / x.son8 >= 0.375), ortak = { sinav: s, hedef, alan: al };
  let ana = null, neden = null, yer = pos;
  const ilk = son[son.length - 1], tk0 = ilk && ilk.kod === "tani" && ilk.s === s && ilk.t ? Object.entries(ilk.t).filter(([, [d, n]]) => n && d / n <= 0.5).sort((p, q) => p[1][0] / p[1][1] - q[1][0] / q[1][1] || q[1][1] - p[1][1])[0] : null;
  if (tk0) { ana = bul(state, K, s, tk0[0], o); if (ana) neden = { k: "taniSon", y: tk0[1][1] - tk0[1][0], n: tk0[1][1] }; }      // başlangıç çalışmasında en çok takıldığı tür önce gelir
  if (z && !ana) {                                                      // zayıf beceri (son sekizde en az üç yanlış) en çok üç oturumda bir öne geçer
    const kod = z.b.includes(":") ? null : KELIME.includes(z.b) ? "w" : z.b !== yalinBec(z.b) ? "l" : z.b.startsWith(s.toLowerCase() + "-") ? "p:" + z.b.slice(s.length + 1) : (TURU[s] || {})[z.b] || "o";
    if (kod && !son.some((x) => x.kod === kod)) { ana = bul(state, K, s, kod, { ...o, zayif: yalinBec(z.b) }); if (ana) neden = { k: "zayif", b: z.b, y: z.yan8, n: z.son8 }; }
  }
  const bakilan = yeniGorulen(kayit, s);                                 // başlangıç çalışmasında görülen türler ilk günlerde sırasını bekler
  for (const gec of bakilan.length ? [1, 0] : [0]) for (let i = 0; !ana && i < sira.length; i++) { yer = (pos + i) % sira.length; if (!gec || !bakilan.includes(sira[yer])) ana = bul(state, K, s, sira[yer], o); }
  let tekrar = 0;
  if (!ana) { ana = eskiSet(state, K, s, sira[pos], o); if (!ana) return null; tekrar = 1; yer = pos; }
  if (!neden) neden = nedenBul(kayit, ana, { s, temel, hedef, tekrar, now });
  const uyg = tekrar ? null : uygulama(state, K, s, ana, o), sorulu = ana.js, ids = bekleyenler(state, K.kopru, gunNo(now)).slice(0, 3).map((x) => x.id), eskiler = tekrarAdimi(state, now);
  const tk = ids.length && eskiler && eskiler.tip === "kelime" ? null : eskiler, kp = ids.length ? { s: "kopru", ids, dk: Math.max(2, ids.length) } : null;      // kitapta yakalanan kelime aynı gün sınav cümlesinde; o gün kelime tekrarının yerine geçer
  const adimlar = [tk, kp, { ...ana, s: "ana" }, sorulu ? { s: "coz", dk: 4 } : null, uyg ? { ...uyg, s: "uyg" } : null].filter(Boolean);
  return { ...ortak, kod: ana.kod, yer, ...(["zayif", "taniSon"].includes(neden.k) ? { z: 1 } : {}), ...(tekrar ? { tekrar: 1 } : {}), neden, dk: adimlar.reduce((a, x) => a + x.dk, 0), adimlar };
}
/* "sınavını tanı": yeni kullanıcı sınavını seçtiyse ve bu sınav için henüz yapılmadıysa (basla.tani, baslangic.jsx) */
export const taniGerek = (state, s) => !!(TANI[s] && state.basla && state.basla.tani && !kayitOku(state).gecmis.some((x) => x.s === s && x.kod === "tani"));
export function taniPlani(state, K, s, { lv, alan }) {
  const adimlar = TANI[s].map(([kod, n]) => {
    const tur = kod.slice(2), x = kod === "l" ? sec(state, metinler(K, "dinleme", s), { lv, kisa: 1, azSoru: 1, az: 2 }) : sec(state, setler(K, s, tur, alan), { lv, az: n || 2 }); if (!x) return null;
    const js = n && n < x.js.length ? Array.from({ length: n }, (_, i) => x.js[Math.round((i * (x.js.length - 1)) / Math.max(1, n - 1))]) : x.js;      // çeviride iki yön de gelsin diye setin başından ve sonundan
    return { ...malzeme({ ...x, js }, { en: 99, yedek: false }), s: "tani", kod, sinav: s, bec: x.m.f };
  }).filter(Boolean);
  return adimlar.length ? { sinav: s, hedef: s, alan, kod: "tani", yer: 0, neden: { k: "tani" }, dk: adimlar.reduce((a, x) => a + x.dk, 0), adimlar } : null;
}
const becerileri = (K, s) => { const b = new Set(); for (const d of K.paket || []) if (d.sinav === s) for (const x of d.l || []) for (const y of x.b || [d.f]) b.add(y); for (const d of K.dosya || []) for (const x of d.l) for (const y of x.b) b.add(y); for (const [r, ek] of [["okuma", (y) => y], ["dinleme", dinBec]]) for (const m of K[r] || []) if (s === "GENEL" || (m.sinav || []).includes(s)) for (const y of m.b) b.add(ek(y)); return [...b]; };

/* "sınavını tanı"dan sonraki altı oturumda: orada çözülen türler (önce hiç bakılmamış olanlar gelsin) */
function yeniGorulen(kayit, s) { const l = kayit.gecmis.filter((x) => x.s === s), i = l.findIndex((x) => x.kod === "tani"); return i < 0 || l.length - i > 6 ? [] : Object.keys(l[i].t || {}); }
/* gerekçe: önce zayıf beceri (yukarıda), sonra yarım kalan iş, ders sırası, hiç çalışılmamış tür, son çalışma */
function nedenBul(kayit, ana, { s, temel, hedef, tekrar, now }) {
  if (tekrar) return { k: "tekrar" };
  if (temel) return { k: "temel", s: hedef };
  if (ana.r === "yazma" && ana.a0) return { k: "taslak" };
  if (ana.r === "ders") return { k: ana.ders === "tekrar" ? "dersTekrar" : ana.ders === "yarim" ? "dersYarim" : ana.ders === "teknik" ? "teknik" : "ders" };
  const eski = [...kayit.gecmis].reverse().find((x) => x.s === s && ((x.kod === ana.kod && !x.a) || (x.kod === "tani" && (x.t || {})[ana.kod])));          // atlanan iş çalışılmış sayılmaz
  if (!eski) return { k: "ilk", kod: ana.kod };
  const [d, n] = eski.kod === "tani" ? eski.t[ana.kod] : [eski.d, eski.n];
  return { k: "ara", kod: ana.kod, g: Math.max(0, gunNo(now) - eski.g), d, n };
}
/* hiç yeni malzeme kalmadı: en uzun süredir görülmeyen set yeniden, sonucu ayrı sayılarak */
function eskiSet(state, K, s, kod, o) {
  const [t, a] = kod.split(":"), l = t === "p" ? setler(K, s, a, o.alan) : [...metinler(K, "okuma", s), ...setler(K, s, "okuma", o.alan)];
  const x = l.map((m) => ({ m, js: Array.from({ length: m.q }, (_, j) => j), t: Math.max(0, ...Array.from({ length: m.q }, (_, j) => ((state.soru || {})[adres(m, j)] || [0, 0, 0, 0])[3])) })).sort((p, q) => p.t - q.t)[0];
  return x ? { kod, ...malzeme(x, {}), bec: baskin(x.m, x.js) || x.m.f } : null;
}

/* ---------- oturumun akışı ---------- */
export const oturumAc = (plan, now = Date.now()) => ({ ...plan, g: gunNo(now), bas: now, adim: 0, c: {} });
/* başka ekranda yapılan iş (ders, yazma, konuşma) bitti mi: kullanıcının kaydından anlaşılır */
export function disBitti(state, a) {
  if (a.r === "ders") return ((dersDurum(state, a.id) || {}).n || 0) > (a.n0 || 0);
  if (a.r === "yazma") return (((state.taslak || {})[a.id] || {}).a || 0) >= ((a.a0 || 0) < 2 ? 2 : 4);
  if (a.r === "konusma") return ((state.speaking && state.speaking.runs) || []).length > (a.n0 || 0);
  if (a.r === "sahne") return ((state.sahne || {})[a.id] || { n: 0 }).n > (a.n0 || 0);
  return false;
}
export const disYol = (a) => (a.r === "ders" ? ["grammar", { id: a.id, ...(a.ders === "tekrar" ? { tekrar: 1 } : {}) }] : a.r === "yazma" ? ["writing", { id: a.id }] : a.r === "sahne" ? ["sahne", { id: a.id }] : ["speakexam", { exam: a.sinav }]);
/* bir adımın bu oturumdaki sonuçları: c = { anahtar: [doğru mu, verilen cevap] } */
export const adimSonuc = (acik, a) => (a.js || []).map((j) => adres(a, j)).filter((k) => acik.c[k]).map((k) => ({ k, ok: acik.c[k][0], v: acik.c[k][1] }));
export function oturumBitir(kayit, now = Date.now()) {
  const a = kayit.acik; if (!a) return kayit;
  if (a.kod === "tani") {                                               // sırayı kaydırmaz; tür tür sonuç bir sonraki planı belirler
    const t = {}; for (const x of a.adimlar) { const r = adimSonuc(a, x); if (r.length) t[x.kod] = [r.filter((y) => y.ok).length, r.length]; }
    const l = Object.values(t), top = (i) => l.reduce((x, y) => x + y[i], 0);
    return { say: kayit.say, gecmis: [...kayit.gecmis, { g: gunNo(now), s: a.sinav, kod: "tani", d: top(0), n: top(1), t }].slice(-80), acik: null };
  }
  const ana = a.adimlar.find((x) => x.s === "ana"), uyg = a.adimlar.find((x) => x.s === "uyg"), r = adimSonuc(a, ana), y = uyg ? adimSonuc(a, uyg) : [];
  const satir = { g: gunNo(now), s: a.sinav, kod: a.kod, d: r.filter((x) => x.ok).length, n: r.length, yd: y.filter((x) => x.ok).length, yn: y.length, ...(a.z ? { z: 1 } : {}), ...(a.tekrar ? { t: 1 } : {}), ...(a.gec ? { a: 1 } : {}) };
  return { say: a.z ? kayit.say : { ...kayit.say, [a.sinav]: (a.yer + 1) % SIRA[a.sinav].length }, gecmis: [...kayit.gecmis, satir].slice(-80), acik: null };   // zayıf beceri oturumu sırayı kaydırmaz
}
/* bugün biten oturumlar */
export const bugunBiten = (state, now = Date.now()) => kayitOku(state).gecmis.filter((x) => x.g === gunNo(now));
/* önümüzdeki günlerde hangi başlıklar geliyor (program önizlemesi): malzemesi bitmiş olanlar atlanır */
export function onizle(state, K, plan, n = 7) {
  const lv = state.level || "B1", s = lvNo(lv) < 2 ? "GENEL" : SIRA[plan.sinav] ? plan.sinav : "GENEL", sira = SIRA[s], o = { lv, alan: s === "YOKDIL" ? alanOf(plan) : null }, out = [];
  const acik = {}; for (const k of new Set(sira)) acik[k] = !K || !!bul(state, K, s, k, o);
  for (let i = kayitOku(state).say[s] || 0; out.length < n && i < 200; i++) if (acik[sira[i % sira.length]]) out.push([s, sira[i % sira.length]]);
  return out;
}
