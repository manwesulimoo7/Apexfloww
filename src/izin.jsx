/* ============================================================
   APEXFLOW :: İZİN — yazı ya da ses cihazdan çıkmadan önce sorulur
   Cevap bir kez verilir, Ayarlar'dan değiştirilir. "Hayır" denirse
   uygulama çalışmaya devam eder: yazı cihazda denetlenir, konuşmada
   yalnız duraklamalar ölçülür.
============================================================ */
import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useLang, t } from "./i18n.js";

/* k: ayarın adı, m: metin öneki, hayir: "hayır" cevabı saklanır mı, yine: daha önce "hayır" dendiyse yeniden sorulur mu */
const TUR = {
  yazi: { k: "aiIzin", m: "iz.", hayir: false, yine: true },          // düğmeye her bastığında yeniden sorulabilir
  ses: { k: "spkText", m: "iz.s", hayir: true, yine: false },         // konuşma sınavı: hayır denirse yazıya dökmeden sürer
  lab: { k: "spkText", m: "iz.l", hayir: false, yine: true },         // ses laboratuvarı tanıma olmadan çalışamaz
  sahne: { k: "spkText", m: "iz.r", hayir: false, yine: true },       // karşılıklı konuşma: istemezse mikrofonsuz sürer
};
/* [iste, kutu]: iste(evet, hayir) cevap belliyse hemen çalışır, değilse kutuyu açar */
export function useIzin(store, tur = "yazi") {
  const lang = useLang(), [bek, setBek] = useState(null), T = TUR[tur], v = store.state.settings[T.k];
  const kapat = (f) => { setBek(null); if (f) f(); };
  const iste = (evet, hayir) => { if (v === true) evet(); else if (v === false && !T.yine) { if (hayir) hayir(); } else setBek({ evet, hayir }); };
  const kutu = bek ? (
    <div className="iz" role="alertdialog" aria-label={t(lang, T.m + "title")}>
      <p className="iz-b"><ShieldCheck size={19} /> {t(lang, T.m + "title")}</p><p>{t(lang, T.m + "body")}</p>
      <div className="ok-b"><button className="af-q-next" autoFocus onClick={() => { store.setSetting(T.k, true); kapat(bek.evet); }}>{t(lang, T.m + "yes")}</button><button className="af-ghost" onClick={() => { if (T.hayir) store.setSetting(T.k, false); kapat(bek.hayir); }}>{t(lang, T.m + "no")}</button></div>
    </div>
  ) : null;
  return [iste, kutu];
}
/* Ayarlar: verilen izni gösterir, geri alır */
export function IzinSatiri({ store }) {
  const lang = useLang(), s = store.state.settings;
  return (
    <div className="iz-s"><b>{t(lang, "iz.ayar")}</b>
      <p>{t(lang, s.aiIzin ? "iz.on" : "iz.off")} {s.aiIzin ? <button className="lnk" onClick={() => store.setSetting("aiIzin", false)}>{t(lang, "iz.geri")}</button> : null}</p>
      <p>{t(lang, s.spkText === true ? "iz.sOn" : "iz.sOff")} {s.spkText === true ? <button className="lnk" onClick={() => store.setSetting("spkText", false)}>{t(lang, "iz.geri")}</button> : null}</p>
    </div>
  );
}
