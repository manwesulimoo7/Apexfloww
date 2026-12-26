/* ============================================================
   APEXFLOW :: PLAN — sınava ve günlük süreye göre günün işleri (saf; ekran bilmez)
   Her günün ilk işi 20 dakikalık oturumdur (oturum.js). Daha uzun çalışanlara
   kalan süre yalnız o sınavda karşılığı olan işlerle doldurulur; genel İngilizce
   desteği ayrı ve isteğe bağlı gösterilir.
============================================================ */
/* her iş: [ekran, dakika, günlük sayaç, hedef] */
export const IS = {
  oturum: ["bugun", 20, "oturum", 1], tur: ["tur", 8, "m:tur", 8],
  kelime: ["vocab", 6, "vocab", 15], cumle: ["cumle", 6, "cumle", 10], oku: ["kitaplik", 10, "read", 1], defter: ["defter", 5, "defter", 5],
  gramer: ["grammar", 10, "grammar", 1], dinle: ["listening", 8, "listening", 1], konus: ["speakexam", 12, "konus", 1], sahne: ["sahne", 6, "m:sahne", 1], yaz: ["writing", 20, "writing", 1], deneme: ["deneme", 60, "deneme", 1],
  cloze: ["cloze", 8, "m:cloze", 5], acloze: ["acloze", 8, "m:acloze", 5], restate: ["restate", 8, "m:restate", 8], paracomp: ["paracomp", 9, "m:paracomp", 8], oddout: ["oddout", 9, "m:oddout", 8], dialogue: ["dialogue", 7, "m:dialogue", 8], translate: ["translate", 9, "m:translate", 8],
  makale: ["articles", 10, "m:articles", 3], dosya: ["dosya", 12, "m:dosya", 9], baglac: ["connector", 4, "m:connector", 8], sesler: ["sesler", 5, "m:sesler", 10],
};
/* o sınavda karşılığı olan işler. YDS ve YÖKDİL'de dinleme, konuşma ve yazma yoktur;
   diyalog ve anlamca en yakın cümle yalnız YDS'de sorulur. */
export const SINAV_ISI = {
  YDS: ["tur", "makale", "gramer", "dosya", "baglac", "translate", "cloze", "restate", "oddout", "paracomp", "dialogue", "acloze"],
  YOKDIL: ["tur", "makale", "gramer", "dosya", "translate", "baglac", "cloze", "oddout", "paracomp", "acloze"],
  IELTS: ["dinle", "makale", "konus", "yaz", "tur", "dosya", "sesler"],
  TOEFL: ["dinle", "tur", "konus", "yaz", "makale", "dosya", "sesler"],
  GENEL: ["gramer", "dinle", "oku", "cumle", "sahne", "makale", "dosya", "sesler"],
};
/* sınavda karşılığı olmayan, genel İngilizceyi besleyen isteğe bağlı işler */
export const DESTEK = { YDS: ["oku", "cumle", "dinle"], YOKDIL: ["oku", "cumle", "dinle"], IELTS: ["oku", "cumle"], TOEFL: ["oku", "cumle"], GENEL: [] };
export const DAKIKA = [20, 40, 60, 90];
const DENEME_GUNU = 5;                                                 // cumartesi

/* deneme: hiç çözülmemiş deneme var mı (bilinmiyorsa var sayılır) */
export function gunIsleri(plan, gun, defterVadeli = 0, deneme = true) {
  const p = plan || { sinav: "GENEL", dk: 20 }, s = SINAV_ISI[p.sinav] ? p.sinav : "GENEL", w = (gun.getDay() + 6) % 7, dk = p.dk || 20;
  if (deneme && s !== "GENEL" && w === DENEME_GUNU && dk >= 60) return dk >= 90 ? ["oturum", "deneme"] : ["deneme"];   // haftada bir gün süreli deneme
  const out = ["oturum"], top = () => out.reduce((a, k) => a + IS[k][1], 0), ekle = (k) => { if (!out.includes(k) && top() + IS[k][1] <= dk * 1.12) out.push(k); };
  if (dk > 20) ekle("kelime");
  if (defterVadeli >= 5) ekle("defter");
  const l = SINAV_ISI[s], bas = (w * 2) % l.length;                    // her gün başka işten başla
  for (let i = 0; i < l.length; i++) ekle(l[(bas + i) % l.length]);
  return out;
}
export const destek = (plan) => DESTEK[plan && DESTEK[plan.sinav] ? plan.sinav : "GENEL"];
export const bitti = (daily, k) => (daily[IS[k][2]] || 0) >= IS[k][3];
export const isDk = (k) => IS[k][1];
