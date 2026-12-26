/* ============================================================
   APEXFLOW :: KÖPRÜ — kitaplıkta yakalanan kelimeden sınav düzeyinde cümleye
   (saf; ekran bilmez). Edebî alıntı soru olmaz, yalnız kelimenin nerede
   yakalandığını gösterir. Soru, içerik deposundaki kaynak/kopru cümlesinden
   kurulur: kelimenin ilk yarısı yazılıdır, gerisini öğrenci tamamlar.
============================================================ */
import { gunNo } from "./ogren.js";

/* kitap kimliğinde iki nokta yoktur; kendi metinlerimiz "ok:", "pk:" gibi bir önekle yazılır */
export const kitaptanMi = (src) => !!src && !String(src).includes(":");
/* bugün ya da dün kitapta yakalanan, cümlesi olan, sınav cümlesinde henüz görülmemiş kelimeler; en yeni önce.
   kopru: { kume: cümlesi olan kelimeler, bul: kart kimliği → kelime kaydı } */
export function bekleyenler(state, kopru, gun = gunNo()) {
  const b = state.baglam || {}, gor = state.kopru || {};
  if (!kopru) return [];
  return Object.keys(b).filter((id) => kitaptanMi(b[id].src) && b[id].g != null && b[id].g <= gun && gun - b[id].g <= 1 && !gor[id])
    .map((id) => ({ id, v: kopru.bul(id), ...b[id] })).filter((x) => x.v && kopru.kume.has(x.v.w.toLowerCase())).sort((x, y) => y.g - x.g);
}
/* cümledeki biçimin ilk yarısı verilir; kalanı da kelimenin tamamı da doğru sayılır */
export function kopruSoru(x) {
  const [a, b] = x.b, bicim = x.c.slice(a, b), al = Math.max(1, Math.floor(bicim.length / 2)), on = bicim.slice(0, al);
  return { tur: "fill", q: x.c.slice(0, a) + on + "____" + x.c.slice(b), a: [bicim, bicim.slice(al)] };
}
/* konuşmanın ortasından alınan cümlede tek kalan tırnağı at: “No; it would have been strange. → No; it would have been strange. */
export function tekTirnak(s) {
  const say = (c) => s.split(c).length - 1, fark = say("“") - say("”"), duz = say('"') % 2;
  if (fark > 0 && s[0] === "“") return s.slice(1); if (fark < 0 && s.endsWith("”")) return s.slice(0, -1);
  return duz && s[0] === '"' ? s.slice(1) : duz && s.endsWith('"') ? s.slice(0, -1) : s;
}
