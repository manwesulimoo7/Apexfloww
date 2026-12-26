/* ============================================================
   APEXFLOW :: SES — konuşmayı cihazın sesiyle okutan ortak oynatıcı
   Hazır kayıt yoktur: cümleleri tarayıcının sesi okur, ekran bunu söyler.
   Her konuşan ayrı sesle okunur; aynı anda tek oynatıcı çalar.
============================================================ */
import React, { useState, useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import { Play, Pause } from "lucide-react";
import { speak, stopSpeak, speechSupported } from "./lib.js";
import { useLang, t } from "./i18n.js";

const AKSAN = { f1: "en-GB", m1: "en-US", m2: "en-AU" }, SIRA = ["f1", "m1", "m2"];
/* konuşan → ses: veride yazmıyorsa konuşma sırasına göre */
export const sesler = (ses, kim) => { const ad = [...new Set(ses.map((x) => x[0]))]; return Object.fromEntries(ad.map((a, i) => [a, (kim && kim[a]) || (SIRA.includes(a) ? a : SIRA[i % 3])])); };
let sustur = null;

/* ses: [[konuşan, söz], …]   tek: sınavdaki gibi bir kez   goster: yazısı da görünsün   kanit: işaretlenecek satırlar [[satır, alıntı], …]
   aks: bütün konuşanların aksanı   hiz: okuma hızı   secili: satıra dokununca oradan çalsın   dışarıdan: ref.current.cal(satır, yalnızOSatır) */
export const Oynatici = forwardRef(function Oynatici({ ses, kim, aks, ad, tek, goster, mini, sabit, hiz = 0.93, kanit, secili, onBitti, children }, dis) {
  const lang = useLang(), [at, setAt] = useState(-1), [cal, setCal] = useState(false), [bitti, setBitti] = useState(false), nesil = useRef(0), yer = useRef(0), kutu = useRef(null);
  const dur = useRef(null), V = sesler(ses, kim), h = useRef(hiz); h.current = hiz;
  dur.current = () => { nesil.current++; stopSpeak(); setCal(false); };
  useEffect(() => () => { nesil.current++; if (sustur === dur) sustur = null; stopSpeak(); }, []);
  useEffect(() => {                                                     // okunan satır kutunun içinde görünür kalsın; sayfa kaymaz
    const k = kutu.current, s = k && at >= 0 ? k.children[at] : null; if (!s || k.scrollHeight <= k.clientHeight) return;
    if (s.offsetTop < k.scrollTop || s.offsetTop + s.offsetHeight > k.scrollTop + k.clientHeight) k.scrollTop = s.offsetTop - 12;
  }, [at, goster]);
  const git = (k, n, son) => {
    if (n !== nesil.current) return;
    if (k >= ses.length || (son != null && k > son)) { setCal(false); setAt(-1); sustur = null; if (son == null) { setBitti(true); yer.current = 0; onBitti && onBitti(); } return; }
    yer.current = k; setAt(k); const [sp, x] = ses[k], v = V[sp];
    speak(x, { lang: aks || AKSAN[v], rate: h.current, voice: v, onend: () => setTimeout(() => git(k + 1, n, son), 260) });
  };
  const basla = (k, son) => { if (sustur && sustur !== dur) sustur.current(); else { nesil.current++; stopSpeak(); } sustur = dur; setCal(true); setBitti(false); git(k, ++nesil.current, son); };
  useImperativeHandle(dis, () => ({ cal: (k, yalniz) => basla(k, yalniz ? k : undefined), dur: () => dur.current() }));
  if (!speechSupported()) return <><p className="sx-warn">{t(lang, "cm.noVoice")}</p>{!tek || goster ? <Yazi ses={ses} /> : null}</>;
  const kapali = tek && bitti, bas = () => { if (cal) { sustur = null; dur.current(); } else basla(bitti ? 0 : yer.current); };
  const dugme = <button className="af-play-btn" disabled={kapali} onClick={bas} aria-label={cal ? t(lang, "common.pause") : t(lang, "kt.listen")}>{cal ? <Pause size={mini ? 19 : 26} /> : <Play size={mini ? 19 : 26} />}</button>;
  if (mini) return <div className="dn-mini">{dugme}<span>{goster ? <span className="en" lang="en">{ses[0][1]}</span> : kapali ? t(lang, "dn.heardOne") : cal ? t(lang, "dn.playing") : t(lang, "kt.listen")}</span></div>;
  return (
    <div className={"af-play dn-ses" + (sabit ? "" : " is-grup")}>
      <div className="af-play-row">{dugme}
        <div><p className="af-play-title">{ad}</p><p className="af-play-sub">{kapali ? t(lang, "dn.heard") : tek ? t(lang, "dn.once") : t(lang, "dn.free")}</p></div></div>
      <span className="bar"><i style={{ width: (bitti ? 100 : (100 * Math.max(0, at)) / ses.length) + "%" }} /></span>
      {children}
      {goster ? <Yazi ses={ses} at={at} kanit={kanit} kutu={kutu} onSatir={secili ? (k) => basla(k) : null} /> : null}
    </div>
  );
});

/* konuşma metni: okunan satır belli olur; kanıt sarı çizilir; satıra dokununca oradan okur */
function Yazi({ ses, at = -1, kanit, kutu, onSatir }) {
  const lang = useLang(), tek = new Set(ses.map((x) => x[0])).size < 2;
  const isle = (x, k) => { const a = (kanit || []).filter((y) => y[0] === k).map((y) => y[1]).find((y) => x.includes(y)); if (!a) return x; const i = x.indexOf(a); return <>{x.slice(0, i)}<mark className="kn">{a}</mark>{x.slice(i + a.length)}</>; };
  return <div className={"af-dialogue" + (tek ? " is-tek" : "")} ref={kutu} lang="en">{ses.map(([sp, x], k) => <p key={k} className={"af-dlg-line" + (k === at ? " is-now" : "")}>{tek ? null : <span className="af-dlg-sp">{sp}</span>}<span className="af-dlg-t">{isle(x, k)}</span>{onSatir ? <button className="rd-ic dl-s" onClick={() => onSatir(k)} aria-label={t(lang, "dl.from", { n: k + 1 })}><Play size={15} /></button> : null}</p>)}</div>;
}
