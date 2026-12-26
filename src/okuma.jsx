/* ============================================================
   APEXFLOW :: OKUMA — kanıta dayalı okuma odası
   Raf: düzey, konu ve beceriye göre süz; öneri gerçek geçmişinden gelir.
   Metin: masaüstünde sorularla yan yana, telefonda iki sekme.
   Yanlış → nedeni ve kanıtı → deftere → başka metinde benzer soru.
============================================================ */
import React, { useState, useEffect, useMemo, useRef } from "react";
import { ArrowRight, BookOpen, Clock, NotebookPen, Search, Target, Repeat } from "lucide-react";
import { LV_ORDER } from "./catalog.js";
import { useLang, t, pick } from "./i18n.js";
import { loadDizin, loadBeceri, loadBirim } from "./kaynak.js";
import { benzerSoru, siradaki, metinDurum, zayifBeceri, beceriOzet, goruldu, metinDk, yalinBec } from "./ogren.js";
import { ModuleBar, Row, RowList, SupportEndCard, lvCls } from "./modules.jsx";
import { useLoad, Loading } from "./kelime.jsx";
import { Metin, SesliOku, Sozlukce, kanitaKay } from "./metin.jsx";
import { Calisma, SinavKagidi, Inceleme, Ikili, Yeniden } from "./calis.jsx";

export const okumaDk = (m) => Math.max(1, Math.round(metinDk(m.n, m.lv)));
export const toplamDk = (m) => Math.max(3, Math.round(metinDk(m.n, m.lv) + m.q * 0.8));
/* dinlemede ölçülen beceri "l-" ile başlar ve adında dinleme olduğu yazar */
const DINLERKEN = { tutum: "dy.b_tutum", yapi: "dy.b_yapi" };
export const becAdi = (B, b, lang) => { const y = yalinBec(b), x = B && B.b[y]; if (!x) return b; const ad = pick(lang, x[0], x[1]); return y === b ? ad : t(lang, "dy.skill", { s: DINLERKEN[y] ? t(lang, DINLERKEN[y]) : ad.toLocaleLowerCase(lang) }); };
export const konuAdi = (B, k, lang) => (B && B.k[k] ? pick(lang, B.k[k][0], B.k[k][1]) : k);
const ON = "ok";
export const okumaListe = (m, B) => m.s.map((q, j) => ({ k: ON + ":" + m.id + ":" + j, q, b: q.b, s: "articles", m: { r: "okuma", id: m.id, lv: m.lv, ad: m.ad }, kay: ["okuma", m.lv, m.id, j], ders: B && B.b[q.b] && B.b[q.b][2] }));

export function OkumaOdasi({ store, ctx, go, award, onBack, level, yedek }) {
  const lang = useLang(), v = useLoad(() => Promise.all([loadDizin("okuma"), loadBeceri(), loadDizin("ders").catch(() => [])]), []);
  if (v.err && !ctx.id) return yedek;                                    // ağ yok, cihazda da kopya yok: uygulamanın içindeki metinler
  if (!v.v) return <><ModuleBar title={t(lang, "ok.title")} onBack={onBack} /><Loading err={v.err} retry={v.retry}>{t(lang, "ok.loading")}</Loading></>;
  const [dizin, B, dersler] = v.v;
  if (ctx.id) return <Parca key={[ctx.id, ctx.b, ctx.soru].join()} dizin={dizin} B={B} store={store} ctx={ctx} go={go} award={award} onBack={onBack} level={level} />;
  return <Raf dizin={dizin} B={B} dersler={dersler} store={store} go={go} onBack={onBack} level={level} sinav={ctx.exam} />;
}

/* neden bu metin: yalnız kullanıcının gerçek kayıtlarından */
export function neden(lang, B, state, m, { lv, sinav, zayif }) {
  const z = zayif.find((x) => m.b.includes(x.b));
  if (z) return t(lang, "ok.whyWeak", { s: becAdi(B, z.b, lang), n: z.son8, y: z.yan8, k: m.b.filter((x) => x === z.b).length });
  if (sinav && (m.sinav || []).includes(sinav)) return t(lang, "ok.whyExam", { e: sinav === "YOKDIL" ? "YÖKDİL" : sinav, lv: m.lv });
  return m.lv === lv ? t(lang, "ok.whyLevel", { lv }) : t(lang, "ok.whyNear", { lv: m.lv });
}

function Raf({ dizin, B, dersler, store, go, onBack, level, sinav }) {
  const lang = useLang(), { state } = store, ev = LV_ORDER.filter((l) => dizin.some((m) => m.lv === l));
  const [lv, setLv] = useState(ev.includes(level) ? level : ev[0]), [konu, setKonu] = useState(""), [bec, setBec] = useState(""), [ara, setAra] = useState("");
  const hedef = sinav || (state.plan && state.plan.sinav !== "GENEL" ? state.plan.sinav : null), kodlar = Object.keys(B.b), zayif = useMemo(() => zayifBeceri(state, kodlar), [state.bec]); // eslint-disable-line react-hooks/exhaustive-deps
  const on = useMemo(() => siradaki(dizin, state, { lv: level, sinav: hedef, zayif: zayif.map((x) => x.b) }), [dizin, state.soru, level]); // eslint-disable-line react-hooks/exhaustive-deps
  const k = ara.trim().toLocaleLowerCase("tr"), durum = (m) => metinDurum(state, ON, m.id, m.q);
  const l = dizin.filter((m) => (k ? (m.ad + " " + m.tr).toLocaleLowerCase("tr").includes(k) : m.lv === lv) && (!konu || m.konu === konu) && (!bec || m.b.includes(bec)));
  const konular = [...new Set(dizin.filter((m) => k || m.lv === lv).map((m) => m.konu))], duzeyde = dizin.filter((m) => m.lv === lv), biten = duzeyde.filter((m) => durum(m).tam).length;
  const teknik = dersler.filter((d) => d.bec);
  const satir = (m) => { const d = durum(m); return <Row key={m.id} en lv={m.lv} name={m.ad} done={d.tam} sub={[m.tr, konuAdi(B, m.konu, lang), d.g ? t(lang, "ok.rowSeen", { d: d.d, g: d.g, n: m.q }) : t(lang, "ok.row", { m: toplamDk(m), q: m.q })].join(", ")} onClick={() => go("articles", { id: m.id, lv: m.lv })} />; };
  return (
    <>
      <ModuleBar title={t(lang, "ok.title")} sub={t(lang, "ok.sub", { n: dizin.length, q: dizin.reduce((a, m) => a + m.q, 0) })} onBack={onBack} />
      <div className="dar">
        {on && on.kalan ? <section className="on"><p className="on-c">{t(lang, "ok.next")}</p><h2 className="en">{on.m.ad}</h2><p className="on-m"><span className={"lvdot is-s " + lvCls(on.m.lv)}>{on.m.lv}</span> {on.m.tr}, {konuAdi(B, on.m.konu, lang).toLocaleLowerCase(lang)}. <Clock size={15} /> {t(lang, "common.minute", { n: toplamDk(on.m) })}, {t(lang, "common.nQuestions", { n: on.m.q })}</p>
          <p className="on-n"><Target size={16} /> {neden(lang, B, state, on.m, { lv: level, sinav: hedef, zayif })}</p><button className="af-q-next" onClick={() => go("articles", { id: on.m.id, lv: on.m.lv })}>{t(lang, "ok.start")} <ArrowRight size={17} /></button></section> : null}
        <div className="ara"><Search size={18} /><input value={ara} onChange={(e) => setAra(e.target.value)} placeholder={t(lang, "ok.search")} aria-label={t(lang, "ok.search")} /></div>
        {!k ? <div className="af-seg ok-lv" role="tablist">{ev.map((x) => <button key={x} role="tab" aria-selected={lv === x} className={"af-seg-btn" + (lv === x ? " is-on" : "")} onClick={() => { setLv(x); setKonu(""); }}>{x}</button>)}</div> : null}
        <div className="ok-f"><select className="af-select" value={konu} onChange={(e) => setKonu(e.target.value)} aria-label={t(lang, "ok.topic")}><option value="">{t(lang, "ok.allTopics")}</option>{konular.map((x) => <option key={x} value={x}>{konuAdi(B, x, lang)}</option>)}</select>
          <select className="af-select" value={bec} onChange={(e) => setBec(e.target.value)} aria-label={t(lang, "ok.skill")}><option value="">{t(lang, "ok.allSkills")}</option>{kodlar.filter((b) => dizin.some((m) => m.b.includes(b))).map((b) => <option key={b} value={b}>{becAdi(B, b, lang)}</option>)}</select></div>
        {!k ? <p className="fine ok-c">{t(lang, "ok.count", { a: biten, b: duzeyde.length, lv })}</p> : null}
        {l.length ? <RowList>{l.map(satir)}</RowList> : <p className="lead">{t(lang, "ok.none")}</p>}
        {teknik.length ? <section className="group"><h2>{t(lang, "ok.tech")}</h2><p className="lead ok-tl">{t(lang, "ok.techNote")}</p><RowList>{teknik.map((d) => <Row key={d.id} lv={d.lv} name={pick(lang, d.tr, d.ad)} sub={t(lang, "common.nQuestions", { n: d.q })} done={!!((state.ders || {})[d.id] || {}).n} onClick={() => go("grammar", { id: d.id })} />)}</RowList></section> : null}
        <p className="fine kt-src">{t(lang, "ok.note")}</p>
      </div>
    </>
  );
}

function Parca({ dizin, B, store, ctx, go, award, onBack, level }) {
  const lang = useLang(), { state } = store, bilgi = dizin.find((x) => x.id === ctx.id), lv = (bilgi && bilgi.lv) || ctx.lv, yuk = useLoad(() => loadBirim("okuma", lv, ctx.id), [ctx.id]);
  const m = yuk.v, hepsi = useMemo(() => (m ? okumaListe(m, B) : []), [m, B]);
  const goster = ctx.soru != null ? hepsi[ctx.soru] : null;                // defterden gelindi: soru, açıklaması ve kanıtı açık
  const kayit = goster && ((state.yanlis || {})[goster.k] || (state.duzelen || []).find((x) => x.k === goster.k));
  const [kip, setKip] = useState("calis"), [tur, setTur] = useState(0), [yan, setYan] = useState(goster ? "sag" : "sol"), [kanit, setKanit] = useState([]), [sonuc, setSonuc] = useState(null), [inc, setInc] = useState(false), [basla, setBasla] = useState(false), kutu = useRef(null);
  const sadece = ctx.b && !tur ? hepsi.filter((x) => x.b === ctx.b) : null, yeniler = sadece ? sadece.filter((x) => !goruldu(state, x.k)) : null;
  const liste = useRef(null), anahtar = [ctx.id, ctx.b, tur, m ? 1 : 0].join(); if (m && (!liste.current || liste.current.a !== anahtar)) liste.current = { a: anahtar, l: sadece && sadece.length ? (yeniler.length ? yeniler : sadece) : hepsi, once: hepsi.filter((x) => goruldu(state, x.k)).length };
  const L = liste.current ? liste.current.l : [];
  useEffect(() => { if (goster) setKanit(goster.q.k || []); }, [goster]);
  useEffect(() => { if (kanit.length && yan === "sol") requestAnimationFrame(() => kanitaKay(kutu.current)); }, [kanit, yan]);
  const goster2 = (e, k) => { setKanit([...k]); setYan("sol"); requestAnimationFrame(() => kanitaKay(kutu.current)); };
  if (!m) return <><ModuleBar title={bilgi ? bilgi.ad : t(lang, "ok.title")} onBack={onBack} /><Loading err={yuk.err} retry={yuk.retry}>{t(lang, "ok.opening")}</Loading></>;
  const bitti = (s) => { setSonuc(s); setKanit([]); setInc(false); if (L.length === hepsi.length || hepsi.every((x) => goruldu(state, x.k) || s.some((y) => y.e.k === x.k))) store.markDone("article:" + m.id); for (const x of s) store.recordStat("Okuma", x.ok); store.touchStreak(); setYan("sag"); window.scrollTo(0, 0); };
  const yeniden = () => { setSonuc(null); setInc(false); setKanit([]); setBasla(true); setTur((x) => x + 1); setYan("sol"); };
  const benzer = (b) => { const y = benzerSoru(dizin, state, { b, id: m.id, lv: m.lv }); if (y) go("articles", { id: y.id, lv: y.lv, b }); };
  const varMi = (b) => !!benzerSoru(dizin, state, { b, id: m.id, lv: m.lv });
  const sonra = siradaki(dizin, state, { lv: level, haric: m.id, sinav: state.plan && state.plan.sinav, zayif: zayifBeceri(state, Object.keys(B.b)).map((x) => x.b) });
  const basladi = basla || L.length < hepsi.length;
  const sol = (
    <article className="ok-m">
      <header className="ok-h"><h2 className="en">{m.ad}</h2><p>{m.tr}</p><div className="sx-chips"><SesliOku p={m.p} /></div>{kanit.length ? null : <p className="fine">{t(lang, "ok.tap")}</p>}</header>
      <Metin p={m.p} w={m.w} kanit={kanit} harf={m.s.some((q) => q.par)} store={store} go={go} kaynak={"ok:" + m.id} kutu={kutu} />
      {!sonuc && !goster ? <button className="af-q-next ok-go" onClick={() => { setYan("sag"); }}>{t(lang, "common.toQuestions")} <ArrowRight size={16} /></button> : null}
      <Sozlukce w={m.w} p={m.p} lv={m.lv} store={store} kaynak={"ok:" + m.id} />
      {m.kaynak ? <p className="fine ok-src">{t(lang, "ok.sources")} {m.kaynak.map(([ad, u], i) => <React.Fragment key={i}>{i ? "; " : ""}{u ? <a href={u} target="_blank" rel="noreferrer" lang="en">{ad}</a> : ad}</React.Fragment>)}. {t(lang, "ok.original")}</p> : <p className="fine ok-src">{t(lang, m.kur ? "ok.fiction" : "ok.original")}</p>}
    </article>
  );
  const sag = goster ? <div className="ok-q"><Inceleme sonuc={[{ e: goster, v: kayit ? kayit.vv : null, ok: !kayit }]} onKanit={goster2} go={go} store={store} tumu /><div className="af-result-row is-left">{varMi(goster.b) ? <button className="af-q-next" onClick={() => benzer(goster.b)}>{t(lang, "ok.similar")} <ArrowRight size={16} /></button> : null}<button className="af-ghost" onClick={() => go("defter", {})}><NotebookPen size={16} /> {t(lang, "ok.toBook")}</button></div></div>
    : sonuc ? <Sonuc m={m} B={B} s={sonuc} ilk={!liste.current.once} inc={inc} setInc={setInc} onKanit={goster2} benzer={benzer} varMi={varMi} go={go} store={store} yeniden={yeniden} sonra={sonra} hepsi={hepsi} L={L} />
      : <div className="ok-q">
        {!basladi ? <div className="ok-kip"><div className="af-seg" role="radiogroup" aria-label={t(lang, "ok.mode")}>{[["calis", "ok.practice"], ["sinav", "ok.exam"]].map(([k, l]) => <button key={k} role="radio" aria-checked={kip === k} className={"af-seg-btn" + (kip === k ? " is-on" : "")} onClick={() => setKip(k)}>{t(lang, l)}</button>)}</div><p className="fine">{t(lang, kip === "calis" ? "ok.practiceNote" : "ok.examNote")}</p></div> : null}
        {L.length < hepsi.length ? <p className="ok-only"><Repeat size={16} /> {t(lang, "ok.only", { s: becAdi(B, ctx.b, lang), n: L.length })}</p> : null}
        {kip === "sinav" ? <SinavKagidi key={"s" + tur} liste={L} store={store} award={award} onBitti={bitti} />
          : <Calisma key={"c" + tur} liste={L} store={store} award={award} go={go} onBitti={bitti} onKanit={goster2} onSoru={(e, c) => { setBasla(basla || !!c); if (!c) setKanit([]); }} ust={(e) => <p className="cl-t">{becAdi(B, e.b, lang)}</p>} />}
      </div>;
  return (
    <>
      <ModuleBar title={m.ad} sub={[m.lv, konuAdi(B, m.konu, lang), t(lang, "ok.meta", { n: bilgi ? bilgi.n : 0, m: bilgi ? okumaDk(bilgi) : 1 })].join(", ")} onBack={onBack} />
      <Ikili sol={sol} sag={sag} solAd={<><BookOpen size={16} /> {t(lang, "dn.passage")}</>} sagAd={t(lang, sonuc ? "cl2.result" : "dn.questions")} yan={yan} setYan={setYan} />
    </>
  );
}

function Sonuc({ m, B, s, ilk, inc, setInc, onKanit, benzer, varMi, go, store, yeniden, sonra, hepsi, L }) {
  const lang = useLang(), d = s.filter((x) => x.ok).length, yan = s.filter((x) => !x.ok), { state } = store;
  const bec = [...new Set(s.map((x) => x.e.b))].map((b) => { const l = s.filter((x) => x.e.b === b); return { b, n: l.length, d: l.filter((x) => x.ok).length, o: beceriOzet(state, b) }; }), hedef = yan.map((x) => x.e.b).find(varMi);
  return (
    <div className="ok-r">
      <div className="af-result"><div className="af-result-cap">{t(lang, "ok.done")}</div><div className="af-result-lv">{d}/{s.length}</div><p className="af-result-blurb">{t(lang, !ilk ? "ok.seenNote" : !yan.length ? "ok.allRight" : "ok.someWrong", { n: yan.length })}</p></div>
      {yan.length ? <div className="ok-a">
        <button className="af-q-next" onClick={() => setInc(!inc)} aria-expanded={inc}>{t(lang, "ok.review")}</button>
        <button className="af-ghost" onClick={() => { const y = yan.find((x) => x.e.q.k); if (y) onKanit(y.e, y.e.q.k); }} disabled={!yan.some((x) => x.e.q.k)}>{t(lang, "cl2.show")}</button>
        {hedef ? <button className="af-ghost" onClick={() => benzer(hedef)}>{t(lang, "ok.similar")}</button> : null}
      </div> : null}
      {inc ? <Inceleme sonuc={s} onKanit={onKanit} go={go} store={store} /> : null}
      {inc && yan.length ? <div className="ok-b">{[...new Set(yan.map((x) => x.e.b))].filter(varMi).map((b) => <button key={b} className="af-ghost" onClick={() => benzer(b)}>{t(lang, "ok.similarOf", { s: becAdi(B, b, lang) })} <ArrowRight size={15} /></button>)}</div> : null}
      <section className="ok-s"><h3>{t(lang, "ok.skills")}</h3>{bec.map((x) => <p key={x.b}><span>{becAdi(B, x.b, lang)}</span><b>{x.d}/{x.n}</b><small>{x.o.yeter ? t(lang, "ok.skillAll", { p: x.o.yuzde, n: x.o.n }) : t(lang, "ok.skillFew", { n: x.o.n })}</small></p>)}</section>
      {yan.length ? <p className="fine"><NotebookPen size={15} /> {t(lang, "ok.saved", { n: yan.length })} <button className="lnk" onClick={() => go("defter", {})}>{t(lang, "ok.toBook")}</button></p> : null}
      <SupportEndCard store={store} />
      <div className="af-result-row is-left">{sonra ? <button className="af-q-next" onClick={() => go("articles", { id: sonra.m.id, lv: sonra.m.lv })}>{t(lang, "ok.nextText")} <ArrowRight size={16} /></button> : null}{L.length < hepsi.length ? <button className="af-ghost" onClick={yeniden}>{t(lang, "ok.allQ")}</button> : <Yeniden onClick={yeniden} />}<button className="af-ghost" onClick={() => go("articles", {})}>{t(lang, "ar.others")}</button></div>
    </div>
  );
}
