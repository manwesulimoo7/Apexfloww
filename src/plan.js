/* ============================================================
   APEXFLOW :: PLAN — sınava ve günlük süreye göre günün işleri (saf; ekran bilmez)
============================================================ */
/* her iş: [ekran, dakika, günlük sayaç, hedef] */
export const IS = {
  kelime: ["vocab", 6, "vocab", 15], cumle: ["cumle", 6, "cumle", 10], oku: ["kitaplik", 10, "read", 1], defter: ["defter", 5, "defter", 5],
  gramer: ["grammar", 10, "grammar", 1], dinle: ["listening", 8, "listening", 1], konus: ["speakexam", 12, "konus", 1], yaz: ["writing", 25, "writing", 1], deneme: ["deneme", 60, "deneme", 1],
  cloze: ["cloze", 8, "m:cloze", 5], acloze: ["acloze", 8, "m:acloze", 5], restate: ["restate", 8, "m:restate", 8], paracomp: ["paracomp", 9, "m:paracomp", 8], oddout: ["oddout", 9, "m:oddout", 8], dialogue: ["dialogue", 7, "m:dialogue", 8], translate: ["translate", 9, "m:translate", 8],
  makale: ["articles", 10, "m:articles", 3], baglac: ["connector", 4, "m:connector", 8], matris: ["reading", 15, "m:reading", 4], sesler: ["sesler", 5, "m:sesler", 10],
};
/* haftanın günlerine göre ana iş (pazartesiden başlar) */
const HAFTA = {
  YDS: ["acloze", "restate", "cloze", "paracomp", "translate", "deneme", "oddout"], YOKDIL: ["cloze", "translate", "acloze", "oddout", "paracomp", "deneme", "restate"],
  IELTS: ["matris", "dinle", "yaz", "konus", "makale", "deneme", "dinle"], TOEFL: ["konus", "makale", "cumle", "yaz", "dinle", "konus", "makale"], GENEL: ["gramer", "dinle", "makale", "gramer", "konus", "oku", "dinle"],
};
const IKINCI = { YDS: ["dialogue", "gramer", "oddout", "baglac", "gramer", "restate", "translate"], YOKDIL: ["gramer", "restate", "baglac", "gramer", "translate", "cloze", "paracomp"], IELTS: ["yaz", "sesler", "makale", "dinle", "sesler", "konus", "matris"], TOEFL: ["dinle", "sesler", "makale", "dinle", "yaz", "sesler", "konus"], GENEL: ["sesler", "gramer", "konus", "sesler", "makale", "gramer", "sesler"] };
export const DAKIKA = [20, 40, 60, 90];
export function gunIsleri(plan, gun, defterVadeli = 0) {
  const p = plan || { sinav: "GENEL", dk: 20 }, s = HAFTA[p.sinav] ? p.sinav : "GENEL", w = (gun.getDay() + 6) % 7, out = [], dk = p.dk || 20;
  const top = () => out.reduce((a, k) => a + IS[k][1], 0), ekle = (k) => { if (!out.includes(k)) out.push(k); };
  ekle("kelime");
  if (defterVadeli >= 5) ekle("defter");
  const ana = HAFTA[s][w];
  ekle(ana === "deneme" && dk < 60 ? HAFTA[s][(w + 3) % 7] : ana);   // kısa günlerde deneme oturumu sığmaz
  // kalan süreyi doldur: önce okuma ve cümle (gün aşırı öne geçerler), sonra ikinci sınav işi ve diğer beceriler
  const sira = [...(w % 2 ? ["oku", "cumle"] : ["cumle", "oku"]), IKINCI[s][w], "dinle", "gramer", "makale", "konus", "baglac", IKINCI[s][(w + 3) % 7], HAFTA[s][(w + 1) % 7], HAFTA[s][(w + 4) % 7]];
  for (const k of sira) if (k !== "deneme" && k !== "yaz" && top() + IS[k][1] <= dk * 1.12) ekle(k);
  return out;
}
export const bitti = (daily, k) => (daily[IS[k][2]] || 0) >= IS[k][3];
export const isDk = (k) => IS[k][1];
