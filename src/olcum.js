/* ============================================================
   APEXFLOW :: ÖLÇÜM — "Ölçülen beceriler" raporunun sayıları (saf; ekran bilmez)
   Başarı tek şeydir: hiç görülmemiş bir soruyu ilk denemede bilmek.
   Görülmüş soru, ipucuyla çözülen soru, deneme sınavı ve XP ayrı durur.
============================================================ */
import { YETER, beceriOzet, yalinBec } from "./ogren.js";

/* gerçek başarı büyük olasılıkla hangi aralıkta: Wilson aralığı (%95) → [alt, üst] yüzde. Az soruda geniş, soru arttıkça dar */
export function aralik(d, n) {
  if (!n) return null;
  const z = 1.96, p = d / n, a = 1 + (z * z) / n, m = (p + (z * z) / (2 * n)) / a, s = (z / a) * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, Math.round(100 * (m - s))), Math.min(100, Math.round(100 * (m + s)))];
}
const yuzde = (x) => ({ ...x, yeter: x.n >= YETER, yuzde: x.n ? Math.round((100 * x.d) / x.n) : null, ar: aralik(x.d, x.n) });

/* soru geçmişinden toplam: n yeni soru, d ilk denemede doğru, gn/gd aynı sorunun sonraki denemeleri. İpucuyla açılan soru (ilk deneme = null) sayılmaz */
export function topla(state, uyar) {
  const o = { n: 0, d: 0, gn: 0, gd: 0 };
  for (const [k, x] of Object.entries(state.soru || {})) if (x[2] != null && uyar(k)) { o.n++; o.d += x[2]; o.gn += x[0] - 1; o.gd += Math.max(0, x[1] - x[2]); }
  return yuzde(o);
}
const CALISMA = /^(?:ok|pk|dl|ds|kd):/;                                 // okuma, soru setleri, dinleme, dersler, kelime dosyaları; denemeler (dn:), dikte (dk:) ve köprü (kp:) dışarıda
export const genelOzet = (state) => topla(state, (k) => CALISMA.test(k));
/* sınavın bir soru türü; YÖKDİL'de yalnız seçili alanın setleri */
export const turOzet = (state, sinav, tur, alan) => { const on = `pk:${sinav.toLowerCase()}-${tur}`; return topla(state, (k) => k.startsWith(on + "-") || k.startsWith(on + (alan ? "_" + alan + "-" : "_"))); };

/* alt beceriler: tur "okuma" | "dinleme" | "ders" | "cumle" | "kelime" */
const cins = (b) => (b.startsWith("ders:") ? "ders" : /^(?:esdizim|sozcuk|karisan|kullanim)$/.test(b) ? "kelime" : yalinBec(b) !== b ? "dinleme" : /^(?:yds|yokdil|ielts|toefl)-/.test(b) ? "cumle" : "okuma");
export function beceriler(state, tur) {
  return Object.keys(state.bec || {}).filter((b) => cins(b) === tur).map((b) => { const o = beceriOzet(state, b); return { b, ...o, ar: aralik(o.d, o.n) }; }).filter((x) => x.n || x.gn)
    .sort((a, b) => b.yeter - a.yeter || (a.yeter ? a.yuzde - b.yuzde : b.n - a.n) || a.b.localeCompare(b.b));
}
/* yanlıştan sonra aynı becerinin başka metindeki yeni soruları */
export const tasima = (state) => Object.values(state.bec || {}).reduce((o, x) => ({ n: o.n + (x.tn || 0), d: o.d + (x.td || 0) }), { n: 0, d: 0 });
/* soru başına ortalama saniye: yalnız cümle soruları ve okuma (dinlemede süreyi kayıt belirler) */
export function tempo(state) {
  const l = Object.entries(state.bec || {}).filter(([b, x]) => ["cumle", "okuma"].includes(cins(b)) && x.sn), n = l.reduce((a, [, x]) => a + x.n, 0);
  return n >= YETER ? { n, sn: Math.round(l.reduce((a, [, x]) => a + x.sn, 0) / n) } : null;
}
/* denemeler: ilk sınav çözümü ayrı; yinelenen ve süresiz çözümler ölçü sayılmaz */
export const denemeKayit = (state) => [...((state.deneme && state.deneme.runs) || [])].reverse().map((r) => ({ ...r, ilk: (r.no || 1) === 1 && r.kip === "sinav" }));
