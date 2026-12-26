/* ============================================================
   APEXFLOW :: KARŞILIKLI KONUŞMA — konuşmanın yarısı öğrencide
   Karşıdakinin sözünü cihazın sesi okur. Sıra öğrenciye gelince ne
   söyleyeceği yazar, İngilizcesini o kurar; sonra örneklerle karşılaştırır
   ve nasıl geçtiğini kendi işaretler. Puan verilmez.
   Dalga konuşmanın kendisidir: karşıdaki yukarı, öğrenci aşağı çizilir.
   Sahneler: kaynak/konusma/karsilikli.json · saf mantık: konusma.js
============================================================ */
import React, { useState, useEffect, useMemo, useRef } from "react";
import { ArrowRight, Check, Eye, Lightbulb, Mic, Repeat2, RotateCcw, SkipForward } from "lucide-react";
import { speak, stopSpeak, primeVoice, speechSupported } from "./lib.js";
import { useLang, t, pick } from "./i18n.js";
import { MODULE_INFO } from "./catalog.js";
import { loadDizin, loadBirim } from "./kaynak.js";
import { duyulan, rolDegis, sahneYaz, siradakiSahne } from "./konusma.js";
import { dinleBir, tanimaVar } from "./mic.js";
import { useIzin } from "./izin.jsx";
import { AKSAN, Dalga, Oynatici } from "./ses.jsx";
import { ModuleBar, SupportEndCard, lvCls } from "./modules.jsx";
import { useLoad, Loading, Say, odakla } from "./kelime.jsx";
import { Sozlukce } from "./metin.jsx";
import { Ipucu } from "./ornek.jsx";

const ad = (lang) => pick(lang, MODULE_INFO.sahne.name, MODULE_INFO.sahne.name_en);

export function SahneOdasi({ store, ctx, go, onBack }) {
  const lang = useLang(), diz = useLoad(() => loadDizin("konusma"), []);
  if (!diz.v) return <><ModuleBar title={ad(lang)} onBack={onBack} /><Loading err={diz.err} retry={diz.retry} /></>;
  const d = diz.v.find((x) => x.id === ctx.id), P = { dizin: diz.v, store, go, onBack };
  return d ? <SahneEkrani key={d.id} d={d} {...P} /> : <Liste {...P} />;
}

function Liste({ dizin, store, go, onBack }) {
  const lang = useLang(), { state } = store, S = state.sahne || {}, x = siradakiSahne(dizin, state, state.level || "A1"), hal = (s) => { const e = S[s.id]; return e ? t(lang, "sh.st", { a: e.r || 0, b: e.t || s.n }) : null; };
  return (
    <>
      <ModuleBar title={ad(lang)} sub={t(lang, "sh.sub", { n: dizin.length, k: dizin.reduce((a, s) => a + s.n, 0) })} onBack={onBack} />
      <div className="dar">
        {x ? <section className="on"><p className="on-c">{t(lang, "sh.next")}</p><h2>{pick(lang, ...x.ad)}</h2><p className="on-m"><span className={"lvdot is-s " + lvCls(x.lv)}>{x.lv}</span> {hal(x) || t(lang, "sh.turns", { n: x.n })}</p><p className="sh-d">{pick(lang, ...x.s)}</p><button className="af-q-next" onClick={() => go("sahne", { id: x.id })}>{t(lang, "sh.enter")} <ArrowRight size={17} /></button></section> : null}
        <p className="lead">{t(lang, "sh.lead")}</p>
        <div className="rows sh-l">{dizin.map((s) => (
          <button key={s.id} className="row" onClick={() => go("sahne", { id: s.id })}><span className={"lvdot is-s " + lvCls(s.lv)}>{s.lv}</span><span className="row-t"><b>{pick(lang, ...s.ad)}</b>{hal(s) ? <small>{hal(s)}</small> : null}</span>{S[s.id] ? <Check size={18} className="sh-ok" /> : null}</button>))}</div>
      </div>
    </>
  );
}

function SahneEkrani({ d, dizin, store, go, onBack }) {
  const lang = useLang(), yuk = useLoad(() => loadBirim("konusma", "karsilikli", d.id), [d.id]), x = siradakiSahne(dizin, store.state, store.state.level || "A1", { haric: d.id });
  return (
    <><ModuleBar title={pick(lang, ...d.ad)} sub={ad(lang)} onBack={onBack} />
      {yuk.v ? <div className="af-substage sh"><SahneOyna s={yuk.v} store={store} son={<button className="af-ghost" onClick={() => (x ? go("sahne", { id: x.id }) : onBack())}>{x ? <>{t(lang, "sh.nextScene")} {pick(lang, ...x.ad)}</> : t(lang, "sh.all")} <ArrowRight size={16} /></button>} /><SupportEndCard store={store} /></div> : <Loading err={yuk.err} retry={yuk.retry} />}</>
  );
}

/* oyun: { ters: roller değişti, sec: yalnız bu sözler (takıldıkları) } · günün oturumu da bunu kullanır (onBitti) */
export function SahneOyna({ s, store, son, onBitti }) {
  const lang = useLang(), [oyun, setOyun] = useState(null), [sonuc, setSonuc] = useState(null), sen = t(lang, "sh.me");
  const bitti = (notlar) => {
    const n = Object.keys(notlar).length, ilk = !(store.state.sahne || {})[s.id];
    store.setAlan("sahne", (S) => sahneYaz(S, s.id, notlar, { ters: !!oyun.ters, tekrar: !!oyun.sec }));
    store.addXp(n * (ilk ? 4 : 2), n); store.bumpDaily("m:sahne"); store.touchStreak(); if (!oyun.ters && !oyun.sec) store.markDone("sahne:" + s.id);
    setSonuc({ notlar, oyun }); setOyun(null); window.scrollTo(0, 0); if (onBitti) onBitti(notlar);
  };
  const basla = (o) => { primeVoice(); setOyun({ ...o, no: Date.now() }); window.scrollTo(0, 0); };
  if (oyun) return <Oyun key={oyun.no} s={s} oyun={oyun} store={store} onBitti={bitti} />;
  if (!sonuc) return <Giris s={s} store={store} onBasla={() => basla({})} />;
  const l = Object.keys(sonuc.notlar).map(Number), zor = l.filter((k) => sonuc.notlar[k] < 2), hepsi = s.t.map((x) => (x[0] === "a" ? [s.ki, x[1]] : [sen, x[2][0]])), r = l.length - zor.length;
  return (
    <div className="sh-son">
      <p className="sx-verdict">{t(lang, r === l.length ? (sonuc.oyun.sec ? "sh.resRetry" : "sh.resAll") : r ? "sh.res" : "sh.res0", { n: l.length, r })}</p>
      <p className="sx-fine">{t(lang, "sh.own")}</p>
      <div className="ok-a">
        {zor.length ? <button className="af-q-next" onClick={() => basla({ ters: sonuc.oyun.ters, sec: zor })}><RotateCcw size={16} /> {t(lang, "sh.retry", { n: zor.length })}</button> : null}
        <button className={zor.length ? "af-ghost" : "af-q-next"} onClick={() => basla({ ters: !sonuc.oyun.ters })}><Repeat2 size={17} /> {t(lang, sonuc.oyun.ters ? "sh.swapBack" : "sh.swap", { k: s.ki })}</button>
        {son}
      </div>
      <section><h3>{t(lang, "sh.whole")}</h3><Oynatici ses={hepsi} kim={{ [s.ki]: s.v, [sen]: oteki(s.v) }} ad={pick(lang, ...s.ad)} goster secili /></section>
      <Ipucu i={s.i} />
      <Sozlukce w={s.k} p={s.t.flatMap((x) => (x[0] === "a" ? [x[1]] : x[2]))} lv={s.lv} store={store} kaynak={"sh:" + s.id} baslik={t(lang, "sh.phrases")} />
    </div>
  );
}
const oteki = (v) => (v[0] === "f" ? "m1" : "f1");

function Giris({ s, store, onBasla }) {
  const lang = useLang(), yazi = yaziAcik(store, s.lv);
  return (
    <div className="sh-g">
      <p className="sh-du">{pick(lang, ...s.s)}</p>
      <p className="on-m"><span className={"lvdot is-s " + lvCls(s.lv)}>{s.lv}</span> {t(lang, "sh.who", { k: s.ki, n: s.t.filter((x) => x[0] === "b").length })}</p>
      <button type="button" role="switch" aria-checked={yazi} className={"sx-switch" + (yazi ? " is-on" : "")} onClick={() => store.setSetting("sahneYazi", !yazi)}><span className="sx-switch-t"><b>{t(lang, "sh.text")}</b><small>{t(lang, "sh.textP")}</small></span><i /></button>
      <button className="af-q-next sx-go" ref={odakla} onClick={onBasla}>{t(lang, "sh.enter")} <ArrowRight size={17} /></button>
      {speechSupported() ? null : <p className="sx-warn">{t(lang, "cm.noVoice")}</p>}
    </div>
  );
}
/* başlangıç düzeylerinde yazı açık gelir; öğrenci değiştirirse seçimi kalır */
const yaziAcik = (store, lv) => { const v = store.state.settings.sahneYazi; return v == null ? lv === "A1" || lv === "A2" : v; };

function Oyun({ s, oyun, store, onBitti }) {
  const lang = useLang(), o = useMemo(() => (oyun.ters ? rolDegis(s) : s), [s, oyun]), L = o.t, sen = t(lang, "sh.me"), { sound, rate } = store.state.settings, sessiz = !sound || !speechSupported();
  /* oynanacak satırlar: hepsi ya da takıldığı sözler ve her birinden önceki söz */
  const sira = useMemo(() => (oyun.sec ? oyun.sec.flatMap((k) => (k && L[k - 1][0] === "a" ? [k - 1, k] : [k])) : L.map((_, i) => i)), [L, oyun]);
  const [p, setP] = useState(0), [faz, setFaz] = useState("dinle"), [notlar, setNotlar] = useState({}), [acik, setAcik] = useState({}), k = sira[p], x = L[k], son = useRef(null), gec = useRef(null), yazi = sessiz || yaziAcik(store, s.lv);
  const kim = oyun.ters ? t(lang, "sh.partner") : s.ki, V = oyun.ters ? oteki(s.v) : s.v;
  useEffect(() => {                                                       // karşıdaki konuşur, bitince sıradaki söze geçilir
    if (!x || x[0] !== "a") return; let on = true; setFaz("dinle");
    const ileri = () => { if (!on) return; on = false; gec.current = null; if (p + 1 < sira.length) setP(p + 1); else setFaz("bitti"); };
    gec.current = () => { stopSpeak(); ileri(); };
    const id = sessiz ? setTimeout(ileri, 900) : setTimeout(() => speak(x[1], { lang: AKSAN[V], rate: rate || 0.92, voice: V, onend: () => setTimeout(ileri, 280) }), p ? 200 : 500);
    return () => { on = false; clearTimeout(id); stopSpeak(); };
  }, [p]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (x && x[0] === "b") setFaz("sen"); }, [p]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (faz === "bitti") onBitti(notlar); }, [faz]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const e = son.current; if (!e) return; const b = e.getBoundingClientRect(), alt = window.innerHeight - 14; if (b.bottom > alt || b.top < 120) window.scrollBy({ top: Math.min(b.bottom - alt, b.top - 130), behavior: "smooth" }); }, [p, faz]);
  const puan = (n) => { const y = { ...notlar, [k]: n }; stopSpeak(); setNotlar(y); if (p + 1 < sira.length) setP(p + 1); else onBitti(y); };
  const satir = (i, j) => { const y = L[i], ben = y[0] === "b", gizli = !ben && !yazi && !acik[i] && j >= p - 1; return (
    <li key={i} className={ben ? "is-ben" : ""}><b>{ben ? (oyun.ters ? t(lang, "sh.meAs", { k: s.ki }) : sen) : kim}</b>
      {gizli ? <button className="lnk" onClick={() => setAcik({ ...acik, [i]: 1 })}><Eye size={15} /> {t(lang, "sh.showLine")}</button> : <span className="en" lang="en">{ben ? y[2][0] : y[1]}</span>}
      {ben ? null : <Say text={y[1]} accent={AKSAN[V]} />}</li>); };
  const dalga = L.map((y) => [y[0] === "a" ? "a" : "b", y[0] === "a" ? y[1] : y[2][0]]);
  return (
    <div className="sh-o">
      <div className="sh-w"><Dalga ses={dalga} at={k == null ? L.length : k} ust="a" /></div>
      <ol className="sh-c">{sira.slice(0, x && x[0] === "a" ? p + 1 : p).map(satir)}</ol>
      <div ref={son}>
        {x && x[0] === "a" ? <p className="sh-k" role="status">{t(lang, "sh.talking", { k: kim })} <button className="lnk" onClick={() => gec.current && gec.current()}><SkipForward size={14} /> {t(lang, "sx.skipVoice")}</button></p>
          : x ? <Sira key={k} x={x} s={s} ters={oyun.ters} store={store} acik={faz === "bak"} onAc={() => setFaz("bak")} onPuan={puan} /> : null}
      </div>
    </div>
  );
}

const buyukI = (g) => g.replace(/\bi\b/g, "I");                          // anahtar parçalar küçük harfle yazılı: i'd like → I'd like
/* öğrencinin sırası: ne söyleyeceği yazar → kendi söyler → örneklerle karşılaştırır → nasıl geçtiğini işaretler */
function Sira({ x, s, ters, store, acik, onAc, onPuan }) {
  const lang = useLang(), [ipucu, setIpucu] = useState(false), [duy, setDuy] = useState(null), [din, setDin] = useState(false), oturum = useRef(null), [iste, kutu] = useIzin(store, "sahne"), ip = pick(lang, x[1][0], x[1][1]);
  useEffect(() => () => { if (oturum.current) oturum.current.dur(); }, []);
  const dinle = async () => {
    stopSpeak(); setDuy(null); setDin(true);
    const o = (oturum.current = dinleBir({ lang: "en-US", sure: 9000 })), r = await o.soz; if (oturum.current !== o) return;
    oturum.current = null; setDin(false);
    if (!r.alts.length) { setDuy({ err: !r.err || ["sessiz", "no-speech", "aborted"].includes(r.err) ? "sh.silent" : "sh.micErr" }); return; }
    setDuy({ x: r.alts[0], l: duyulan(x[3].length ? x[3] : [], r.alts) }); onAc();
  };
  return (
    <section className="sh-s">
      <p className="on-c">{t(lang, "sh.turn")}</p>
      <p className="sh-i">{ters ? <>{ip ? "“" + ip + "”" : t(lang, "sh.recall", { k: s.ki })}</> : ip}</p>
      {!acik ? <>
        {ipucu ? <p className="sh-p">{t(lang, x[3].length ? "sh.use" : "sh.starts")} {(x[3].length ? x[3].map((g) => buyukI(g[0])) : [x[2][0].split(" ").slice(0, 3).join(" ") + "…"]).map((g) => <b key={g} className="sx-word" lang="en">{g}</b>)}</p> : <button className="lnk sh-h" onClick={() => setIpucu(true)}><Lightbulb size={16} /> {t(lang, "sh.hint")}</button>}
        {duy && duy.err ? <p className="sx-warn">{t(lang, duy.err)}</p> : null}{kutu}
        <div className="sh-b"><button className="af-q-next" ref={odakla} onClick={onAc}><Check size={17} /> {t(lang, "sh.said")}</button>
          {tanimaVar() ? <button className="af-ghost" disabled={din} onClick={() => iste(dinle)}><Mic size={17} /> {t(lang, din ? "sl.listening" : "sh.mic")}</button> : null}</div>
      </> : <>
        {duy && duy.x ? <div className="sh-du2"><p><span>{t(lang, "sh.heard")}</span> <span className="en" lang="en">{duy.x}</span></p>{duy.l.length ? <><p className="sh-p">{duy.l.map(([g, ok]) => <b key={g} className={"sx-word" + (ok ? " is-hit" : " is-miss")} lang="en">{ok ? <Check size={14} /> : null}{buyukI(g)}</b>)}</p>{duy.l.some((y) => !y[1]) ? <p className="fine">{t(lang, "sh.heardP")}</p> : null}</> : null}</div> : null}
        <p className="sh-m">{t(lang, x[2].length > 1 ? "sh.models" : "sh.model")}</p>
        <ul className="sh-mo">{x[2].map((y) => <li key={y}><Say text={y} accent={ters ? AKSAN[s.v] : "en-US"} /><span className="en" lang="en">{y}</span></li>)}</ul>
        <p className="sh-m">{t(lang, "sh.q")}</p>
        <div className="sh-n">{[2, 1, 0].map((n) => <button key={n} className="af-ghost" ref={n === 2 ? odakla : undefined} onClick={() => onPuan(n)}>{t(lang, "sh.r" + n)}</button>)}</div>
      </>}
    </section>
  );
}
