/* ============================================================
   APEXFLOW :: YAZMA — plan, ilk taslak, geri bildirim, ikinci taslak, karşılaştırma
   Görevler ve örnek cevaplar içerik deposundaki kaynak/yazma.json dosyasında.
   Uygulama puan ya da band tahmini vermez: sayım ve kalıp denetimi cihazda
   çalışır ve yalnız "kontrol et" der. Son sözü ölçütler ve örnek söyler.
============================================================ */
import React, { useState, useMemo, useRef, useEffect } from "react";
import { ArrowRight, BookOpen, Check, Clock, Lightbulb, PenLine, RotateCcw, Sparkles, Target, X as Carpi } from "lucide-react";
import { WRITING, LV_ORDER } from "./catalog.js";
import { useLang, t, pick } from "./i18n.js";
import { load } from "./kaynak.js";
import { scoreWithAI } from "./lib.js";
import { olc, kontrol, sayiDenet, genelBakis, fark, farkSay, kelimeler } from "./yazi.js";
import { ModuleBar, Row, RowList, SupportEndCard } from "./modules.jsx";
import { useLoad, Loading } from "./kelime.jsx";
import { Bicim, Ikili } from "./calis.jsx";
import { Sozlukce } from "./metin.jsx";
import { Oynatici } from "./ses.jsx";
import { Gorsel } from "./grafik.jsx";
import { useIzin } from "./izin.jsx";
import { Soruluk, Uyarilar } from "./denetle.jsx";

export const SEKME = { ielts: ["i1", "i2"], toefl: ["te", "td", "ar"], genel: ["ge"] };
const sekmeOf = (gr) => Object.keys(SEKME).find((k) => SEKME[k].includes(gr)), RESMI = ["i1", "i2", "ar"], EKSIK = ["wr_x2_ielts_t1_graph", "wr_x5_ielts_process", "wr_x2_toefl_integrated"];
const bitti = (state, g) => !!(state.done["writing:" + g.id] || (g.eski && state.done["writing:" + g.eski]));
/* kaynak hiç inmemişse uygulamanın içindeki görevler: örnek cevapları yoktur, taslak ve denetim yine çalışır */
const yedekler = () => WRITING.filter((w) => !EKSIK.includes(w.id)).map((w) => ({ id: w.id, gr: w.id.startsWith("w_t26") ? (/Email/.test(w.type_en) ? "te" : "td") : w.exam[0] === "IELTS" ? "i2" : w.exam[0] === "TOEFL" ? "ar" : "ge", lv: w.lv, ad: w.type_en || w.type, tr: w.type, en: w.minWords, dk: Math.max(7, Math.round(w.minWords / 7)), q: w.prompt.split(/\n+/), h: [w.tips, w.tips_en || w.tips], p: [[w.structure, w.structure_en || w.structure]], S: [], n: [], y: [], x: [], z: [] }));

export function YazmaOdasi({ store, ctx, go, award, onBack, level }) {
  const lang = useLang(), yuk = useLoad(() => load("yazma.json"), []), v = yuk.v || (yuk.err ? { g: {}, t: yedekler() } : null);
  if (!v) return <><ModuleBar title={t(lang, "yz.title")} onBack={onBack} /><Loading>{t(lang, "yz.loading")}</Loading></>;
  const g = ctx.id && v.t.find((x) => x.id === ctx.id || x.eski === ctx.id);
  if (g) return <Gorev key={g.id} g={g} G={v.g[g.gr]} hepsi={v.t} store={store} go={go} award={award} onBack={onBack} />;
  return <Raf v={v} yedek={!yuk.v ? yuk : null} store={store} ctx={ctx} go={go} onBack={onBack} level={level} />;
}

/* sıradaki görev: yarım kalan, sonra düzeyindeki ilk yapılmamış */
export function siradakiYazma(liste, state, level) {
  const u = LV_ORDER.indexOf(level), T = state.taslak || {}, yarim = liste.find((g) => T[g.id] && T[g.id].a > 0 && T[g.id].a < 4); if (yarim) return { g: yarim, neden: "yarim" };
  const l = liste.filter((g) => !bitti(state, g)).map((g, i) => { const d = LV_ORDER.indexOf(g.lv) - u; return { g, p: (d >= 0 ? d : 0.5 - d) * 100 + i }; }).sort((a, b) => a.p - b.p)[0]; return l ? { g: l.g, neden: "yeni" } : null;
}
function Raf({ v, yedek, store, ctx, go, onBack, level }) {
  const lang = useLang(), { state } = store, plan = state.plan && state.plan.sinav, [sekme, setSekme] = useState(SEKME[ctx.grup] ? ctx.grup : plan === "IELTS" ? "ielts" : plan === "TOEFL" ? "toefl" : "genel"), l = v.t.filter((g) => SEKME[sekme].includes(g.gr)), on = siradakiYazma(l.filter((g) => g.gr !== "ar"), state, level);
  const durum = (g) => { const T = (state.taslak || {})[g.id]; return T && T.a > 0 && T.a < 4 ? t(lang, T.a === 1 ? "yz.half1" : "yz.half2", { n: kelimeler(T.m).length }) : null; };
  return (
    <>
      <ModuleBar title={t(lang, "yz.title")} sub={t(lang, "yz.sub", { n: v.t.length })} onBack={onBack} />
      <div className="dar">
        <div className="af-seg ok-lv" role="tablist">{Object.keys(SEKME).map((k) => <button key={k} role="tab" aria-selected={k === sekme} className={"af-seg-btn" + (k === sekme ? " is-on" : "")} onClick={() => setSekme(k)}>{t(lang, "yz.s_" + k)}</button>)}</div>
        {sekme === "genel" && (plan === "YDS" || plan === "YOKDIL") ? <p className="fine yz-not">{t(lang, "yz.noExam", { e: plan === "YDS" ? "YDS" : "YÖKDİL" })}</p> : null}
        {yedek ? <p className="fine yz-not">{t(lang, "yz.offline")} <button className="lnk" onClick={yedek.retry}>{t(lang, "ky.retry")}</button></p> : null}
        {on ? <section className="on"><p className="on-c">{t(lang, on.neden === "yarim" ? "yz.cont" : "yz.next")}</p><h2>{pick(lang, on.g.tr, on.g.ad)}</h2><p className="on-m">{on.g.lv}, {v.g[on.g.gr] ? pick(lang, ...v.g[on.g.gr].ad) + ", " : ""}{t(lang, "wr.minWords", { n: on.g.en })}, <span className="tek"><Clock size={15} /> {t(lang, "common.minute", { n: on.g.dk })}</span></p><p className="on-n"><Target size={16} /> {pick(lang, on.g.h[0], on.g.h[1])}</p><button className="af-q-next" onClick={() => go("writing", { id: on.g.id })}>{t(lang, on.neden === "yarim" ? "yz.goOn" : "yz.start")} <ArrowRight size={17} /></button></section> : null}
        {SEKME[sekme].map((gr) => { const b = l.filter((g) => g.gr === gr); return b.length ? <section key={gr} className="group">{v.g[gr] ? <h2>{pick(lang, ...v.g[gr].ad)}</h2> : null}<p className="lead yz-gr">{t(lang, "yz.g_" + gr)}</p><RowList>{b.map((g) => <Row key={g.id} lv={g.lv} name={pick(lang, g.tr, g.ad)} sub={durum(g) || t(lang, "yz.row", { n: g.en, m: g.dk })} done={bitti(state, g)} onClick={() => go("writing", { id: g.id })} />)}</RowList></section> : null; })}
        <p className="fine kt-src">{t(lang, "yz.note")}</p>
      </div>
    </>
  );
}

const ADIM = ["plan", "ilk", "geri", "iki", "son"];
const Paragraf = ({ S }) => <div className="yz-s en" lang="en">{S.map((x, i) => (x.startsWith("# ") ? <h4 key={i}>{x.slice(2)}</h4> : x.startsWith("- ") ? <p key={i} className="is-m">{x.slice(2)}</p> : <p key={i}>{x}</p>))}</div>;
function Ornek({ g, G, store, notlu }) {
  const lang = useLang(); if (!g.S.length) return null;
  return <><p className="fine">{t(lang, "yz.sampleNote", { n: g.kn, lv: g.lv })}</p><Paragraf S={g.S} />{notlu && g.n.length ? <div className="yz-n"><h4>{t(lang, "yz.why")}</h4><ul>{g.n.map((x, i) => <li key={i}><Check size={17} /> <span><Bicim>{pick(lang, x[0], x[1])}</Bicim></span></li>)}</ul></div> : null}</>;
}
function Yanlislar({ x }) {
  const lang = useLang();
  return <ul className="ds-x">{x.map(([y, d, tr, en], i) => <li key={i}><p className="is-no"><Carpi size={17} /> <span className="en" lang="en">{y}</span></p><p className="is-ok"><Check size={17} /> <span className="en" lang="en">{d}</span></p><p className="ds-w"><Bicim>{pick(lang, tr, en)}</Bicim></p></li>)}</ul>;
}

function Gorev({ g, G, hepsi, store, go, award, onBack }) {
  const lang = useLang(), { state } = store, T = (state.taslak || {})[g.id] || {}, a = T.a || 0, d = T.d || [];
  const [metin, setMetin] = useState(T.m || ""), [yan, setYan] = useState(a === 0 ? "sol" : "sag"), [sureli, setSureli] = useState(!!T.sn), [sn, setSn] = useState(T.sn || 0), son = useRef(null), ust = useRef(null);
  const yaz = (p) => store.setAlan("taslak", (x) => ({ ...(x || {}), [g.id]: { ...((x || {})[g.id] || {}), ...(typeof p === "function" ? p((x || {})[g.id] || {}) : p), t: Date.now() } }));
  son.current = { metin, sn, yazili: T.m || "" };
  useEffect(() => { if (metin === (T.m || "")) return; const z = setTimeout(() => yaz({ m: metin, sn }), 700); return () => clearTimeout(z); }, [metin]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const f = () => { if (son.current.metin !== son.current.yazili) yaz({ m: son.current.metin, sn: son.current.sn }); }; const g2 = () => document.hidden && f(); document.addEventListener("visibilitychange", g2); return () => { document.removeEventListener("visibilitychange", g2); f(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!sureli || (a !== 1 && a !== 3)) return; const z = setInterval(() => { if (!document.hidden) setSn((x) => x + 1); }, 1000); return () => clearInterval(z); }, [sureli, a]);
  const git = (n, ek) => { yaz({ a: n, m: metin, sn, ...(ek || {}) }); setYan("sag"); requestAnimationFrame(() => window.scrollTo(0, 0)); };
  const w = kelimeler(metin).length, resmi = RESMI.includes(g.gr) || /formal|report|cover|complaint/i.test(g.ad);
  const bitir1 = () => {
    if (w >= g.en) { if (!bitti(state, g)) award(40, true); else award(0, null); store.markDone("writing:" + g.id); store.bumpDaily("writing"); store.touchStreak(); }
    git(2, { d: [{ t: Date.now(), m: metin, w, sn }], z: {} });
  };
  const bitir2 = () => { if (!T.x2 && w >= g.en) award(20, true); git(4, { x2: 1, d: [d[0], { t: Date.now(), m: metin, w, sn }].filter(Boolean) }); };
  const bastan = () => { yaz((x) => ({ a: 1, m: "", sn: 0, z: {}, d: [], gec: [...(x.gec || []), ...(x.d || []).slice(-1)].slice(-3) })); setMetin(""); setSn(0); setYan("sag"); window.scrollTo(0, 0); };
  const sag = a === 0 ? <Plan g={g} G={G} store={store} sureli={sureli} setSureli={setSureli} basla={() => git(1)} />
    : a === 1 ? <Taslak g={g} metin={metin} setMetin={setMetin} w={w} sn={sn} sureli={sureli} alt={<button className="af-q-next" disabled={w < Math.min(20, g.en / 2)} onClick={bitir1}>{t(lang, w >= g.en ? "yz.finish1" : "yz.finishShort")} <ArrowRight size={17} /></button>} ust={<><details className="yd-m"><summary><Lightbulb size={17} /> {t(lang, "yz.planPhr")}</summary><PlanListe g={g} /><Kaliplar g={g} /></details></>} />
      : a === 2 ? <GeriBildirim g={g} G={G} T={T} store={store} yaz={yaz} resmi={resmi} iki={() => git(3)} atla={() => git(4)} />
        : a === 3 ? <Taslak g={g} metin={metin} setMetin={setMetin} w={w} sn={sn} sureli={sureli} ust={<Duzelt g={g} G={G} T={T} resmi={resmi} metin={metin} />} alt={<><button className="af-q-next" disabled={metin.trim() === (d[0] || {}).m?.trim()} onClick={bitir2}>{t(lang, "yz.finish2")} <ArrowRight size={17} /></button>{metin.trim() === (d[0] || {}).m?.trim() ? <span className="fine">{t(lang, "yz.noChange")}</span> : null}</>} />
          : <Sonuc g={g} G={G} T={T} store={store} resmi={resmi} bastan={bastan} go={go} hepsi={hepsi} />;
  return (
    <>
      <ModuleBar title={pick(lang, g.tr, g.ad)} sub={[G ? pick(lang, ...G.ad) : null, g.lv, t(lang, "wr.minWords", { n: g.en })].filter(Boolean).join(", ")} onBack={onBack} />
      <Ikili yan={yan} setYan={setYan} solAd={<><BookOpen size={16} /> {t(lang, "wr.task")}</>} sagAd={<><PenLine size={16} /> {t(lang, a === 0 ? "yz.a_plan" : a === 2 ? "yz.a_geri" : a === 4 ? "yz.a_son" : "yz.yours")}</>}
        sol={<GorevKarti g={g} metni={a >= 2} dugme={yan === "sol" ? <button className="af-q-next ok-go" onClick={() => setYan("sag")}>{t(lang, a === 0 ? "yz.toPlan" : "yz.toText")} <ArrowRight size={16} /></button> : null} />}
        sag={<div className="yz" ref={ust}><ol className="ds-n yz-a" aria-label={t(lang, "yz.steps")}>{ADIM.map((k, i) => <li key={k} className={i === a ? "is-on" : i < a ? "is-ok" : ""} aria-current={i === a ? "step" : undefined}><i>{i < a ? <Check size={15} /> : i + 1}</i>{t(lang, "yz.a_" + k)}</li>)}</ol>{sag}</div>} />
    </>
  );
}

/* sol taraf: görev, görsel, tartışma ya da okuma + ders */
function GorevKarti({ g, metni, dugme }) {
  const lang = useLang(), [yazi, setYazi] = useState(false);
  return (
    <article className="yz-g">
      <div className="yz-q en" lang="en">{g.q.map((x, i) => (/^[•-] /.test(x) ? <p key={i} className="is-m">{x.slice(2)}</p> : <p key={i}>{x}</p>))}</div>
      {g.g ? <Gorsel g={g.g} /> : null}
      {g.r ? <section className="yz-r"><h3>{t(lang, "yz.passage")}</h3><div className="en" lang="en">{g.r.map((x, i) => <p key={i}>{x}</p>)}</div></section> : null}
      {g.d && g.r ? <section className="yz-r"><h3>{t(lang, "yz.lecture")}</h3><Oynatici ses={g.d} ad={t(lang, "yz.lecture")} aks="en-US" goster={metni || yazi} secili={metni || yazi} />{!metni ? <button className="af-ghost" onClick={() => setYazi(!yazi)}>{t(lang, yazi ? "yz.hideText" : "yz.showText")}</button> : null}<p className="fine">{t(lang, "dl.voice")}</p></section> : null}
      {g.d && !g.r ? <div className="yz-d">{g.d.map(([ad, x], i) => <div key={i} className={i ? "" : "is-hoca"}><b>{ad}</b><p className="en" lang="en">{x}</p></div>)}</div> : null}
      <p className="fine">{t(lang, "yz.min", { n: g.en, m: g.dk })}</p>
      {g.kaynak ? <p className="fine ok-src">{t(lang, "ok.sources")} {g.kaynak.map(([k, u], i) => <React.Fragment key={i}>{i ? "; " : ""}<a href={u} target="_blank" rel="noreferrer">{k}</a></React.Fragment>)}</p> : null}
      {dugme}
    </article>
  );
}
const PlanListe = ({ g }) => { const lang = useLang(); return <ol className="ds-s">{g.p.map((x, i) => <li key={i}><i>{i + 1}</i><span>{pick(lang, x[0], x[1])}</span></li>)}</ol>; };
const Kaliplar = ({ g }) => (g.y.length ? <ul className="yz-k">{g.y.map(([en, tr]) => <li key={en}><b className="en" lang="en">{en}</b><small>{tr}</small></li>)}</ul> : null);

function Plan({ g, G, store, sureli, setSureli, basla }) {
  const lang = useLang();
  return (
    <div className="ds-a">
      <p className="ds-h"><Target size={18} /> <span>{pick(lang, g.h[0], g.h[1])}</span></p>
      <section className="ds-b"><h2>{t(lang, "yz.order")}</h2><PlanListe g={g} /></section>
      {g.y.length ? <section className="ds-b"><h2>{t(lang, "yz.phrases")}</h2><Kaliplar g={g} /></section> : null}
      <div className="yz-b"><button className="af-q-next" onClick={basla}>{t(lang, "yz.begin")} <ArrowRight size={17} /></button><label className="yz-sr"><input type="checkbox" checked={sureli} onChange={(e) => setSureli(e.target.checked)} /> {t(lang, "yz.timer", { m: g.dk })}</label></div>
      {g.S.length ? <details className="yd-m"><summary>{t(lang, "yz.peek")}</summary><p className="fine">{t(lang, "yz.peekNote")}</p><Ornek g={g} G={G} store={store} notlu /></details> : null}
    </div>
  );
}

const Sure = ({ sn, dk }) => { const lang = useLang(), k = dk * 60 - sn, f = (x) => Math.floor(x / 60) + ":" + String(x % 60).padStart(2, "0"); return <span className={"yz-t" + (k < 0 ? " is-no" : "")}><Clock size={15} /> {k >= 0 ? t(lang, "yz.left", { s: f(k) }) : t(lang, "yz.over", { s: f(-k) })}</span>; };
function Taslak({ g, metin, setMetin, w, sn, sureli, ust, alt }) {
  const lang = useLang(), r = useRef(null);
  useEffect(() => { const e = r.current; if (!e) return; e.style.height = "auto"; e.style.height = Math.min(Math.max(260, e.scrollHeight + 4), Math.round(window.innerHeight * 0.62)) + "px"; }, [metin]);
  return (
    <div className="yz-w">
      {ust}
      <textarea ref={r} className="af-write-area en" lang="en" spellCheck={false} autoCorrect="off" autoCapitalize="sentences" value={metin} onChange={(e) => setMetin(e.target.value)} placeholder={t(lang, "wr.placeholder")} aria-label={t(lang, "yz.yours")} />
      <div className="yz-m"><span className={w >= g.en ? "is-ok" : ""}>{t(lang, "wr.wordCount", { w, n: g.en })}</span>{sureli ? <Sure sn={sn} dk={g.dk} /> : null}<span className="fine">{t(lang, "yz.saved")}</span></div>
      <div className="yz-b">{alt}</div>
    </div>
  );
}

/* kendini denetleme soruları: önce göreve özel, sonra sınavın kendi ölçütleri */
const sorularOf = (g, G) => [["g", null, g.z], ...((G && G.ol) || []).map(([tr, en, z], i) => ["o" + i, [tr, en], z])].filter((x) => x[2].length);
function GeriBildirim({ g, G, T, store, yaz, resmi, iki, atla }) {
  const lang = useLang(), ilk = ((T.d || [])[0] || {}).m || "", l = useMemo(() => kontrol(ilk, { resmi }), [ilk, resmi]), o = useMemo(() => olc(ilk), [ilk]), z = T.z || {}, S = sorularOf(g, G), n = S.reduce((a, x) => a + x[2].length, 0), c = Object.keys(z).length, sayi = g.g ? sayiDenet(ilk, g.g) : [];
  return (
    <div className="ds-a">
      {o.k < g.en ? <p className="yz-not is-uyari">{t(lang, "yz.short", { w: o.k, n: g.en })}</p> : null}
      {g.g ? <section className="ds-b"><h2>{t(lang, "yz.vsChart")}</h2>
        <div className="yz-o"><b>{t(lang, "yz.overview")}</b><p className="en" lang="en">{g.o[0]}</p>{lang === "tr" ? <small>{g.o[1]}</small> : null}</div>
        {g.c.map((x, i) => <div key={i} className="yz-o"><b>{t(lang, "yz.compare", { n: i + 1 })}</b><p className="en" lang="en">{x[0]}</p>{lang === "tr" ? <small>{x[1]}</small> : null}</div>)}
        <p className="yz-c">{sayi.length ? t(lang, "yz.numBad", { s: sayi.join(", ") }) : /\d/.test(ilk) ? t(lang, "yz.numOk") : t(lang, "yz.numNone")}</p>{!genelBakis(ilk) ? <p className="yz-c">{t(lang, "yz.noOverview")}</p> : null}</section> : null}
      <section className="ds-b"><h2>{t(lang, "yz.self")}</h2><p className="lead">{t(lang, "yz.selfNote")}</p>
        {S.map(([k, ad, q]) => <div key={k} className="yz-z">{ad ? <h3>{pick(lang, ...ad)}{lang === "tr" && ad[1] ? <small>{ad[1]}</small> : null}</h3> : <h3>{t(lang, "yz.thisTask")}</h3>}
          {q.map((x, i) => <Soruluk key={i} x={x} v={z[k + i]} sec={(v) => yaz((T0) => ({ z: { ...(T0.z || {}), [k + i]: v } }))} />)}</div>)}</section>
      <section className="ds-b"><h2>{t(lang, "yz.check")}</h2><p className="lead">{t(lang, "yz.checkNote")}</p><Uyarilar l={l} bos="yz.checkNone" /></section>
      {g.x.length ? <section className="ds-b"><h2>{t(lang, "yz.typical")}</h2><Yanlislar x={g.x} /></section> : null}
      <section className="ds-b"><h2>{t(lang, "yz.counts")}</h2><Sayim o={o} /></section>
      <YapayZeka g={g} metin={ilk} store={store} />
      <div className="yz-b"><button className="af-q-next" onClick={iki}>{t(lang, "yz.toSecond")} <ArrowRight size={17} /></button><button className="af-ghost" onClick={atla}>{t(lang, "yz.skipSecond")}</button><span className="fine">{t(lang, "yz.answered", { a: c, b: n })}</span></div>
    </div>
  );
}
function Sayim({ o, once: e }) {
  const lang = useLang(), s = [["yz.n_words", "k"], ["yz.n_sent", "c"], ["yz.n_avg", "ort"], ["yz.n_para", "p"]];
  return (
    <><div className="ds-t yz-ts"><table><thead><tr><th scope="col"><span className="sr">{t(lang, "gr.item")}</span></th>{e ? <th scope="col">{t(lang, "yz.first")}</th> : null}<th scope="col">{t(lang, e ? "yz.second" : "yz.first")}</th></tr></thead><tbody>
      {s.map(([y, k]) => <tr key={k}><th scope="row">{t(lang, y)}</th>{e ? <td>{e[k]}</td> : null}<td>{o[k]}</td></tr>)}<tr><th scope="row">{t(lang, "yz.n_link")}</th>{e ? <td>{e.bag.length}</td> : null}<td>{o.bag.length}</td></tr>{e && e.u != null ? <tr><th scope="row">{t(lang, "yz.n_check")}</th><td>{e.u}</td><td>{o.u}</td></tr> : null}</tbody></table></div>
      {o.tekrar.length ? <p className="fine">{t(lang, "yz.repeat", { w: o.tekrar.map(([w, n]) => `${w} (${n})`).join(", ") })}</p> : null}<p className="fine">{t(lang, "yz.countNote")}</p></>
  );
}
/* ikinci taslakta göz önünde duran liste: "hayır" ve "kısmen" dedikleri, sonra bulunan kalıplar */
function Duzelt({ g, G, T, resmi, metin }) {
  const lang = useLang(), z = T.z || {}, l = useMemo(() => kontrol(metin, { resmi }), [metin, resmi]), S = sorularOf(g, G).flatMap(([k, , q]) => q.map((x, i) => [k + i, x])).filter(([k]) => z[k] === "3" || z[k] === "2").sort((a, b) => z[b[0]] - z[a[0]]);
  return (
    <details className="yd-m" open><summary><Target size={17} /> {t(lang, "yz.toFix", { n: S.length + l.length })}</summary>
      {S.length ? <ul className="yz-f">{S.map(([k, x]) => <li key={k}>{pick(lang, ...x)}</li>)}</ul> : null}
      {l.length ? <Uyarilar l={l} bos="yz.checkNone" /> : null}{!S.length && !l.length ? <p className="lead">{t(lang, "yz.toFixNone")}</p> : null}</details>
  );
}

function Fark({ a, b }) {
  const lang = useLang(), f = useMemo(() => fark(a, b), [a, b]), s = farkSay(f);
  return <><p className="lead">{t(lang, "yz.diffSum", { a: s.ek, b: s.cik })}</p><div className="yz-fr en" lang="en">{f.map(([k, x], i) => { const y = x.split(/(\n+)/).map((p, j) => (/^\n/.test(p) ? <i key={j} className="yz-ar" /> : p)); return k === "=" ? <span key={i}>{y} </span> : k === "+" ? <ins key={i}>{y}</ins> : <del key={i}>{y}</del>; }).flatMap((x, i) => [x, " "])}</div></>;
}
function Sonuc({ g, G, T, store, resmi, bastan, go, hepsi }) {
  const lang = useLang(), [a, b] = T.d || [], e = a ? { ...olc(a.m), u: kontrol(a.m, { resmi }).length } : null, o = b ? { ...olc(b.m), u: kontrol(b.m, { resmi }).length } : e, sonraki = hepsi.find((x) => x.gr === g.gr && x.id !== g.id && !bitti(store.state, x));
  return (
    <div className="ds-a">
      {a && b ? <section className="ds-b"><h2>{t(lang, "yz.changed")}</h2><Fark a={a.m} b={b.m} /></section> : null}
      {o ? <section className="ds-b"><h2>{t(lang, "yz.counts")}</h2><Sayim o={o} once={b ? e : null} /></section> : null}
      {g.S.length ? <section className="ds-b"><h2>{t(lang, "yz.sample")}</h2><Ornek g={g} G={G} store={store} notlu /></section> : null}
      {g.y.length ? <Sozlukce w={g.y} p={g.S} lv={g.lv} store={store} kaynak={"yz:" + g.id} baslik={t(lang, "yz.phrases")} /> : null}
      <div className="yz-b">{sonraki ? <button className="af-q-next" onClick={() => go("writing", { id: sonraki.id })}>{t(lang, "yz.another", { s: pick(lang, sonraki.tr, sonraki.ad) })} <ArrowRight size={17} /></button> : null}<button className="af-ghost" onClick={bastan}><RotateCcw size={16} /> {t(lang, "yz.again")}</button><button className="af-ghost" onClick={() => go("writing", { grup: sekmeOf(g.gr) })}>{t(lang, "yz.all")}</button></div>
      {(T.gec || []).length ? <details className="yd-m"><summary>{t(lang, "yz.old", { n: T.gec.length })}</summary>{T.gec.map((x) => <div key={x.t} className="yz-e"><p className="fine">{new Date(x.t).toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { day: "numeric", month: "long" })}, {t(lang, "wr.words", { n: x.w })}</p><p className="en" lang="en">{x.m}</p></div>)}</details> : null}
      <SupportEndCard store={store} />
    </div>
  );
}

/* isteğe bağlı: kullanıcının kendi anahtarı ve açık izniyle */
function YapayZeka({ g, metin, store }) {
  const lang = useLang(), { apiKey } = store.state.settings, [iste, kutu] = useIzin(store), [s, setS] = useState({ k: "" });
  if (!apiKey) return null;
  const calis = async () => { setS({ k: "is" }); try { setS({ k: "ok", x: await scoreWithAI({ text: metin, item: { type: g.ad, exam: g.gr[0] === "i" ? ["IELTS"] : g.gr === "ge" ? ["GENEL"] : ["TOEFL"], prompt: g.q.join("\n") + (g.g ? "\nDATA: " + JSON.stringify(g.g) : "") + (g.d ? "\n" + g.d.map((x) => x.join(": ")).join("\n") : "") }, apiKey, lang }) }); } catch (e) { setS({ k: "no", x: e.message || t(lang, "ti.evalFail") }); } };
  return <section className="ds-b yz-ai">{s.k === "ok" ? <div className="yz-aio">{s.x}</div> : <button className="af-ghost" disabled={s.k === "is"} onClick={() => iste(calis)}><Sparkles size={16} /> {t(lang, s.k === "is" ? "common.evaluating" : "wr.aiEvaluate")}</button>}{kutu}{s.k === "no" ? <p className="sx-warn">{s.x} {t(lang, "wr.aiErrHint")}</p> : null}<p className="fine">{t(lang, "yz.aiNote")}</p></section>;
}
