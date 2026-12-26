/* ============================================================
   APEXFLOW :: SES LABORATUVARI — ship mi, sheep mi?
   Türkçede olmayan ya da karışan sesler, tek sesle ayrılan kelime çiftleriyle.
   Kulak: duyduğunu seç. Ağız: söyle, tarayıcının ne duyduğuna bak.
   Telaffuz puanı verilmez; yalnız hangi kelimenin anlaşıldığı söylenir.
============================================================ */
import React, { useState, useEffect, useMemo, useRef } from "react";
import { Ear, Mic, Volume2, ArrowRight, ChevronRight, Check, X, RotateCcw } from "lucide-react";
import { speak, stopSpeak, primeVoice, speechSupported } from "./lib.js";
import { useLang, t } from "./i18n.js";
import { load } from "./kaynak.js";
import { neDuyuldu, shuffle } from "./soru.js";
import { dinleBir, tanimaVar } from "./mic.js";
import { useIzin } from "./izin.jsx";
import { Dots } from "./cini.jsx";
import { ModuleBar, MCQRunner } from "./modules.jsx";
import { useLoad, Loading, Say } from "./kelime.jsx";

const N = 10, M = 8;
const soyle = (w, ses) => speak(w, { lang: "en-US", rate: 0.82, voice: ses || ["f1", "m1", "m2"][Math.floor(Math.random() * 3)] });   // farklı sesler: kulak sese değil farka alışsın
const Ikili = ({ x, big }) => <span className={"ik" + (big ? " is-big" : "")} aria-hidden="true"><b>{x.ka}</b><b>{x.kb}</b></span>;

export function SoundRoom({ store, ctx, go, onBack, award }) {
  const lang = useLang(), v = useLoad(() => load("sesler.json"), []), { state } = store;
  if (!v.v) return <><ModuleBar title={t(lang, "sl.title")} onBack={onBack} /><Loading err={v.err} retry={v.retry} /></>;
  const x = ctx.ses && v.v.s.find((s) => s.id === ctx.ses), P = { x, es: v.v.es || {}, store, go, onBack, award };
  if (x && ctx.mod === "kulak") return <Kulak {...P} />;
  if (x && ctx.mod === "agiz") return <Agiz {...P} />;
  if (x) return <Cift {...P} />;
  const st = (k) => (state.stats && state.stats[k]) || null, yuz = (s) => Math.round((100 * s.c) / s.t);
  return (
    <>
      <ModuleBar title={t(lang, "sl.title")} sub={t(lang, "sl.sub", { a: v.v.s.length, b: v.v.s.reduce((a, s) => a + s.c.length, 0) })} onBack={onBack} />
      <p className="lead">{t(lang, "sl.lead")}</p>
      <div className="rows sl-r">{v.v.s.map((s) => { const k = st("sk_" + s.id), a = st("sa_" + s.id); return (
        <button key={s.id} className="row" onClick={() => go("sesler", { ses: s.id })}><Ikili x={s} /><span className="row-t"><b className="en">{lang === "en" ? s.ad.replace(" ve ", " and ") : s.ad}</b><small>{k || a ? [k && t(lang, "sl.pKulak", { p: yuz(k) }), a && t(lang, "sl.pAgiz", { p: yuz(a) })].filter(Boolean).join(", ") : t(lang, "sl.count", { n: s.c.length })}</small></span><ChevronRight size={18} className="row-go" /></button>); })}</div>
      <p className="fine kt-src">{t(lang, "sl.note")}</p>
    </>
  );
}

/* bir ses farkı: nasıl çıkar, neye dikkat edilir, bütün çiftler */
function Cift({ x, go, onBack }) {
  const lang = useLang();
  useEffect(() => { window.scrollTo(0, 0); return () => stopSpeak(); }, []);
  const [w1, , w2] = x.c[0];
  return (
    <>
      <ModuleBar title={lang === "en" ? x.ad.replace(" ve ", " and ") : x.ad} sub={`/${x.a}/  /${x.b}/`} onBack={onBack} />
      <div className="sl-2">{[[x.ka, w1, x.ip[0]], [x.kb, w2, x.ip[1]]].map(([ipa, w, ip]) => (
        <section key={w}><button className="sl-b" onClick={() => soyle(w, "f1")} aria-label={t(lang, "sz.listen") + ": " + w}><span>{ipa}</span></button><h2 className="en">{w}</h2>{lang === "tr" ? <p>{ip}</p> : null}</section>))}</div>
      {lang === "tr" ? <p className="rd-tip">{x.ip[2]}</p> : null}
      <div className="af-result-row is-left sl-go"><button className="af-q-next" disabled={!speechSupported()} onClick={() => { primeVoice(); go("sesler", { ses: x.id, mod: "kulak" }); }}><Ear size={17} /> {t(lang, "sl.ear")}</button><button className="af-ghost" onClick={() => go("sesler", { ses: x.id, mod: "agiz" })}><Mic size={17} /> {t(lang, "sl.mouth")}</button></div>
      <h2 className="bp-h">{t(lang, "sl.all", { n: x.c.length })}</h2>
      <ul className="sl-l">{x.c.map(([a, at, b, bt]) => <li key={a + b}>{[[a, at], [b, bt]].map(([w, tr]) => <span key={w}><Say text={w} rate={0.82} /><span><b className="en">{w}</b><small>{tr}</small></span></span>)}</li>)}</ul>
    </>
  );
}

function Cal({ w, iki, checked, lang }) {
  const ses = useRef(["f1", "m1", "m2"][Math.floor(Math.random() * 3)]);
  useEffect(() => { const id = setTimeout(() => soyle(w, ses.current), 380); return () => { clearTimeout(id); stopSpeak(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="sl-cal">
      {checked ? iki.map((k) => <button key={k} className="af-ghost" onClick={() => soyle(k, ses.current)}><Volume2 size={17} /> <span className="en">{k}</span></button>)
        : <button className="af-play-btn" onClick={() => soyle(w, ses.current)} aria-label={t(lang, "sl.replay")}><Volume2 size={27} /></button>}
    </div>
  );
}
function Kulak({ x, store, award, onBack }) {
  const lang = useLang(), [tur, setTur] = useState(0), [skor, setSkor] = useState(null);
  const set = useMemo(() => { const c = shuffle(x.c), l = [...c, ...shuffle(x.c), ...shuffle(x.c)].slice(0, N); return l.map(([a, at, b, bt]) => ({ a, at, b, bt, hangi: Math.random() < 0.5 ? 0 : 1 })); }, [tur]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = set.map((s) => { const w = s.hangi ? s.b : s.a, o = s.hangi ? s.a : s.b, ip = x.ip[2]; return { q: t(lang, "sl.which"), opts: [`${s.a} (${s.at})`, `${s.b} (${s.bt})`], ans: s.hangi, tr: `${w} okundu, ${o} değil. ${ip}`, en: `It was ${w}, not ${o}.`, w }; });
  return (
    <><ModuleBar title={t(lang, "sl.ear")} sub={lang === "en" ? x.ad.replace(" ve ", " and ") : x.ad} onBack={onBack} />
      {skor == null ? <MCQRunner key={tur} items={items} award={award} points={9} store={store} statKey={"sk_" + x.id} header={(i, ch) => <Cal key={i} w={items[i].w} iki={[set[i].a, set[i].b]} checked={ch} lang={lang} />} onFinish={(n) => { setSkor(n); store.touchStreak(); }} />
        : <div className="af-result"><div className="af-result-cap">{t(lang, "sl.ear")}</div><div className="af-result-lv">{skor}/{N}</div><p className="af-result-blurb">{t(lang, skor >= 9 ? "sl.r1" : skor >= 7 ? "sl.r2" : "sl.r3")}</p><div className="af-result-row"><button className="af-q-next" onClick={() => { setSkor(null); setTur(tur + 1); }}>{t(lang, "sl.again")}</button><button className="af-ghost" onClick={onBack}>{t(lang, "sl.back")}</button></div></div>}</>
  );
}

/* söyleme: tarayıcının tanıma servisi hangi kelimeyi duydu? */
function Agiz({ x, es, store, award, onBack }) {
  const lang = useLang();
  const set = useMemo(() => { const iyi = shuffle(x.c.filter((c) => c[4])), diger = shuffle(x.c.filter((c) => !c[4])); return [...iyi, ...diger].slice(0, M).map((c, i) => (i % 2 ? { w: c[2], tr: c[3], o: c[0], y: 1 } : { w: c[0], tr: c[1], o: c[2], y: 0 })); }, [x]);
  const [i, setI] = useState(0), [hist, setHist] = useState([]), [dur, setDur] = useState("bos"), [son, setSon] = useState(null), [kez, setKez] = useState(0), oturum = useRef(null), [iste, kutu] = useIzin(store, "lab");
  useEffect(() => () => { if (oturum.current) oturum.current.dur(); stopSpeak(); }, []);
  const bas = <ModuleBar title={t(lang, "sl.mouth")} sub={lang === "en" ? x.ad.replace(" ve ", " and ") : x.ad} onBack={onBack} right={i < set.length ? <span className="af-modbar-count">{i + 1}/{set.length}</span> : null} />;
  if (!tanimaVar()) return <>{bas}<p className="sx-warn">{t(lang, "sl.noRec")}</p></>;
  if (i >= set.length) { const ok = hist.filter(Boolean).length; return <>{bas}<div className="af-result"><div className="af-result-cap">{t(lang, "sl.understood")}</div><div className="af-result-lv">{ok}/{set.length}</div><p className="af-result-blurb">{t(lang, "sl.mNote")}</p><div className="af-result-row"><button className="af-q-next" onClick={() => { setI(0); setHist([]); setSon(null); setKez(0); }}>{t(lang, "sl.again")}</button><button className="af-ghost" onClick={onBack}>{t(lang, "sl.back")}</button></div></div></>; }
  const q = set[i], bitti = son && (son.r === "ok" || (kez >= 3 && son.r !== "sessiz" && son.r !== "hata"));
  const dinle = async () => {
    stopSpeak(); setSon(null); setDur("dinliyor");
    const o = (oturum.current = dinleBir({ lang: "en-US" })), r = await o.soz; if (oturum.current !== o) return;
    oturum.current = null; setDur("bos");
    if (["not-allowed", "service-not-allowed", "audio-capture", "network", "start"].includes(r.err)) { setSon({ r: "hata", e: r.err }); return; }
    const d = neDuyuldu(r.alts, q.w, q.o, es), k = d.r === "sessiz" ? kez : kez + 1; setSon(d); setKez(k);
    if (d.r === "ok" || (k >= 3 && d.r !== "sessiz")) { const ok = d.r === "ok"; setHist((h) => [...h, ok]); award(12, ok); store.recordStat("sa_" + x.id, ok); }
  };
  const ileri = () => { if (i + 1 >= set.length) store.touchStreak(); setI(i + 1); setSon(null); setKez(0); };
  return (
    <>{bas}
      <div className="q-top"><Dots n={set.length} at={i} hist={hist} /></div>
      <section className="sl-w"><p>{t(lang, "sl.say")}</p><h2 className="en">{q.w}</h2><p className="sl-tr">{q.tr}</p><p className="sl-i"><b>/{q.y ? x.kb : x.ka}/</b> {lang === "tr" ? x.ip[q.y] : null}</p><button className="af-ghost" onClick={() => soyle(q.w)}><Volume2 size={17} /> {t(lang, "sl.model")}</button></section>
      <div aria-live="polite">{son ? <div className={"cm-r" + (son.r === "ok" ? " is-ok" : "")}><p className="cm-s"><b>{son.r === "ok" ? <><Check size={17} /> {t(lang, "sl.ok")}</> : son.r === "oteki" ? <><X size={17} /> {t(lang, "sl.other", { w: q.o })}</> : son.r === "baska" ? t(lang, "sl.else", { w: son.w }) : son.r === "hata" ? t(lang, son.e === "network" ? "sl.eNet" : "sl.eMic") : t(lang, "sl.silent")}</b></p>{son.r === "oteki" && lang === "tr" ? <p>{x.ip[q.y]}</p> : null}</div> : null}</div>
      {bitti ? <button className="af-q-next" autoFocus onClick={ileri}>{i + 1 < set.length ? t(lang, "common.continue") : t(lang, "common.finish")} <ArrowRight size={16} /></button>
        : <button className={"af-q-next sl-mic" + (dur === "dinliyor" ? " is-on" : "")} disabled={dur === "dinliyor"} onClick={() => iste(dinle)}>{dur === "dinliyor" ? <><Mic size={18} /> {t(lang, "sl.listening")}</> : son ? <><RotateCcw size={17} /> {t(lang, "sl.retry")}</> : <><Mic size={18} /> {t(lang, "sl.speak")}</>}</button>}
      {kutu}{!bitti && kez > 0 ? <button className="af-support-later sl-skip" onClick={() => { setHist((h) => [...h, false]); award(12, false); store.recordStat("sa_" + x.id, false); ileri(); }}>{t(lang, "sl.skip")}</button> : null}
      <p className="fine kt-src">{t(lang, "sl.privacy")}</p>
    </>
  );
}
