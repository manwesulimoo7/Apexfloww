/* ============================================================
   APEXFLOW :: SES — konuşmayı cihazın sesiyle okutan ortak oynatıcı
   Hazır kayıt yoktur: cümleleri tarayıcının sesi okur, ekran bunu söyler.
   Her konuşan ayrı sesle okunur; aynı anda tek oynatıcı çalar.
============================================================ */
import React, { useState, useEffect, useLayoutEffect, useRef, useImperativeHandle, forwardRef } from "react";
import { Play, Pause } from "lucide-react";
import { speak, stopSpeak, speechSupported } from "./lib.js";
import { useLang, t } from "./i18n.js";

export const AKSAN = { f1: "en-GB", f2: "en-US", m1: "en-US", m2: "en-AU" }, SIRA = ["f1", "m1", "m2", "f2"];
/* konuşan → ses: veride yazmıyorsa konuşma sırasına göre */
export const sesler = (ses, kim) => { const ad = [...new Set(ses.map((x) => x[0]))]; return Object.fromEntries(ad.map((a, i) => [a, (kim && kim[a]) || (SIRA.includes(a) ? a : SIRA[i % 4])])); };
let sustur = null;

/* ses: [[konuşan, söz], …]   tek: sınavdaki gibi bir kez   goster: yazısı da görünsün   kanit: işaretlenecek satırlar [[satır, alıntı], …]
   aks: bütün konuşanların aksanı   hiz: okuma hızı   secili: satıra dokununca oradan çalsın   dışarıdan: ref.current.cal(satır) oradan sona kadar, cal([[satır, söz], …]) yalnız onları çalar
   serit: tek satırlık düzen (düğme + ses dalgası), metin dışarıda durur; onAt okunan satırı bildirir   isaret: dalganın altındaki soru numaraları, onIsaret: numaraya basıldı */
export const Oynatici = forwardRef(function Oynatici({ ses, kim, aks, ad, tek, goster, mini, sabit, serit, isaret, onIsaret, onAt, hiz = 0.93, kanit, secili, onBitti, children }, dis) {
  const lang = useLang(), [at, setAt] = useState(-1), [cal, setCal] = useState(false), [bitti, setBitti] = useState(false), nesil = useRef(0), yer = useRef(0), kutu = useRef(null);
  const dur = useRef(null), V = sesler(ses, kim), h = useRef(hiz); h.current = hiz;
  dur.current = () => { nesil.current++; stopSpeak(); setCal(false); };
  useEffect(() => () => { nesil.current++; if (sustur === dur) sustur = null; stopSpeak(); }, []);
  useEffect(() => {                                                     // okunan satır kutunun içinde görünür kalsın; sayfa kaymaz
    const k = kutu.current, s = k && at >= 0 ? k.children[at] : null; if (!s || k.scrollHeight <= k.clientHeight) return;
    if (s.offsetTop < k.scrollTop || s.offsetTop + s.offsetHeight > k.scrollTop + k.clientHeight) k.scrollTop = s.offsetTop - 12;
  }, [at, goster]);
  useEffect(() => { if (onAt) onAt(at); }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  const git = (k, n, l) => {                                              // l: yalnız bu parçalar, [[satır, söz], …] (bir sorunun sesteki anı)
    if (n !== nesil.current) return; const p = l ? l[k] : ses[k] && [k, ses[k][1]];
    if (!p) { setCal(false); setAt(-1); sustur = null; yer.current = 0; if (!l) { setBitti(true); onBitti && onBitti(); } return; }
    if (!l) yer.current = k; setAt(p[0]); const v = V[ses[p[0]][0]];
    speak(p[1], { lang: aks || AKSAN[v], rate: h.current, voice: v, onend: () => setTimeout(() => git(k + 1, n, l), 260) });
  };
  const basla = (k, l) => { if (sustur && sustur !== dur) sustur.current(); else { nesil.current++; stopSpeak(); } sustur = dur; setCal(true); setBitti(false); git(k, ++nesil.current, l); };
  useImperativeHandle(dis, () => ({ cal: (x) => (Array.isArray(x) ? basla(0, x) : basla(x)), dur: () => { sustur = null; dur.current(); } }));
  if (!speechSupported()) return <><p className="sx-warn">{t(lang, "cm.noVoice")}</p>{!tek || goster ? <Yazi ses={ses} /> : null}</>;
  const kapali = tek && bitti, bas = () => { if (cal) { sustur = null; dur.current(); } else basla(bitti ? 0 : yer.current); };
  const dugme = <button className="af-play-btn" disabled={kapali} onClick={bas} aria-label={cal ? t(lang, "common.pause") : t(lang, "kt.listen")}>{cal ? <Pause size={mini ? 19 : 26} /> : <Play size={mini ? 19 : 26} />}</button>;
  if (mini) return <div className="dn-mini">{dugme}<span>{goster ? <span className="en" lang="en">{ses.map((x) => x[1]).join(" … ")}</span> : kapali ? t(lang, "dn.heardOne") : cal ? t(lang, "dn.playing") : t(lang, "kt.listen")}</span></div>;
  const dalga = ses.length > 1 ? <Dalga ses={ses} at={at} bitti={bitti} isaret={isaret} onIsaret={onIsaret} onSec={tek ? null : (k) => basla(k)} /> : null;
  if (serit) return <div className="sv">{dugme}{dalga || <p className="af-play-sub">{t(lang, cal ? "dn.playing" : "kt.listen")}</p>}</div>;
  return (
    <div className={"af-play dn-ses" + (sabit ? "" : " is-grup")}>
      <div className="af-play-row">{dugme}
        <div><p className="af-play-title">{ad}</p><p className="af-play-sub">{kapali ? t(lang, "dn.heard") : tek ? t(lang, "dn.once") : t(lang, "dn.free")}</p></div></div>
      {dalga || <span className="bar"><i style={{ width: (bitti ? 100 : 0) + "%" }} /></span>}
      {children}
      {goster ? <Yazi ses={ses} at={at} kanit={kanit} kutu={kutu} onSatir={secili ? (k) => basla(k) : null} /> : null}
    </div>
  );
});

/* ---------- ses dalgası: her konuşma satırı, uzunluğu kadar yer tutar ----------
   İki konuşan varsa biri yukarı, öteki aşağı çizilir. Çizgi boyları süstür, ses kaydından gelmez; ekranda ölçü diye sunulmaz.
   Dokununca ya da ok tuşlarıyla o satırdan çalar (sınavda kapalı). isaret: [[satır, soru no, doğru mu]] · ust: hep yukarı çizilecek konuşan */
const gurultu = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
export function Dalga({ ses, at, bitti, isaret = [], onSec, onIsaret, ust }) {
  const lang = useLang(), r = useRef(null), [w, setW] = useState(0), n = ses.length, kisi = [...new Set(ses.map((x) => x[0]))], iki = kisi.length > 1, H = 48, ara = n > 24 ? 2 : 4;
  useLayoutEffect(() => { const el = r.current; if (!el) return; const f = () => setW(Math.floor(el.clientWidth)); f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, []);
  const soz = ses.map((x) => Math.max(3, x[1].split(" ").length)), top = soz.reduce((a, b) => a + b, 0), en = Math.max(0, w - ara * (n - 1)); let x0 = 0;
  const l = soz.map((k, i) => { const g = (en * k) / top, y = { i, x: x0, g }; x0 += g + ara; return y; }), yer = (e) => { const x = e.clientX - r.current.getBoundingClientRect().left; let k = 0; for (const y of l) if (x >= y.x) k = y.i; return k; };
  const cubuk = ({ i, x, g }) => { const adet = Math.max(1, Math.floor(g / 4)), adim = g / adet, yon = iki ? ((ust ? ses[i][0] !== ust : kisi.indexOf(ses[i][0]) % 2) ? 1 : -1) : 0; return Array.from({ length: adet }, (_, k) => { const b = (0.3 + 0.7 * gurultu(i + 1, k + 1)) * (yon ? H / 2 - 2 : H - 6), X = x + adim * (k + 0.5); return yon ? `M${X.toFixed(1)} ${H / 2 + yon}V${(H / 2 + yon * b).toFixed(1)}` : `M${X.toFixed(1)} ${((H - b) / 2).toFixed(1)}V${((H + b) / 2).toFixed(1)}`; }).join(""); };
  const son = [], no = !w ? [] : [...isaret].sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([i, n, ok]) => { const y = l[i], x = Math.max(0, Math.min(w - 26, y.x + y.g / 2 - 13)); let k = 0; while (son[k] > x - 3) k++; son[k] = x + 26; return { i, n, ok, x, k }; });      // çakışan numara alt satıra iner
  const tus = (e) => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!k) return; e.preventDefault(); onSec(Math.max(0, Math.min(n - 1, (at < 0 ? (k > 0 ? -1 : n) : at) + k))); };
  const ozel = onSec ? { role: "slider", tabIndex: 0, "aria-label": t(lang, "dy.seek"), "aria-valuemin": 1, "aria-valuemax": n, "aria-valuenow": Math.max(1, at + 1), "aria-valuetext": t(lang, "dy.line", { a: Math.max(1, at + 1), b: n }), onClick: (e) => onSec(yer(e)), onKeyDown: tus } : { role: "progressbar", "aria-label": t(lang, "dy.seek"), "aria-valuemin": 0, "aria-valuemax": n, "aria-valuenow": bitti ? n : Math.max(0, at) };
  return (
    <div className={"dg-k" + (onSec ? " is-sec" : "")}>
      <div className="dg-c" ref={r} {...ozel}>{w ? <svg width={w} height={H} aria-hidden="true">{l.map((y) => <path key={y.i} d={cubuk(y)} className={bitti || y.i < at ? "is-ok" : y.i === at ? "is-now" : ""} />)}</svg> : <span style={{ display: "block", height: H }} />}</div>
      {no.length && onSec ? <div className="dg-i" style={{ height: son.length * 28 }}>{no.map((x) => <button key={x.n} className={x.ok ? "is-ok" : "is-no"} style={{ left: x.x, top: x.k * 28 }} onClick={() => (onIsaret ? onIsaret(x.n) : onSec(x.i))} aria-label={t(lang, "dy.moment", { n: x.n })}>{x.n}</button>)}</div> : null}
    </div>
  );
}

/* konuşma metni: okunan satır belli olur; kanıt sarı çizilir; satıra dokununca oradan okur */
export function Yazi({ ses, at = -1, kanit, kutu, onSatir }) {
  const lang = useLang(), tek = new Set(ses.map((x) => x[0])).size < 2;
  const isle = (x, k) => { const a = (kanit || []).filter((y) => y[0] === k).map((y) => y[1]).find((y) => x.includes(y)); if (!a) return x; const i = x.indexOf(a); return <>{x.slice(0, i)}<mark className="kn">{a}</mark>{x.slice(i + a.length)}</>; };
  return <div className={"af-dialogue" + (tek ? " is-tek" : "")} ref={kutu} lang="en">{ses.map(([sp, x], k) => <p key={k} className={"af-dlg-line" + (k === at ? " is-now" : "")}>{tek ? null : <span className="af-dlg-sp">{sp}</span>}<span className="af-dlg-t" data-t={k}>{isle(x, k)}</span>{onSatir ? <button className="rd-ic dl-s" onClick={() => onSatir(k)} aria-label={t(lang, "dl.from", { n: k + 1 })}><Play size={15} /></button> : null}</p>)}</div>;
}
