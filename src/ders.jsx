/* ============================================================
   APEXFLOW :: DERS — dil bilgisi kursu ve soru teknikleri
   Her ders aynı yolu izler: kısa anlatım, çözümlü örnek, ipuçlu
   deneme, kendi başına, yeni bağlam. Bitince 2, 7 ve 21 gün sonra
   kısa bir tekrarla geri gelir.
============================================================ */
import React, { useState, useMemo, useRef, useEffect } from "react";
import { ArrowRight, Check, ChevronRight, Clock, Repeat, Search, X as Carpi, Target } from "lucide-react";
import { GRAMMAR, LV_ORDER, levelMeta } from "./catalog.js";
import { useLang, t, pick } from "./i18n.js";
import { loadDizin, loadBirim } from "./kaynak.js";
import { metinDurum, dersVade, goruldu } from "./ogren.js";
import { ModuleBar, Row, RowList, SupportEndCard, shuffle } from "./modules.jsx";
import { useLoad, Loading, Say } from "./kelime.jsx";
import { Calisma, Inceleme, Bicim } from "./calis.jsx";

const ON = "ds";
export const dersListe = (d, evre) => d[evre].map((q, j) => ({ k: `${ON}:${d.id}:${evre}:${j}`, q, s: "grammar", m: { r: "ders", id: d.id, lv: d.lv, ad: d.ad }, kay: ["ders", d.lv, d.id, evre, j], b: "ders:" + d.id }));
export const dersDurum = (state, id) => (state.ders || {})[id] || null;
/* eski dört şıklı alıştırmalar da derse bağlıdır: kimlikleri ve ilerlemesi korunur */
const eskiSorular = (d) => [d.id, ...(d.eski || [])].map((id) => GRAMMAR.find((g) => g.id === id)).filter(Boolean).flatMap((g) => g.items.map((x, j) => ({ k: `gr:${g.id}:${j}`, q: { tur: "mcq", q: x.q, o: x.opts, a: x.ans, e: x.tr, n: x.en || x.tr }, s: "grammar", m: { r: "ders", id: d.id, lv: d.lv, ad: d.ad }, b: "ders:" + d.id, gram: [g.id, j] })));

export function DersOdasi({ store, ctx, go, award, onBack, level, yedek }) {
  const lang = useLang(), diz = useLoad(() => loadDizin("ders"), []);
  if (diz.err && !ctx.id) return yedek;
  if (!diz.v) return <><ModuleBar title={t(lang, "ds.title")} onBack={onBack} /><Loading err={diz.err} retry={diz.retry} /></>;
  const kay = ctx.id && (diz.v.find((d) => d.id === ctx.id) || diz.v.find((d) => (d.eski || []).includes(ctx.id)));
  if (kay) return <Ders key={kay.id + (ctx.tekrar ? "t" : "")} kay={kay} dizin={diz.v} store={store} go={go} award={award} onBack={onBack} tekrar={ctx.tekrar} />;
  return <DersListesi dizin={diz.v.filter((d) => !d.bec)} teknik={diz.v.filter((d) => d.bec)} store={store} go={go} onBack={onBack} level={level} />;
}

/* sıradaki ders: önce tekrarı gelen, sonra yarım kalan, sonra düzeyindeki ilk açılmamış ders */
export function siradakiDers(dizin, state, level) {
  const u = LV_ORDER.indexOf(level), gr = dizin.filter((d) => !d.bec), vade = gr.find((d) => dersVade(state, d.id)); if (vade) return { d: vade, neden: "tekrar" };
  const yarim = gr.find((d) => { const x = dersDurum(state, d.id); return x && x.y && !x.n; }); if (yarim) return { d: yarim, neden: "yarim" };
  const bitmis = (d) => (dersDurum(state, d.id) || {}).n, l = gr.filter((d) => LV_ORDER.indexOf(d.lv) === u && !bitmis(d))[0] || gr.filter((d) => LV_ORDER.indexOf(d.lv) > u && !bitmis(d))[0] || gr.filter((d) => LV_ORDER.indexOf(d.lv) < u && !bitmis(d)).pop();
  return l ? { d: l, neden: l.lv === level ? "duzey" : "yakin" } : null;
}

function DersListesi({ dizin, teknik, store, go, onBack, level }) {
  const lang = useLang(), { state } = store, ev = LV_ORDER.filter((l) => dizin.some((d) => d.lv === l)), [lv, setLv] = useState(ev.includes(level) ? level : ev[0]), [ara, setAra] = useState("");
  const on = siradakiDers(dizin, state, level), k = ara.trim().toLocaleLowerCase("tr"), l = dizin.filter((d) => (k ? (d.ad + " " + d.tr).toLocaleLowerCase("tr").includes(k) : d.lv === lv)), biten = (x) => !!(dersDurum(state, x.id) || {}).n;
  const satir = (d) => { const x = dersDurum(state, d.id); return <Row key={d.id} lv={d.lv} name={pick(lang, d.tr, d.ad)} done={biten(d)} sub={[lang === "tr" ? d.ad : null, dersVade(state, d.id) ? t(lang, "ds.dueNow") : x && x.n ? t(lang, "ds.last", { p: x.o }) : x && x.y ? t(lang, "ds.half") : t(lang, "common.nQuestions", { n: d.q })].filter(Boolean).join(", ")} onClick={() => go("grammar", { id: d.id })} />; };
  return (
    <>
      <ModuleBar title={t(lang, "ds.title")} sub={t(lang, "ds.sub", { n: dizin.length, q: dizin.reduce((a, d) => a + d.q, 0) })} onBack={onBack} />
      <div className="dar">
        {on ? <section className="on"><p className="on-c">{t(lang, on.neden === "tekrar" ? "ds.review" : "ds.next")}</p><h2>{pick(lang, on.d.tr, on.d.ad)}</h2><p className="on-m">{on.d.lv}, {lang === "tr" ? on.d.ad + ". " : ""}<Clock size={15} /> {t(lang, "common.minute", { n: on.neden === "tekrar" ? 4 : 12 })}</p><p className="on-n"><Target size={16} /> {t(lang, "ds.why_" + on.neden, { lv: on.d.lv })}</p><button className="af-q-next" onClick={() => go("grammar", { id: on.d.id, ...(on.neden === "tekrar" ? { tekrar: 1 } : {}) })}>{t(lang, on.neden === "tekrar" ? "ds.goReview" : on.neden === "yarim" ? "ds.goOn" : "ds.go")} <ArrowRight size={17} /></button></section> : null}
        <div className="ara"><Search size={18} /><input value={ara} onChange={(e) => setAra(e.target.value)} placeholder={t(lang, "ds.search")} aria-label={t(lang, "ds.search")} /></div>
        {!k ? <div className="af-seg ok-lv" role="tablist">{ev.map((x) => <button key={x} role="tab" aria-selected={lv === x} className={"af-seg-btn" + (lv === x ? " is-on" : "")} onClick={() => setLv(x)}>{x}</button>)}</div> : null}
        {!k ? <p className="fine ok-c">{pick(lang, levelMeta(lv).label, levelMeta(lv).label_en)}: {t(lang, "ds.count", { a: l.filter(biten).length, b: l.length })}</p> : null}
        {l.length ? <RowList>{l.map(satir)}</RowList> : <p className="lead">{t(lang, "ds.none")}</p>}
        {teknik.length && !k ? <section className="group"><h2>{t(lang, "ok.tech")}</h2><p className="lead ok-tl">{t(lang, "ok.techNote")}</p><RowList>{teknik.map(satir)}</RowList></section> : null}
        <p className="fine kt-src"><button className="lnk" onClick={() => go("topics", {})}>{t(lang, "ds.byTopic")}</button></p>
      </div>
    </>
  );
}

const EVRE = ["anlat", "ornek", "s1", "s2", "s3"];
function Ders({ kay, dizin, store, go, award, onBack, tekrar }) {
  const lang = useLang(), { state } = store, yuk = useLoad(() => loadBirim("ders", kay.lv, kay.id), [kay.id]), d = yuk.v;
  const [ev, setEv] = useState("anlat"), [son, setSon] = useState(null), topla = useRef([]), ek = useMemo(() => (d ? shuffle(eskiSorular(d)).sort((a, b) => goruldu(state, a.k) - goruldu(state, b.k)).slice(0, 10) : []), [d]); // eslint-disable-line react-hooks/exhaustive-deps
  const tek = useMemo(() => (d && tekrar ? tekrarSec(d, state) : null), [d, tekrar]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { window.scrollTo(0, 0); }, [ev, son]);
  if (!d) return <><ModuleBar title={pick(lang, kay.tr, kay.ad)} onBack={onBack} /><Loading err={yuk.err} retry={yuk.retry} /></>;
  const bas = <ModuleBar title={pick(lang, d.tr, d.ad)} sub={[d.lv, lang === "tr" ? d.ad : null].filter(Boolean).join(", ")} onBack={onBack} />;
  const i = EVRE.indexOf(ev), gec = (y) => { if (y !== "anlat" && !dersDurum(state, d.id)) store.dersBitir(d.id, { bitti: false }); setEv(y); };
  const kaydet = (s) => { topla.current = topla.current.concat(s); };
  const bitir = (s, tek) => { const h = tek ? s : topla.current.concat(s).filter((x) => /:(s2|s3):/.test(x.e.k)), oran = h.length ? h.filter((x) => x.ok).length / h.length : 0; store.dersBitir(d.id, { bitti: true, oran }); if (!d.bec) store.markDone("grammar:" + d.id); store.touchStreak(); setSon({ s: h, oran, tek }); };
  const sonra = dizin.filter((x) => !!x.bec === !!d.bec), y = sonra[sonra.findIndex((x) => x.id === d.id) + 1];
  if (son) return <>{bas}<div className="dar ok-r">
    <div className="af-result"><div className="af-result-cap">{t(lang, son.tek ? "ds.reviewDone" : son.ek ? "ds.extraDone" : "ds.done")}</div><div className="af-result-lv">{son.s.filter((x) => x.ok).length}/{son.s.length}</div><p className="af-result-blurb">{t(lang, son.ek ? "ds.extraNote" : son.oran >= 0.75 ? "ds.good" : "ds.again", { n: Math.max(1, ((dersDurum(state, d.id) || {}).v || 0) - ((dersDurum(state, d.id) || {}).s || 0)) })}</p></div>
    {son.s.some((x) => !x.ok) ? <><h3>{t(lang, "ds.mistakes")}</h3><Inceleme sonuc={son.s} go={null} store={store} /></> : null}
    <div className="ok-a">{y ? <button className="af-q-next" onClick={() => go("grammar", { id: y.id })}>{t(lang, "ds.nextLesson")}: {pick(lang, y.tr, y.ad)} <ArrowRight size={16} /></button> : null}{ek.length && !son.ek ? <button className="af-ghost" onClick={() => { setSon(null); setEv("ek"); }}>{t(lang, "ds.extra", { n: ek.length })}</button> : null}<button className="af-ghost" onClick={() => { topla.current = []; setSon(null); setEv("anlat"); }}>{t(lang, "ds.reread")}</button><button className="af-ghost" onClick={() => go("grammar", {})}>{t(lang, "ds.all")}</button></div>
    <SupportEndCard store={store} /></div></>;
  if (tek) return <>{bas}<div className="dar"><p className="ok-only"><Repeat size={16} /> {t(lang, "ds.reviewNote", { n: tek.length })}</p><Calisma liste={tek} store={store} award={award} go={null} kati onBitti={(s) => bitir(s, 1)} /></div></>;
  const adim = <nav className="ds-n" aria-label={t(lang, "ds.steps")}>{EVRE.map((x, k) => <button key={x} className={(ev === x ? "is-on" : "") + (k < i ? " is-ok" : "")} aria-current={ev === x ? "step" : undefined} onClick={() => gec(x)}><i>{k < i ? <Check size={13} /> : k + 1}</i><span>{t(lang, "ds.e_" + x)}</span></button>)}</nav>;
  if (ev === "ek") return <>{bas}<div className="dar"><p className="ok-only"><Repeat size={16} /> {t(lang, "ds.extraIntro")}</p><Calisma liste={ek} store={store} award={award} go={null} onBitti={(s) => { for (const x of s) if (x.e.gram) store.recordTopic(x.e.gram[0], x.ok); setSon({ s, oran: 1, ek: 1 }); }} /></div></>;
  return (
    <>{bas}<div className="dar ds">
      {adim}
      {ev === "anlat" ? <Anlatim d={d} lang={lang} onGec={() => gec("ornek")} />
        : ev === "ornek" ? <Ornek d={d} lang={lang} onGec={() => gec("s1")} />
          : <><p className="ds-y">{t(lang, "ds.i_" + ev)}</p>{ev === "s3" && d.m3 ? <div className="so-pt en" lang="en">{d.m3.map((x, k) => <p key={k}>{x}</p>)}</div> : null}{ev === "s3" && d.kaynak ? <p className="fine ds-src">{t(lang, "ok.sources")} {d.kaynak.map(([a, u], k) => <React.Fragment key={k}>{k ? ", " : ""}{u ? <a href={u} target="_blank" rel="noreferrer">{a}</a> : a}</React.Fragment>)}</p> : null}
            <Calisma key={ev} liste={dersListe(d, ev)} store={store} award={award} go={null} kati sonEtiket={ev === "s3" ? undefined : t(lang, "ds.toNext")} onBitti={(s) => { if (ev === "s3") bitir(s); else { kaydet(s); gec(EVRE[i + 1]); } }} /></>}
    </div></>
  );
}
/* tekrar: dersin görülmemiş ya da en eski sorularından beşi, yanlış yapılanlar önde */
export function tekrarSec(d, state) {
  const l = [...dersListe(d, "s2"), ...dersListe(d, "s3").map((e) => (d.m3 ? { ...e, q: { ...e.q, pt: d.m3.join("\n") } } : e))], p = (e) => { const x = (state.soru || {})[e.k]; return !x ? 1 : x[4] ? 2 + x[1] : 0; };
  return l.map((e, i) => [p(e) + i * 0.01, e]).sort((a, b) => a[0] - b[0]).slice(0, 5).map((x) => x[1]);
}

function Anlatim({ d, lang, onGec }) {
  return (
    <div className="ds-a">
      <p className="ds-h"><Target size={18} /> <span><b>{t(lang, "ds.goal")}</b> <Bicim>{pick(lang, d.h[0], d.h[1])}</Bicim></span></p>
      {d.bol.map((b, i) => <section key={i} className="ds-b"><h2>{pick(lang, b.b[0], b.b[1])}</h2>
        {pick(lang, b.p, b.q).split("\n").map((x, k) => <p key={k}><Bicim>{x}</Bicim></p>)}
        {b.t ? <div className="ds-t"><table><thead><tr>{b.t.h.map((x, k) => <th key={k}><Bicim>{lang === "en" ? x.split(" // ")[1] || x.split(" // ")[0] : x.split(" // ")[0]}</Bicim></th>)}</tr></thead><tbody>{b.t.r.map((r, k) => <tr key={k}>{r.map((x, z) => <td key={z}><Bicim>{lang === "en" ? x.split(" // ")[1] || x.split(" // ")[0] : x.split(" // ")[0]}</Bicim></td>)}</tr>)}</tbody></table></div> : null}
        {b.o.length ? <ul className="ds-o">{b.o.map(([en, tr], k) => <li key={k}><Say text={en.replace(/\*/g, "")} /><span><span className="en" lang="en"><Vurgu>{en}</Vurgu></span><small lang="tr">{tr}</small></span></li>)}</ul> : null}</section>)}
      <section className="ds-b"><h2>{t(lang, "ds.traps")}</h2><p className="fine">{t(lang, "ds.trapsNote")}</p><ul className="ds-x">{d.tuz.map(([y, o, tr, en], k) => <li key={k}><p className="is-no"><Carpi size={16} /> <span className="en" lang="en">{y}</span></p><p className="is-ok"><Check size={16} /> <span className="en" lang="en">{o}</span></p><p className="ds-w"><Bicim>{pick(lang, tr, en)}</Bicim></p></li>)}</ul></section>
      {d.sinav ? <p className="ok-only ds-e"><span><b>{t(lang, "ds.exam")}</b> <Bicim>{pick(lang, d.sinav[0], d.sinav[1])}</Bicim></span></p> : null}
      <button className="af-q-next" onClick={onGec}>{t(lang, "ds.toExample")} <ArrowRight size={17} /></button>
    </div>
  );
}
const Vurgu = ({ children }) => <>{String(children).split(/(\*[^*]+\*)/).map((x, i) => (i % 2 ? <b key={i}>{x.slice(1, -1)}</b> : x))}</>;

/* çözümlü örnek: adımlar tek tek açılır, öğrenci önce kendi düşünür */
function Ornek({ d, lang, onGec }) {
  const [n, setN] = useState(0), o = d.ornek, bitti = n > o.a.length;
  return (
    <div className="ds-k"><p className="ds-y">{t(lang, "ds.i_ornek")}</p><p className="af-q-text" lang="en">{o.q.split("\\n").map((x, i) => <React.Fragment key={i}>{i ? <br /> : null}{x}</React.Fragment>)}</p>
      <ol className="ds-s">{o.a.slice(0, n).map((x, i) => <li key={i}><i>{i + 1}</i><p><Bicim>{pick(lang, x[0], x[1])}</Bicim></p></li>)}</ol>
      {bitti ? <p className="gb is-ok ds-c"><span className="gb-h"><Check size={18} /> <span className="en" lang="en">{o.c}</span></span></p> : null}
      <div className="cl-b">{bitti ? <button className="af-q-next" onClick={onGec}>{t(lang, "ds.toGuided")} <ArrowRight size={17} /></button> : <button className="af-q-next" onClick={() => setN(n + 1)}>{t(lang, n === 0 ? "ds.firstStep" : n < o.a.length ? "ds.nextStep" : "ds.seeAnswer")} <ChevronRight size={17} /></button>}{!bitti ? <button className="af-ghost" onClick={() => setN(o.a.length + 1)}>{t(lang, "ds.showAll")}</button> : null}</div></div>
  );
}
