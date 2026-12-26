/* ============================================================
   APEXFLOW :: TAM DENEME — gerçek sınav biçimi
   YDS ve YÖKDİL: 80 soru, 180 dakika, beş seçenek, optik cevap kâğıdı.
   IELTS: Academic Reading (3 parça) ve Listening (4 bölüm), 40'ar soru.
   TOEFL (Ocak 2026 biçimi): Reading 50, Listening 47, Build a Sentence 10 madde.
   Yarıda bırakılan sınav kaldığı yerden, kalan süreyle sürer.
============================================================ */
import React, { useState, useEffect, useMemo, useRef } from "react";
import { X, Flag, ArrowRight, ArrowLeft, LayoutGrid, Check, Timer, Lightbulb, Headphones, BookOpen, FileText, Mic, PenLine, GraduationCap } from "lucide-react";
import { stopSpeak, primeVoice } from "./lib.js";
import { useLang, t, pick } from "./i18n.js";
import { loadExams, loadExam } from "./kaynak.js";
import { cozuldu, kanitSoz } from "./ogren.js";
import { flatQs, isRight, scoreExam, ydsDuzey, ieltsBant, diziMetin, bosMu, kaynagi } from "./sinav.js";
import { ModuleBar, mmss } from "./modules.jsx";
import { useLoad, Loading, useKapat, odakla } from "./kelime.jsx";
import { Oynatici } from "./ses.jsx";
import { Bildir } from "./calis.jsx";

const SINAV = [["YDS", "YDS"], ["YOKDIL", "YÖKDİL"], ["IELTS", "IELTS Academic"], ["TOEFL", "TOEFL iBT"]];
const adi = (x, lang) => pick(lang, x.ad, x.en || x.ad);

export function ExamRoom({ store, ctx, go, onBack, award }) {
  const lang = useLang(), diz = useLoad(loadExams, []), { state } = store;
  const runs = (state.deneme && state.deneme.runs) || [], open = state.deneme && state.deneme.open;
  if (ctx.id) return <ExamRun key={ctx.id + (ctx.rapor || "")} id={ctx.id} kip={ctx.kip} rapor={ctx.rapor} store={store} go={go} onBack={onBack} award={award} />;
  const benim = state.plan && state.plan.sinav, sirali = [...SINAV].sort((a, b) => (b[0] === benim) - (a[0] === benim));   // hazırlandığın sınav en üstte
  const alanim = (d) => benim === "YOKDIL" && !!d.alan && d.alan === (state.plan.alan || "sosyal");
  const satir = (d) => {
    const r = runs.filter((x) => x.id === d.id), ilk = r[0], en = r.length ? Math.max(...r.map((x) => x.d)) : null, yarim = open && open.id === d.id, Icon = { listening: Headphones, "t-listening": Headphones, reading: BookOpen, "t-reading": BookOpen, "t-writing": PenLine }[d.tur] || FileText;
    return (
      <section key={d.id} className="dn-k">
        <div className="dn-kt"><Icon size={22} /><div><h3>{adi(d, lang)}</h3><p>{alanim(d) ? <b>{t(lang, "dn.own")}. </b> : null}{t(lang, "dn.size", { n: d.n, m: Math.round(d.sure / 60) })}{ilk ? ". " + t(lang, "dn.first", { d: ilk.d, n: d.n }) + (en > ilk.d ? ", " + t(lang, "dn.best", { d: en, n: d.n }) : "") : ""}</p></div></div>
        <div className="dn-kb">
          {yarim ? <button className="af-q-next" onClick={() => go("deneme", { id: d.id, kip: open.kip })}>{t(lang, "dn.resume", { m: Math.max(1, Math.round(open.left / 60)) })}</button> : <button className="af-q-next" onClick={() => { primeVoice(); go("deneme", { id: d.id, kip: "sinav" }); }}>{t(lang, "dn.start")}</button>}
          {!yarim ? <button className="af-ghost" onClick={() => { primeVoice(); go("deneme", { id: d.id, kip: "calisma" }); }}>{t(lang, "dn.practice")}</button> : null}
        </div>
      </section>
    );
  };
  return (
    <>
      <ModuleBar title={t(lang, "dn.title")} sub={t(lang, "dn.sub")} onBack={onBack} />
      {!diz.v ? <Loading err={diz.err} retry={diz.retry} /> : sirali.map(([s, ad]) => { const l = diz.v.d.filter((x) => x.sinav === s).sort((a, b) => alanim(b) - alanim(a)); return l.length ? <section key={s} className="dn-g"><h2>{ad}</h2><p className="lead">{t(lang, "dn.about" + s)}</p>{l.map(satir)}{s === "TOEFL" ? <div className="dn-kb"><button className="af-ghost" onClick={() => go("speakexam", { exam: "TOEFL" })}><Mic size={16} /> {t(lang, "dn.toSpeak")}</button><button className="af-ghost" onClick={() => go("writing", { exam: "TOEFL" })}><PenLine size={16} /> {t(lang, "dn.toWrite")}</button></div> : null}</section> : null; })}
      <section className="dn-g"><h2>{t(lang, "dn.quick")}</h2><p className="lead">{t(lang, "dn.quickNote")}</p><button className="af-ghost" onClick={() => go("mock", {})}>{t(lang, "dn.quickGo")} <ArrowRight size={16} /></button></section>
      {runs.length ? <section className="dn-g"><h2>{t(lang, "dn.history")}</h2><div className="sx-hist"><table><thead><tr><th>{t(lang, "sx.t.date")}</th><th>{t(lang, "dn.exam")}</th><th>{t(lang, "dn.right")}</th><th>{t(lang, "dn.time")}</th></tr></thead><tbody>{[...runs].reverse().slice(0, 12).map((r) => <tr key={r.t}><td>{new Date(r.t).toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { day: "numeric", month: "short" })}</td><td>{adi(r, lang)}{r.kip === "calisma" || r.no > 1 ? <small> {t(lang, r.kip === "calisma" ? "dn.hPractice" : "dn.hAgain", { n: r.no })}</small> : null}</td><td>{r.d}/{r.n}{r.p != null ? ` (${String(r.p).replace(".", lang === "tr" ? "," : ".")})` : ""}</td><td>{Math.round(r.sn / 60)} {lang === "tr" ? "dk" : "min"}</td></tr>)}</tbody></table></div></section> : null}
    </>
  );
}

function ExamRun({ id, kip = "sinav", store, go, onBack }) {
  const lang = useLang(), ex = useLoad(() => loadExam(id), [id]);
  const acik = store.state.deneme && store.state.deneme.open, eski = acik && acik.id === id ? acik : null;
  const [ans, setAns] = useState((eski && eski.a) || {}), [bay, setBay] = useState((eski && eski.f) || []), [i, setI] = useState((eski && eski.i) || 0);
  const [left, setLeft] = useState(eski ? eski.left : null), [bitti, setBitti] = useState(null), [panel, setPanel] = useState(null);
  const ref = useRef({}); ref.current = { ans, bay, i, left, bitti, panel };
  const qs = useMemo(() => (ex.v ? flatQs(ex.v) : []), [ex.v]);
  useEffect(() => { if (ex.v && left == null) setLeft(ex.v.sure); }, [ex.v]); // eslint-disable-line react-hooks/exhaustive-deps
  // süre: sekme arka planda kalsa da gerçek saatle işler
  const son = useRef(Date.now()), sureli = kip === "sinav";
  useEffect(() => {
    if (!ex.v || bitti) return; son.current = Date.now();
    const iv = setInterval(() => { const n = Date.now(), dt = (n - son.current) / 1000; son.current = n; setLeft((x) => (x == null ? x : sureli ? Math.max(0, x - dt) : x - dt)); }, 1000);
    return () => clearInterval(iv);
  }, [ex.v, bitti, sureli]);
  const sakla = () => { const c = ref.current; if (!c.bitti && ex.v && c.left != null && Object.keys(c.ans).length) store.setExam({ id, kip, a: c.ans, f: c.bay, i: c.i, left: c.left, t: Date.now() }); };
  const saklaRef = useRef(sakla); saklaRef.current = sakla;
  useEffect(() => { const iv = setInterval(() => saklaRef.current(), 15000), h = () => { if (document.hidden) saklaRef.current(); }; document.addEventListener("visibilitychange", h); return () => { clearInterval(iv); document.removeEventListener("visibilitychange", h); saklaRef.current(); stopSpeak(); }; }, []);
  useEffect(() => { if (left != null && sureli && left <= 0 && !bitti && ex.v) bitir(); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps
  const kapa = useKapat(!!panel, () => setPanel(null));
  const kapandi = useRef(false);                                        // süre biterken "Bitir"e basılırsa sonuç iki kez yazılmasın
  const bitir = () => {
    if (kapandi.current) return; kapandi.current = true;
    stopSpeak(); if (ref.current.panel) kapa();
    const r = scoreExam(ex.v, ref.current.ans), sn = Math.round(ex.v.sure - (ref.current.left == null ? ex.v.sure : ref.current.left)), kacinci = ((store.state.deneme && store.state.deneme.runs) || []).filter((x) => x.id === id).length + 1;
    const l = qs.filter((q) => !bosMu(ref.current.ans[q.no])).map((q) => ["dn:" + id + ":" + q.no, isRight(q, ref.current.ans[q.no])]), yeni = l.filter(([k, ok]) => ok && !cozuldu(store.state, k)).length;
    setBitti({ ...r, sn, kacinci, kip }); window.scrollTo(0, 0);
    store.finishExam({ id, ad: ex.v.ad, en: ex.v.en, t: Date.now(), d: r.d, y: r.y, n: r.n, p: r.puan, sn, kip, no: kacinci, b: r.bol.map((x) => x.d) }, l);
    store.addXp(yeni * 5, Math.min(20, l.length)); store.touchStreak();   // XP yalnız ilk kez doğru çözülen sorular için
    for (const q of qs) {   // deftere yalnız bağlamı yanında taşınabilen sorular girer (dinleme ve uzun parça soruları girmez)
      const v = ref.current.ans[q.no], metin = q.p ? baglam(ex.v, q) : ex.v.bolum && ex.v.bolum[q.bol].p ? ex.v.bolum[q.bol].p.map((x) => x[1]).join("\n\n") : "", sesli = ex.v.bolum && (q.ses || /listening/.test(ex.v.tur));
      if (!bosMu(v) && !isRight(q, v) && q.tur === "mcq" && q.q && !sesli && metin.length < 1900) store.logMiss({ k: "dn:" + id + ":" + q.no, q: q.q, o: q.o, a: q.a, e: q.e, en: q.n, c: metin, s: "deneme" });
    }
  };
  if (!ex.v) return <div className="dn"><div className="dn-bar"><button className="rd-ic" onClick={onBack} aria-label={t(lang, "common.back")}><X size={20} /></button></div><Loading err={ex.err} retry={ex.retry} /></div>;
  if (bitti) return <Result id={id} store={store} ex={ex.v} r={bitti} qs={qs} ans={ans} onBack={onBack} go={go} />;
  const dolu = qs.filter((q) => !bosMu(ans[q.no])).length, set = (no, v) => setAns((a) => ({ ...a, [no]: v }));
  const P = { id, store, go, ex: ex.v, qs, ans, set, i, setI, kip, bay, setBay };
  return (
    <div className="dn">
      <div className="dn-bar">
        <button className="rd-ic" onClick={() => setPanel("cik")} aria-label={t(lang, "dn.leave")}><X size={20} /></button>
        <button className="dn-n" onClick={() => setPanel("kagit")}><LayoutGrid size={18} /> <b>{dolu}</b>/{qs.length}<span className="sr"> {t(lang, "dn.sheet")}</span></button>
        <span className={"dn-c" + (sureli && left != null && left < 600 ? " is-low" : "")}><Timer size={17} /> {left == null ? "" : sureli ? saat(left) : saat(ex.v.sure - left)}</span>
        <button className="dn-end" onClick={() => setPanel("bitir")}>{t(lang, "common.finish")}</button>
      </div>
      {ex.v.s ? <PageYDS {...P} lang={lang} /> : <PageBolum {...P} lang={lang} />}
      {panel ? (
        <div className="af-modal-overlay" onClick={kapa}><div className={"af-modal dn-panel" + (panel === "kagit" ? " is-wide" : "")} role="dialog" aria-modal="true" aria-label={t(lang, panel === "kagit" ? "dn.sheet" : panel === "cik" ? "dn.leaveQ" : "dn.endQ")} tabIndex={-1} ref={odakla} onClick={(e) => e.stopPropagation()}>
          <button className="af-modal-x" onClick={kapa} aria-label={t(lang, "common.close")}><X size={18} /></button>
          {panel === "kagit" ? (
            <><h2>{t(lang, "dn.sheet")}</h2>{(ex.v.s ? ex.v.b.map((b) => pick(lang, b.ad, b.en)) : ex.v.bolum.map((b) => b.ad)).map((ad, bi) => <div key={bi} className="dn-s"><p>{ad}</p><div className="dn-o">{qs.filter((q) => q.bol === bi).map((q) => { const v = ans[q.no], f = bay.includes(q.no); return <button key={q.no} className={(!bosMu(v) ? "is-on" : "") + (q.no === i && ex.v.s ? " is-now" : "") + (f ? " is-f" : "")} aria-label={`${q.no + 1}${f ? ", " + t(lang, "dn.flagged") : ""}`} onClick={() => { kapa(); setI(ex.v.s ? q.no : q.bol); }}>{q.no + 1}</button>; })}</div></div>)}</>
          ) : (
            <><h2>{t(lang, panel === "cik" ? "dn.leaveQ" : "dn.endQ")}</h2><p className="af-support-body">{panel === "cik" ? t(lang, "dn.leaveNote") : dolu < qs.length ? t(lang, "dn.blank", { n: qs.length - dolu }) : t(lang, "dn.allDone")}</p>
              <div className="af-result-row">{panel === "cik" ? <button className="af-q-next" onClick={() => { saklaRef.current(); if (window.history.state && window.history.state.sheet) window.history.go(-2); else onBack(); }}>{t(lang, "dn.pause")}</button> : <button className="af-q-next" onClick={bitir}>{t(lang, "dn.finish")}</button>}<button className="af-ghost" onClick={kapa}>{t(lang, "dn.keep")}</button></div></>
          )}
        </div></div>
      ) : null}
    </div>
  );
}
const saat = (s) => { s = Math.max(0, Math.round(s)); return s >= 3600 ? Math.floor(s / 3600) + ":" + mmss(s % 3600) : mmss(s); };
const baglam = (ex, q) => (ex.m && ex.m[q.p] ? ex.m[q.p].join("\n\n") : "");
const kanitla = (p, k) => { const y = (k || []).map((x) => [p.indexOf(x), x]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]), out = []; let son = 0; y.forEach(([i, x], j) => { if (i < son) return; out.push(p.slice(son, i), <mark key={j} className="kn">{x}</mark>); son = i + x.length; }); return out.length ? [...out, p.slice(son)] : p; };
const Metin = ({ ps, n, k }) => <div className="dn-m en" lang="en">{ps.map((p, i) => <p key={i}>{n == null ? kanitla(p, k) : p.split(/(\(\d+\)\s*-{2,})/).map((x, k) => (k % 2 ? <mark key={k} className={x.startsWith("(" + n + ")") ? "is-now" : ""}>{x.replace(/-{2,}/, "____")}</mark> : x))}</p>)}</div>;
const parcaBosluk = (s) => +(/^\((\d+)\)/.exec(s) || [0, 0])[1];   // "(23) numaralı boşluk" → 23: sorunun adı arayüz dilinde yazılır
const bosluk = (s) => s.split(/\s*(?:-{4,}|_{4,})/).flatMap((x, i) => (i ? [<span key={"g" + i} className="af-paracomp-gap"> ____</span>, x] : [x]));

/* açıklama: seçtiğin şık neden olmuyor, doğrusu neden doğru, kanıtı nerede, hangi ders, soruyu bildir
   dogru: doğru yanıt yazıyla da söylensin   sade: alttaki ders ve bildirim satırı olmasın */
function Neden({ id, q, v, go, store, dogru, sade, children }) {
  const lang = useLang(), neden = !bosMu(v) && v !== q.a && q.x ? q.x[v] : null;
  return (
    <>
      {neden ? <p className="dn-e is-no"><X size={14} /><span>{pick(lang, neden[0], neden[1])}</span></p> : null}
      <p className="dn-e"><Lightbulb size={14} /><span>{dogru ? <b className={q.tur === "tfng" || q.tur === "ynng" ? "" : "en"}>{dogru}{/[.?!]$/.test(dogru) ? " " : ". "}</b> : null}{pick(lang, q.e, q.n || q.e)}</span></p>
      {children}
      {sade ? null : <p className="gb-f">{q.d ? <button onClick={() => go("grammar", { id: q.d })}><GraduationCap size={16} /> {t(lang, "cl2.lesson")}</button> : null}<Bildir k={"dn:" + id + ":" + q.no} store={store} /></p>}
    </>
  );
}
/* bölümlü denemenin kanıtı: okumada alıntı, dinlemede o anı yeniden çalan düğme */
function Kanit({ ex, q }) {
  if (!q.k) return null; const { ses, kim } = kaynagi(ex, q);
  if (!ses) return <blockquote className="dn-kn en" lang="en">{q.k.map((x, i) => <span key={i}>“{x}”</span>)}</blockquote>;
  const l = kanitSoz(ses, q.k.map((x) => [ses.findIndex((y) => y[1].includes(x)), x])).map(([i, x]) => [ses[i][0], x]);
  return l.length ? <div className="dn-kn"><Oynatici ses={l} kim={kim || Object.fromEntries(ses.map((x) => [x[0], x[0]]))} mini goster /></div> : null;
}
/* kontrol edilen metinde her sorunun kanıtı, soru numarasıyla */
function kanitHarita(p, l) {
  const y = l.map(([no, x]) => [p.indexOf(x), x, no]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0] || b[1].length - a[1].length), out = []; let son = 0;
  y.forEach(([i, x, no], j) => {
    if (i < son) { const u = out.map((o, k) => (Array.isArray(o) ? k : -1)).filter((k) => k >= 0).pop(); if (u != null && !out[u][1].includes(no)) out[u][1].push(no); return; }   // aynı cümleye dayanan sorular tek işarette toplanır
    out.push(p.slice(son, i), [x, [no]]); son = i + x.length;
  });
  return y.length ? [...out, p.slice(son)].map((o, k) => (Array.isArray(o) ? <mark key={k} className="kn"><b>{o[1].join(", ")}</b>{o[0]}</mark> : o)) : p;
}

/* ---------- YDS: ekranda bir soru ---------- */
function PageYDS({ id, store, go, ex, qs, ans, set, i, setI, kip, bay, setBay, lang }) {
  const q = qs[i], b = ex.b[q.bol], v = ans[i], [ac, setAc] = useState(false), top = useRef(null);
  useEffect(() => { setAc(false); window.scrollTo(0, 0); }, [i]);
  const m = q.p ? ex.m[q.p] : null, num = parcaBosluk(q.q), diyalog = / — [A-Z][a-z]+: /.test(q.q), bak = kip === "calisma" && ac, f = bay.includes(i);
  return (
    <div className="dn-in" ref={top}>
      <p className="dn-y"><b>{i + 1}.</b> {pick(lang, b.ad, b.en)}</p>
      {i === 0 || qs[i - 1].bol !== q.bol ? <p className="fine dn-yo">{pick(lang, b.y, b.ye || b.y)}</p> : null}
      {m ? <Metin ps={m} n={num || null} k={bak ? q.k : null} /> : null}
      {num ? <p className="af-q-text">{t(lang, "dn.gap", { n: num })}</p> : diyalog ? <div className="af-dialogue dn-d">{q.q.split(" — ").map((l, k) => { const [sp, ...r] = l.split(": "); return <p key={k} className="af-dlg-line"><span className="af-dlg-sp">{sp}</span><span className="af-dlg-t">{bosluk(r.join(": "))}</span></p>; })}</div>
        : /^\(I\) /.test(q.q) ? <div className="af-oddout dn-d">{q.q.split(/\s*\((I{1,3}|IV|V)\)\s*/).slice(1).reduce((a, x, k, l) => (k % 2 ? a : [...a, [x, l[k + 1]]]), []).map(([r, s]) => <p key={r} className="af-oddout-s"><span className="af-oddout-n">{r}</span>{s}</p>)}</div>
          : <p className="af-q-text">{bosluk(q.q)}</p>}
      <div className="af-mcq-opts">{q.o.map((o, k) => <button key={k} className={"af-mcq-opt" + (bak ? (k === q.a ? " is-correct" : k === v ? " is-wrong" : " is-dim") : k === v ? " is-sel" : "")} disabled={bak} aria-pressed={k === v} onClick={() => set(i, k === v ? null : k)}><span className="af-mcq-key">{"ABCDE"[k]}</span><span>{o}</span></button>)}</div>
      {bak ? <div className="af-q-exp dn-ne"><Neden id={id} q={q} v={v} go={go} store={store} /></div> : null}
      <div className="dn-nav">
        <button className="af-ghost" disabled={i === 0} onClick={() => setI(i - 1)} aria-label={t(lang, "dn.prev")}><ArrowLeft size={18} /></button>
        <button className={"af-ghost" + (f ? " is-f" : "")} aria-pressed={f} onClick={() => setBay(f ? bay.filter((x) => x !== i) : [...bay, i])}><Flag size={17} /> {t(lang, f ? "dn.flagged" : "dn.flag")}</button>
        {kip === "calisma" && !ac ? <button className="af-q-next" disabled={v == null} onClick={() => setAc(true)}>{t(lang, "common.check")} <Check size={16} /></button> : <button className="af-q-next" disabled={i + 1 >= qs.length} onClick={() => setI(i + 1)}>{t(lang, "common.next")} <ArrowRight size={17} /></button>}
      </div>
    </div>
  );
}

/* ---------- IELTS ve TOEFL: ekranda bir bölüm ---------- */
const TF = { tfng: [["T", "TRUE"], ["F", "FALSE"], ["NG", "NOT GIVEN"]], ynng: [["Y", "YES"], ["N", "NO"], ["NG", "NOT GIVEN"]] };
const sekme = (x) => x.ad.replace("Reading ", "");
function PageBolum({ id, store, go, ex, qs, ans, set, i, setI, kip, lang }) {
  const b = ex.bolum[i], uzun = b.p && !b.kisa, [ac, setAc] = useState({}), [dilim, setDilim] = useState(uzun ? "metin" : "soru");
  useEffect(() => { window.scrollTo(0, 0); if (uzun) setDilim("metin"); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  let no = qs.findIndex((q) => q.bol === i);
  const bak = kip === "calisma" && !!ac[i], tek = kip === "sinav", harita = bak && uzun ? qs.filter((q) => q.bol === i && q.k).flatMap((q) => q.k.map((x) => [q.no + 1, x])) : null;
  return (
    <div className={"dn-in" + (uzun ? " is-duo" : "")}>
      {ex.bolum.length > 1 ? <div className="dn-parts" role="tablist">{ex.bolum.map((x, k) => <button key={k} role="tab" aria-selected={k === i} className={k === i ? "is-on" : ""} onClick={() => setI(k)}>{sekme(x)}</button>)}</div> : null}
      {uzun ? <div className="af-seg dn-duo">{[["metin", "dn.passage"], ["soru", "dn.questions"]].map(([k, l]) => <button key={k} className={"af-seg-btn" + (dilim === k ? " is-on" : "")} aria-pressed={dilim === k} onClick={() => { setDilim(k); window.scrollTo(0, 0); }}>{t(lang, l)}</button>)}</div> : null}
      {uzun ? <article tabIndex={0} className={"dn-p en" + (dilim === "metin" ? " is-on" : "")}><h2>{b.baslik}</h2>{b.p.map(([h, x], k) => <p key={k}>{h ? <b className="af-para-tag">{h}</b> : null}{harita ? kanitHarita(x, harita) : x}</p>)}</article> : null}
      <div className={"dn-qs" + (!uzun || dilim === "soru" ? " is-on" : "")}>
        {b.ses ? <Oynatici key={i} ses={b.ses} kim={b.kim} ad={b.baslik} tek={tek} goster={bak} sabit={!bak} /> : null}
        {b.g.map((g, gi) => { const ilk = no; no += g.s.length; return (
          <section key={i + ":" + gi} className="dn-qg"><p className="dn-yi"><b>{t(lang, g.s.length > 1 ? "dn.range" : "dn.rangeOne", { a: ilk + 1, b: ilk + g.s.length })}</b> {g.y}</p>{lang === "tr" ? <p className="fine">{g.yt}</p> : null}
            {b.kisa && gi === 0 ? <div className="dn-not en">{b.p.map(([, x], k) => <p key={k}>{x}</p>)}</div> : null}
            {g.ses ? <Oynatici ses={g.ses} kim={g.kim} ad={g.ad} tek={tek} goster={bak} /> : null}
            {g.sec ? <ul className="af-headlist">{g.sec.map((s) => <li key={s} className="af-headopt">{s}</li>)}</ul> : null}
            {g.tur === "harf" ? <Harfler g={g} no={ilk} ans={ans} set={set} bak={bak} lang={lang} /> : g.s.map((q0, qi) => { const k = ilk + qi, v = ans[k], q = { ...q0, tur: g.tur, sec: g.sec }, ok = bak && isRight(q, v); return (
              <div key={k} className={"dn-q" + (bak ? (ok ? " is-ok" : " is-no") : "")}>
                <div className={"dn-qm" + (q.ses ? " is-ses" : "")}><b className="dn-qn">{k + 1}</b>{q.ses ? <Oynatici ses={q.ses} tek={tek} goster={bak} mini /> : null}{q.q ? <p className="en">{g.tur === "fill" ? q.q.split("____").flatMap((x, j) => (j ? [<input key="i" className="dn-f" value={v || ""} disabled={bak} onChange={(e) => set(k, e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-label={t(lang, "dn.answer", { n: k + 1 })} />, x] : [x])) : q.q}</p> : null}</div>
                {TF[g.tur] ? <div className="af-tf-opts">{TF[g.tur].map(([a, l]) => <button key={a} className={"af-tfbtn" + (v === a ? " is-sel" : "") + (bak && a === q.a ? " af-tfbtn-correct" : "")} disabled={bak} aria-pressed={v === a} onClick={() => set(k, v === a ? null : a)}>{l}</button>)}</div>
                  : g.tur === "mcq" ? <div className="af-mcq-opts">{q.o.map((o, j) => <button key={j} className={"af-mcq-opt" + (bak ? (j === q.a ? " is-correct" : j === v ? " is-wrong" : " is-dim") : j === v ? " is-sel" : "")} disabled={bak} aria-pressed={j === v} onClick={() => set(k, j === v ? null : j)}><span className="af-mcq-key">{"ABCD"[j]}</span><span>{o}</span></button>)}</div>
                    : g.tur === "match" ? <select className="af-select" value={v == null ? "" : v} disabled={bak} onChange={(e) => set(k, e.target.value === "" ? null : +e.target.value)} aria-label={t(lang, "dn.answer", { n: k + 1 })}><option value="">{t(lang, "dn.choose")}</option>{g.sec.map((s, j) => <option key={j} value={j}>{s}</option>)}</select>
                      : g.tur === "dizi" ? <Dizi q={q} v={v} set={(x) => set(k, x)} bak={bak} ok={ok} lang={lang} /> : null}
                {bak ? <Neden id={id} q={{ ...q, no: k }} v={v} go={go} store={store} dogru={ok ? null : dogruMetin(q)} sade={ok}>{ok || uzun ? null : <Kanit ex={ex} q={qs[k]} />}</Neden> : null}
              </div>); })}
          </section>); })}
        <div className="dn-nav">{kip === "calisma" && !ac[i] ? <button className="af-ghost" onClick={() => setAc({ ...ac, [i]: true })}>{t(lang, "dn.checkPart")}</button> : null}{i + 1 < ex.bolum.length ? <button className="af-q-next" onClick={() => setI(i + 1)}>{sekme(ex.bolum[i + 1])} <ArrowRight size={17} /></button> : null}</div>
      </div>
    </div>
  );
}
const dogruMetin = (q) => ({ fill: () => q.a[0], harf: () => q.on + q.a, dizi: () => q.a[0], mcq: () => "ABCDE"[q.a] + ") " + q.o[q.a], match: () => q.sec[q.a] }[q.tur] || (() => ({ T: "TRUE", F: "FALSE", NG: "NOT GIVEN", Y: "YES", N: "NO" }[q.a])))();
const verilen = (q, v) => (q.tur === "fill" ? v : q.tur === "harf" ? q.on + v : q.tur === "dizi" ? diziMetin(q, v) : dogruMetin({ ...q, a: v }));

/* harf tamamlama: her kelimenin ilk yarısı verilir; kutu dolunca sıradakine geçer */
export function Harfler({ g, no, ans, set, bak, lang }) {
  const kap = useRef(null);
  const git = (k, y) => { const l = [...kap.current.querySelectorAll("input")], i = l.findIndex((x) => x.dataset.k === String(k)); if (l[i + y]) l[i + y].focus(); };
  return (
    <>
      <p className="en dn-harf" ref={kap}>{g.m.split(/\{(\d+)\}/).map((x, i) => {
        if (i % 2 === 0) return x;
        const q = { ...g.s[+x], tur: "harf" }, k = no + +x, v = ans[k] || "", ok = isRight(q, v);
        return <span key={i} className={"hf" + (bak ? (ok ? " is-ok" : " is-no") : "")}>{q.on}{bak ? <b>{q.a}</b> : <input data-k={k} value={v} maxLength={q.a.length} placeholder={"_".repeat(q.a.length)} style={{ width: q.a.length * 0.74 + 0.5 + "em" }} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} lang="en" aria-label={t(lang, "dn.harfA", { n: k + 1, w: q.on, h: q.a.length })}
          onChange={(e) => { const y = e.target.value.replace(/[^A-Za-z]/g, "").slice(0, q.a.length); set(k, y); if (y.length === q.a.length && y.length > v.length) git(k, 1); }} onKeyDown={(e) => { if (e.key === "Backspace" && !v) { e.preventDefault(); git(k, -1); } }} />}</span>;
      })}</p>
      {bak ? <ul className="hf-l">{g.s.map((q, i) => { const v = ans[no + i] || "", ok = isRight({ ...q, tur: "harf" }, v); return <li key={i} className={ok ? "is-ok" : "is-no"}>{ok ? <Check size={15} /> : <X size={15} />}<span><span className="en">{q.e.split(": ")[0]}</span> {pick(lang, q.e, q.n || q.e).split(": ").slice(1).join(": ")}{!ok && v ? <small>{t(lang, "dn.yours")} <span className="en">{q.on + v}</span></small> : null}</span></li>; })}</ul> : null}
    </>
  );
}
/* cümle dizme: kelimelere sırayla dokun, geri almak için yeniden dokun */
function Dizi({ q, v, set, bak, ok, lang }) {
  const sec = Array.isArray(v) ? v : [];
  return (
    <>
      <div className={"af-build" + (bak && ok ? " af-build-solved" : "")} aria-live="polite">{sec.length ? sec.map((i) => <button key={i} className="af-chip" disabled={bak} onClick={() => set(sec.filter((x) => x !== i))}>{q.o[i]}</button>) : <span className="af-build-empty">{t(lang, "cm.tapWords")}</span>}</div>
      {!bak ? <div className="af-pool">{q.o.map((x, i) => (sec.includes(i) ? null : <button key={i} className="af-chip af-chip-pool" onClick={() => set([...sec, i])}>{x}</button>))}</div> : null}
    </>
  );
}

/* ---------- sonuç ---------- */
function Result({ id, store, ex, r, qs, ans, onBack, go }) {
  const lang = useLang(), [suz, setSuz] = useState("yanlis"), dz = ex.sinav === "YDS" ? ydsDuzey(r.puan) : null, bant = ex.tur ? ieltsBant(ex.tur, r.d) : null, vir = (x) => String(x).replace(".", lang === "tr" ? "," : ".");
  const liste = qs.filter((q) => { const v = ans[q.no], bos = bosMu(v); return suz === "hepsi" ? true : suz === "bos" ? bos : !bos && !isRight(q, v); });
  const ad = ex.s ? ex.b.map((b) => pick(lang, b.ad, b.en)) : ex.bolum.map((b) => (b.ad === b.baslik || ex.sinav === "TOEFL" ? b.ad : b.ad + ": " + b.baslik));
  return (
    <div className="dn-res"><div className="hero"><div className="dn-rh">
      <button className="rd-ic dn-x" onClick={onBack} aria-label={t(lang, "dn.back")}><X size={22} /></button>
      <p>{adi(ex, lang)}</p>
      <h1>{ex.puan ? <><b>{vir(r.puan)}</b><span>{ex.sinav !== "YDS" ? t(lang, "dn.outOf100") : dz ? t(lang, "dn.level", { l: dz }) : t(lang, "dn.below")}</span></> : <><b>{r.d}<i>/{r.n}</i></b><span>{ex.sinav !== "IELTS" ? t(lang, "dn.pct", { p: Math.round((100 * r.d) / r.n) }) : bant ? t(lang, "dn.band", { b: bant[1], n: bant[0] }) : t(lang, "dn.bandLow")}</span></>}</h1>
      <ul><li><b>{r.d}</b> {t(lang, "dn.r")}</li><li><b>{r.y}</b> {t(lang, "dn.w")}</li><li><b>{r.bos}</b> {t(lang, "dn.b")}</li><li><b>{Math.max(1, Math.round(r.sn / 60))}</b> {t(lang, "dn.m")}</li></ul>
    </div></div>
      <div className="home-in">
        {r.kip === "calisma" || r.kacinci > 1 ? <p className="dn-uy">{t(lang, r.kip === "calisma" ? "dn.resPractice" : "dn.resAgain", { n: r.kacinci })}</p> : null}
        <p className="fine">{t(lang, "dn.note" + (ex.sinav || "YDS"))}</p>
        <section className="dn-g"><h2>{t(lang, "dn.sections")}</h2><div className="af-report-list">{r.bol.map((b, k) => <div key={k} className="af-report-row"><span>{ad[k]}</span><span className="af-report-acc"><b>{b.d}/{b.n}</b></span><span className="bar"><i style={{ width: (100 * b.d) / b.n + "%" }} /></span></div>)}</div></section>
        <section className="dn-g"><h2>{t(lang, "dn.review")}</h2>
          <div className="af-seg">{[["yanlis", r.y], ["bos", r.bos], ["hepsi", r.n]].map(([k, n]) => <button key={k} className={"af-seg-btn" + (suz === k ? " is-on" : "")} aria-pressed={suz === k} onClick={() => setSuz(k)}>{t(lang, "dn.f_" + k)} ({n})</button>)}</div>
          {liste.length ? liste.map((q0) => { const q = q0.q || !q0.ses ? q0 : { ...q0, q: q0.ses[0][1] }, v = ans[q.no], bos = bosMu(v); return (
            <details key={q.no} className="sx-take"><summary><span className="af-mock-rev-n">{q.no + 1}</span><span className="sx-take-q">{parcaBosluk(q.q) ? t(lang, "dn.gap", { n: parcaBosluk(q.q) }) : bosluk(q.q.length > 150 ? q.q.slice(0, 150) + "…" : q.q)}</span></summary>
              {q.p ? <Metin ps={ex.m[q.p]} n={parcaBosluk(q.q) || null} k={q.k} /> : q.q.length > 150 ? <p className="en dn-full">{bosluk(q.q)}</p> : null}
              <p className="dn-a"><b>{t(lang, "dn.correct")}</b> <span className="en">{dogruMetin(q)}</span></p>{!bos && !isRight(q, v) ? <p className="dn-a is-no"><b>{t(lang, "dn.yours")}</b> <span className="en">{verilen(q, v)}</span></p> : null}
              <Neden id={id} q={q} v={v} go={go} store={store}>{ex.bolum ? <Kanit ex={ex} q={q} /> : null}</Neden></details>); }) : <p className="lead">{t(lang, "dn.noneHere")}</p>}
        </section>
        <div className="af-result-row is-left"><button className="af-q-next" onClick={onBack}>{t(lang, "dn.back")}</button>{r.y && (ex.s || /reading/.test(ex.tur)) ? <button className="af-ghost" onClick={() => go("defter", {})}>{t(lang, "dn.toNotebook")}</button> : null}</div>
      </div></div>
  );
}
