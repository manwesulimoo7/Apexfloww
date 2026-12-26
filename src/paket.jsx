/* ============================================================
   APEXFLOW :: SORU TÜRLERİ — sınavın her resmî başlığı ayrı çalışılır
   Setler içerik deposundaki kaynak/paket klasöründen gelir. Önce hiç
   görülmemiş sorular açılır; bitince uygulama bunu söyler, gizlemez.
============================================================ */
import React, { useState, useMemo, useRef, useEffect } from "react";
import { ArrowRight, BookOpen, ExternalLink, FileText, NotebookPen } from "lucide-react";
import { MODULE_INFO } from "./catalog.js";
import { useLang, t, pick } from "./i18n.js";
import { load, loadDizin } from "./kaynak.js";
import { goruldu, metinDurum, soruBag } from "./ogren.js";
import { BICIM, turAdi, DENETIM } from "./bicim.js";
import { ModuleBar, SupportEndCard } from "./modules.jsx";
import { useLoad, Loading } from "./kelime.jsx";
import { Metin, Sozlukce, kanitaKay } from "./metin.jsx";
import { Calisma, Inceleme, Ikili, SinavKagidi } from "./calis.jsx";

const ON = "pk", SIRA = ["IELTS", "TOEFL", "YDS", "YOKDIL"];
export const dosya = (sinav, tur) => sinav.toLowerCase() + "-" + tur;
export const paketListe = (f, s) => s.s.map((q, j) => ({ k: ON + ":" + s.id + ":" + j, q, b: q.b || f, s: "tur", m: { r: "paket", id: s.id, lv: s.lv, ad: s.ad || "" }, kay: ["paket", f, s.id, j], bag: soruBag(s.p, q) }));
export const setDurum = (state, s) => metinDurum(state, ON, s.id, s.s.length);

export function TurOdasi({ store, ctx, go, award, onBack }) {
  const lang = useLang(), diz = useLoad(() => loadDizin("paket"), []), { state } = store;
  const plan = state.plan && BICIM[state.plan.sinav] ? state.plan.sinav : null, sinav = BICIM[ctx.exam] ? ctx.exam : ctx.f ? (SIRA.find((s) => ctx.f.startsWith(s.toLowerCase() + "-")) || "YDS") : plan || "YDS";
  if (!diz.v) return <><ModuleBar title={t(lang, "tu.title")} onBack={onBack} /><Loading err={diz.err} retry={diz.retry} /></>;
  if (ctx.f) return <SetEkrani key={ctx.f + (ctx.alan || "") + (ctx.n || 0)} f={ctx.f} alan={ctx.alan} sinav={sinav} store={store} go={go} award={award} onBack={onBack} tur0={ctx.n || 0} />;
  return <TurListe dizin={diz.v} sinav={sinav} store={store} go={go} onBack={onBack} alan0={ctx.field && ctx.field !== "genel" ? ctx.field : null} />;
}

function TurListe({ dizin, sinav: s0, store, go, onBack, alan0 }) {
  const lang = useLang(), { state } = store, [sinav, setSinav] = useState(s0), B = BICIM[sinav], alanlar = B.alan;
  const alan = alanlar ? alan0 || (state.plan && state.plan.alan) || "sosyal" : null, setAlan = (a) => store.setPlan({ ...(state.plan || { sinav: "YOKDIL", tarih: "", dk: 20 }), alan: a });
  const satir = (b) => {
    if (b.git) return <button key={b.tur} className="row tu-r" onClick={() => go(...b.git)}><span className="pr-i"><FileText size={18} /></span><span className="row-t"><b>{pick(lang, ...b.ad)}</b><small>{pick(lang, ...b.is)}</small></span><ArrowRight size={18} className="row-go" /></button>;
    const d = dizin.find((x) => x.f === dosya(sinav, b.tur)), n = d ? (alan && d.alan[alan] != null ? d.alan[alan] : alan ? 0 : d.q) : 0, coz = d ? Object.keys(state.soru || {}).filter((k) => k.startsWith(ON + ":" + d.f) && (!alan || k.includes("_" + alan))).length : 0;
    return (
      <div key={b.tur} className="tu-k">
        <button className="row tu-r" disabled={!n} onClick={() => go("tur", { exam: sinav, f: d.f, alan: alan || undefined })}>
          <span className="tu-no">{b.no ? (b.no[0] === b.no[1] ? b.no[0] : b.no.join("–")) : <FileText size={18} />}</span>
          <span className="row-t"><b>{pick(lang, ...b.ad)}</b><small>{pick(lang, ...b.is)}</small><small className="tu-n">{n ? t(lang, "tu.pool", { n, c: Math.min(n, coz) }) : t(lang, "tu.noPool")}</small>{n && coz ? <span className="bar"><i style={{ width: Math.min(100, (100 * coz) / n) + "%" }} /></span> : null}</span>
          {n ? <ArrowRight size={18} className="row-go" /> : null}
        </button>
        {b.eski ? <p className="tu-e">{t(lang, "tu.more")} {b.eski.map((k, i) => <React.Fragment key={k}>{i ? ", " : ""}<button className="lnk" onClick={() => go(k, { level: state.level, exam: sinav, field: alan || undefined })}>{pick(lang, MODULE_INFO[k].name, MODULE_INFO[k].name_en)}</button></React.Fragment>)}</p> : null}
      </div>
    );
  };
  return (
    <>
      <ModuleBar title={t(lang, "tu.title")} sub={t(lang, "tu.sub")} onBack={onBack} />
      <div className="dar">
        <div className="af-seg tu-s" role="tablist">{SIRA.map((s) => <button key={s} role="tab" aria-selected={s === sinav} className={"af-seg-btn" + (s === sinav ? " is-on" : "")} onClick={() => setSinav(s)}>{s === "YOKDIL" ? "YÖKDİL" : s}</button>)}</div>
        <p className="lead tu-l">{pick(lang, ...B.not)}</p>
        {alanlar ? <div className="sx-chips tu-a" role="group" aria-label={t(lang, "cat.field")}>{alanlar.map(([k, tr, en]) => <button key={k} className={"sx-chip" + (alan === k ? " is-on" : "")} aria-pressed={alan === k} onClick={() => setAlan(k)}>{pick(lang, tr, en)}</button>)}</div> : null}
        <div className="tu">{B.b.map(satir)}</div>
        <p className="fine kt-src">{t(lang, "tu.src", { v: pick(lang, B.surum, B.surum_en), d: new Date(DENETIM + "T12:00:00").toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { day: "numeric", month: "long", year: "numeric" }) })} {B.kaynak.map(([ad, u], i) => <React.Fragment key={u}>{i ? ", " : ""}<a href={u} target="_blank" rel="noreferrer">{ad} <ExternalLink size={13} /></a></React.Fragment>)}</p>
      </div>
    </>
  );
}

/* sıradaki set: önce hiç görülmemiş, sonra yarım kalmış, en son en eskisi */
export function setSec(sets, state, haric) {
  return [...sets].map((s, i) => { const d = setDurum(state, s); return { s, i, d, p: (d.g === 0 ? 0 : d.g < s.s.length ? 1 : 2) * 1e6 + (d.g >= s.s.length ? d.son : 0) * 10 + i * 0.001 + (s.id === haric ? 1e7 : 0) }; }).sort((a, b) => a.p - b.p)[0];
}
function SetEkrani({ f, alan, sinav, store, go, award, onBack, tur0 }) {
  const lang = useLang(), { state } = store, yuk = useLoad(() => load("paket/" + f + ".json").then((x) => x.t), [f]), sets = useMemo(() => (yuk.v || []).filter((s) => !alan || !s.alan || s.alan === alan), [yuk.v, alan]);
  const [sonuc, setSonuc] = useState(null), [inc, setInc] = useState(true), [kanit, setKanit] = useState([]), [yan, setYan] = useState("sol"), [kip, setKip] = useState("calis"), [basladi, setBasladi] = useState(false), kutu = useRef(null), sec = useRef(null);
  useEffect(() => { if (kanit.length && yan === "sol") requestAnimationFrame(() => kanitaKay(kutu.current)); }, [kanit, yan]);
  if (sets.length && !sec.current) { const x = setSec(sets, state), h = paketListe(f, x.s), y = h.filter((e) => !goruldu(state, e.k)); sec.current = { ...x, hepsi: h, liste: y.length ? y : h }; }   // girişte dondurulur: çözdükçe liste kaymasın
  const ad = pick(lang, ...turAdi(sinav, f.split("-").slice(1).join("-")));
  if (!yuk.v) return <><ModuleBar title={ad} onBack={onBack} /><Loading err={yuk.err} retry={yuk.retry} /></>;
  if (!sec.current) return <><ModuleBar title={ad} onBack={onBack} /><p className="lead dar">{t(lang, "tu.noPool")}</p></>;
  const { s, d, hepsi, liste } = sec.current;
  const uzun = !!s.p, kalan = sets.filter((x) => x.id !== s.id && setDurum(state, x).g < x.s.length).length, son = () => go("tur", { exam: sinav, f, alan, n: tur0 + 1 });
  const goster = uzun ? (e, k) => { setKanit([...k]); setYan("sol"); requestAnimationFrame(() => kanitaKay(kutu.current)); } : null;
  const bitti = (r) => { setSonuc(r); setKanit([]); setYan("sag"); store.markDone("paket:" + s.id); store.touchStreak(); for (const x of r) if (!x.bos) store.recordStat("pk:" + f, x.ok); window.scrollTo(0, 0); };
  const dg = sonuc ? sonuc.filter((x) => x.ok).length : 0;
  const govde = sonuc ? (
    <div className="ok-r">
      <div className="af-result"><div className="af-result-cap">{d.g >= hepsi.length ? t(lang, "tu.seen") : t(lang, "tu.done")}</div><div className="af-result-lv">{dg}/{sonuc.length}</div><p className="af-result-blurb">{t(lang, kalan ? "tu.left" : "tu.last", { n: kalan })}</p></div>
      <div className="ok-a"><button className="af-q-next" onClick={son}>{t(lang, kalan ? "tu.next" : "tu.again")} <ArrowRight size={16} /></button><button className="af-ghost" aria-expanded={inc} onClick={() => setInc(!inc)}>{t(lang, "tu.review")}</button><button className="af-ghost" onClick={() => go("tur", { exam: sinav })}>{t(lang, "tu.types")}</button></div>
      {sonuc.length - dg ? <p className="fine"><NotebookPen size={15} /> {t(lang, "ok.saved", { n: sonuc.length - dg })} <button className="lnk" onClick={() => go("defter", {})}>{t(lang, "ok.toBook")}</button></p> : null}
      {inc ? <Inceleme sonuc={sonuc} onKanit={goster} go={go} store={store} tumu={dg === sonuc.length} /> : null}
      <SupportEndCard store={store} />
    </div>
  ) : (
    <div className="ok-q">
      {!basladi ? <div className="ok-kip"><div className="af-seg" role="radiogroup" aria-label={t(lang, "ok.mode")}>{[["calis", "ok.practice"], ["sinav", "ok.exam"]].map(([k, l]) => <button key={k} role="radio" aria-checked={kip === k} className={"af-seg-btn" + (kip === k ? " is-on" : "")} onClick={() => setKip(k)}>{t(lang, l)}</button>)}</div>{s.y ? <p className="fine">{pick(lang, s.y[0], s.y[1])}</p> : null}{s.s.some((q) => q.ses) ? <p className="fine">{t(lang, "dl.voice")}</p> : null}{d.g >= hepsi.length ? <p className="fine">{t(lang, "tu.allSeen")}</p> : null}</div> : null}
      {kip === "sinav" ? <SinavKagidi liste={liste} store={store} award={award} onBitti={bitti} /> : <Calisma liste={liste} store={store} award={award} go={go} onBitti={bitti} onKanit={goster} onSoru={(e, c) => { if (c) setBasladi(true); else setKanit([]); }} />}
    </div>
  );
  return (
    <>
      <ModuleBar title={ad} sub={[sinav === "YOKDIL" ? "YÖKDİL" : sinav, alan ? pick(lang, ...BICIM.YOKDIL.alan.find((x) => x[0] === alan).slice(1)) : null, s.lv].filter(Boolean).join(", ")} onBack={onBack} />
      {uzun ? <Ikili yan={yan} setYan={setYan} solAd={<><BookOpen size={16} /> {t(lang, "dn.passage")}</>} sagAd={t(lang, sonuc ? "cl2.result" : "dn.questions")}
        sol={<article className="ok-m"><Metin p={s.p} w={s.w} kanit={kanit} kal={s.kal} harf={s.s.some((q) => q.par) || s.harf} store={store} go={go} kaynak={"pk:" + s.id} kutu={kutu} />{!sonuc ? <button className="af-q-next ok-go" onClick={() => setYan("sag")}>{t(lang, "common.toQuestions")} <ArrowRight size={16} /></button> : <Sozlukce w={s.w} p={s.p} lv={s.lv} store={store} kaynak={"pk:" + s.id} />}{s.kaynak ? <p className="fine ok-src">{t(lang, "ok.sources")} {s.kaynak.map(([k, u], i) => <React.Fragment key={i}>{i ? "; " : ""}{u ? <a href={u} target="_blank" rel="noreferrer">{k}</a> : k}</React.Fragment>)}</p> : s.kur ? <p className="fine ok-src">{t(lang, "ok.fiction")}</p> : null}</article>} sag={govde} />
        : <div className="af-substage">{govde}</div>}
    </>
  );
}
