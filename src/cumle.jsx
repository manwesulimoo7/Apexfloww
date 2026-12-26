/* ============================================================
   APEXFLOW :: CÜMLE ANTRENMANI — çevirili cümle bankası
   Beş çalışma: dinle yaz, cümleyi kur, boşluğu doldur, doğru çeviriyi bul,
   harfleri tamamla (kitaplardan alınan parçalarla, yeni TOEFL'daki görev).
   Sıra düzey başına saklanır; banka bitmeden aynı cümle yeniden gelmez.
============================================================ */
import React, { useState, useEffect } from "react";
import { Volume2, Headphones, Hammer, PencilLine, Languages, Check, ArrowRight, Snail, X, SpellCheck, BookOpen } from "lucide-react";
import { LEVELS } from "./catalog.js";
import { speak, stopSpeak, primeVoice, speechSupported } from "./lib.js";
import { alignRepeat } from "./speech.js";
import { useLang, t } from "./i18n.js";
import { load, loadLibrary, loadSentences, findAll, dictNow, loadDict } from "./kaynak.js";
import { makeGap, makeTr, chipsOf, shuffle, harfKur } from "./soru.js";
import { isRight } from "./sinav.js";
import { Harfler } from "./deneme.jsx";
import { Dots } from "./cini.jsx";
import { ModuleBar, lvCls } from "./modules.jsx";
import { useLoad, Loading, WordSheet, useKapat } from "./kelime.jsx";

export const KIPLER = [["dikte", Headphones], ["kur", Hammer], ["bosluk", PencilLine], ["ceviri", Languages], ["harf", SpellCheck]];
export const parcaDuzeyi = (lv) => ({ B2: "B2", C1: "C1", C2: "C1" }[lv] || "B1");
const N = 10, DOSYA = 1000;
const sayi = (n, lang) => n.toLocaleString(lang === "en" ? "en-GB" : "tr-TR");

export function SentenceRoom({ store, award, go, onBack, ctx }) {
  const lang = useLang(), { state } = store;
  const [lv, setLv] = useState(state.level || "A1"), [kip, setKip] = useState((ctx && ctx.kip) || "dikte"), [run, setRun] = useState(null);
  const dizin = useLoad(() => load("cumle/dizin.json"), []), parca = useLoad(() => load("parca/dizin.json").catch(() => null), []);
  const c = state.cumle || { at: {}, n: 0, ok: 0 };
  const kapa = useKapat(!!run, () => setRun(null));
  const plv = parcaDuzeyi(lv), harfte = kip === "harf", pn = parca.v ? parca.v.n[plv] : 0, pat = (c.at || {})["h:" + plv] || 0;
  const basla = () => { if (harfte) { setRun({ kip, lv: plv, start: pat % pn, key: Date.now() }); return; } const n = dizin.v.n[lv]; primeVoice(); setRun({ lv, kip, start: ((c.at || {})[lv] || 0) % n, n, key: Date.now() }); };
  if (run && run.kip === "harf") return <HarfTuru key={run.key} {...run} store={store} award={award} go={go} onBack={kapa} onMore={basla} />;
  if (run) return <Session key={run.key} {...run} store={store} award={award} go={go} onBack={kapa} onMore={basla} />;
  const top = dizin.v ? Object.values(dizin.v.n).reduce((a, b) => a + b, 0) : 0, at = (c.at || {})[lv] || 0;
  return (
    <>
      <ModuleBar title={t(lang, "cm.title")} sub={top ? t(lang, "cm.sub", { n: sayi(top, lang) }) : null} onBack={onBack} />
      {!dizin.v ? <Loading err={dizin.err} retry={dizin.retry} /> : (
        <div className="sx-ready">
          <div><span className="sx-cap">{t(lang, "cm.level")}</span><div className="lvs">{LEVELS.map((l) => <button key={l.id} className={"lvb " + lvCls(l.id) + (lv === l.id ? " is-on" : "")} aria-pressed={lv === l.id} aria-label={l.id} onClick={() => setLv(l.id)}><span>{l.id}</span></button>)}</div>
            <p className="fine">{harfte ? (pn ? t(lang, "cm.atH", { a: sayi(Math.min(pat, pn), lang), n: sayi(pn, lang), lv: plv }) : "") : t(lang, "cm.at", { a: sayi(Math.min(at, dizin.v.n[lv]), lang), n: sayi(dizin.v.n[lv], lang), lv })}</p></div>
          <div><span className="sx-cap">{t(lang, "cm.mode")}</span>
            <div className="sx-modes" style={{ marginTop: 0 }}>{KIPLER.map(([k, Icon]) => <button key={k} className={"sx-mode cm-k" + (kip === k ? " is-on" : "")} aria-pressed={kip === k} onClick={() => setKip(k)}><Icon /><span className="sx-mode-t"><b>{t(lang, "cm." + k)}</b><small>{t(lang, "cm." + k + "S")}</small></span>{kip === k ? <Check size={18} style={{ background: "none", padding: 0, width: 20, height: 20, color: "var(--act-txt)" }} /> : null}</button>)}</div></div>
          {kip === "dikte" && !speechSupported() ? <p className="sx-warn">{t(lang, "cm.noVoice")}</p> : null}
          <button className="af-q-next sx-go" disabled={harfte && !pn} onClick={basla}>{harfte ? t(lang, "cm.goH") : t(lang, "cm.go", { n: N })} <ArrowRight size={18} /></button>
          {c.n ? <p className="fine">{t(lang, "cm.total", { n: sayi(c.n, lang), p: Math.round((100 * c.ok) / c.n) })}</p> : null}
        </div>
      )}
      <p className="fine kt-src">{t(lang, "cm.source")}</p>
    </>
  );
}

function Session({ lv, kip, start, n, store, award, go, onBack, onMore }) {
  const lang = useLang();
  const veri = useLoad(async () => {
    const d = await loadDict().catch(() => null), f0 = Math.floor(start / DOSYA), a = await loadSentences(lv, f0);
    let set = a.slice(start % DOSYA, (start % DOSYA) + N).map((_, k) => [a, (start % DOSYA) + k]);
    if (set.length < N) { const b = await loadSentences(lv, (f0 + 1) * DOSYA >= n ? 0 : f0 + 1); set = [...set, ...b.slice(0, N - set.length).map((_, k) => [b, k])]; }
    return set.map(([l, i]) => { const [en, tr] = l[i], x = { en, tr }; if (kip === "bosluk") { x.g = makeGap(en, l, d); if (!x.g) { x.k = "ceviri"; x.o = makeTr(i, l); } } if (kip === "ceviri") x.o = makeTr(i, l); if (kip === "kur") { const c = chipsOf(en); x.chips = shuffle(c.map((w, j) => ({ w, j }))); x.dogru = c; } return x; });
  }, []);
  const [i, setI] = useState(0), [hist, setHist] = useState([]), [bitti, setBitti] = useState(false), [soz, setSoz] = useState(null);
  const ok = hist.filter(Boolean).length;
  const cevap = (dogru, it) => {
    setHist((h) => [...h, dogru]); award(kip === "dikte" || kip === "kur" ? 14 : 9, dogru); store.recordStat("cumle", dogru); store.addSentences(lv, 1, 1, dogru ? 1 : 0);
    if (!dogru && it.o) store.logMiss({ k: "c:" + it.en, q: it.en, o: it.o.opts, a: it.o.ans, e: "", s: "cumle" });
    if (!dogru && it.g) store.logMiss({ k: "g:" + it.en, q: it.g.once + "____" + it.g.sonra, o: it.g.opts, a: it.g.ans, e: it.tr, s: "cumle" });
  };
  useEffect(() => () => stopSpeak(), []);
  const bas = <ModuleBar title={t(lang, "cm." + kip)} sub={lv} onBack={onBack} right={<span className="af-modbar-count">{Math.min(i + 1, N)}/{N}</span>} />;
  if (!veri.v) return <>{bas}<Loading err={veri.err} retry={veri.retry} /></>;
  if (bitti) return (
    <>{bas}<div className="af-result"><div className="af-result-cap">{t(lang, "cm.done")}</div><div className="af-result-lv">{ok}/{veri.v.length}</div><p className="af-result-blurb">{t(lang, ok === veri.v.length ? "cm.perfect" : "cm.doneNote")}</p>
      <div className="af-result-row"><button className="af-q-next" onClick={onMore}>{t(lang, "cm.again")}</button><button className="af-ghost" onClick={onBack}>{t(lang, "cm.other")}</button></div></div></>
  );
  const it = veri.v[i], T = { dikte: Dikte, kur: Kur, bosluk: Secmeli, ceviri: Secmeli }[it.k || kip];
  const dokun = (w) => { const d = dictNow(); if (d) setSoz({ w, list: findAll(d, w) }); };
  return (
    <>{bas}
      <div className="q-top"><Dots n={veri.v.length} at={i} hist={hist} /></div>
      <T key={i} it={it} kip={it.k || kip} lang={lang} onAnswer={(d) => cevap(d, it)} onWord={dokun} onNext={() => { stopSpeak(); if (i + 1 < veri.v.length) setI(i + 1); else setBitti(true); }} last={i + 1 >= veri.v.length} />
      {soz ? <WordSheet word={soz.w} list={soz.list} store={store} go={go} ctx={{ ex: it.en }} onClose={() => setSoz(null)} /> : null}
    </>
  );
}
/* harfleri tamamla: kitaptan bir parça, on eksik kelime */
function HarfTuru({ lv, start, store, award, go, onBack, onMore }) {
  const lang = useLang(), [ans, setAns] = useState({}), [bak, setBak] = useState(false);
  const v = useLoad(async () => {
    const [l, d, lib] = await Promise.all([load(`parca/${lv}-${Math.floor(start / 100)}.json`), loadDict().catch(() => null), loadLibrary().catch(() => [])]);
    const [id, b, p, metin] = l[start % 100] || l[0]; return { g: harfKur(metin, d) || harfKur(metin, null), id, b, p, kitap: lib.find((x) => x.id === id) };
  }, []);
  const bas = <ModuleBar title={t(lang, "cm.harf")} sub={lv} onBack={onBack} />;
  if (!v.v) return <>{bas}<Loading err={v.err} retry={v.retry} /></>;
  const { g, id, b, p, kitap } = v.v, dogru = g.s.map((q, i) => isRight({ ...q, tur: "harf" }, ans[i])), n = dogru.filter(Boolean).length;
  const kontrol = () => { setBak(true); dogru.forEach((ok) => { award(5, ok); store.recordStat("cumle", ok); }); store.addSentences("h:" + lv, 1, g.s.length, n); window.scrollTo(0, 0); };
  return (
    <>{bas}
      {bak ? <p className="cm-s"><b>{t(lang, "cm.harfN", { d: n, n: g.s.length })}</b></p> : <p className="lead">{t(lang, "cm.harfHow")}</p>}
      <Harfler g={g} no={0} ans={ans} set={(k, x) => setAns((a) => ({ ...a, [k]: x }))} bak={bak} lang={lang} />
      {!bak ? <button className="af-q-next" disabled={!Object.values(ans).some(Boolean)} onClick={kontrol}>{t(lang, "common.check")} <Check size={16} /></button>
        : <div className="af-result-row is-left"><button className="af-q-next" autoFocus onClick={onMore}>{t(lang, "cm.harfNext")} <ArrowRight size={16} /></button>{kitap ? <button className="af-ghost" onClick={() => go("kitaplik", { kitap: id, b, p })}><BookOpen size={16} /> {t(lang, "cm.harfBook", { b: lang === "en" ? kitap.ad : kitap.tr })}</button> : null}</div>}
    </>
  );
}
const Kelimeler = ({ text, onWord }) => <>{text.split(/([A-Za-z]+(?:['’][A-Za-z]+)*)/).map((x, i) => (i % 2 ? <button key={i} className="cm-w" onClick={() => onWord(x)}>{x}</button> : x))}</>;
const Sonra = ({ lang, last, onNext }) => <button className="af-q-next" autoFocus onClick={onNext}>{last ? t(lang, "common.finish") : t(lang, "common.continue")} <ArrowRight size={16} /></button>;

/* it: { en, tr, aks, ses } — aks ve ses dinleme parçasından gelen cümlelerde konuşanın sesini korur */
export function Dikte({ it, lang, onAnswer, onNext, onWord, last }) {
  const [v, setV] = useState(""), [r, setR] = useState(null), [kez, setKez] = useState(0);
  const cal = (rate) => { setKez((k) => k + 1); speak(it.en, { rate, lang: it.aks || "en-US", voice: it.ses }); };
  useEffect(() => { const id = setTimeout(() => cal(0.9), 350); return () => clearTimeout(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const bak = () => { if (!v.trim() || r) return; stopSpeak(); const a = alignRepeat(it.en, v), d = a.acc >= 0.9 && a.ops.filter((o) => o.t === "ins").length <= 1; setR({ ...a, d }); onAnswer(d); };
  return (
    <div>
      <div className="cm-play"><button className="af-play-btn" onClick={() => cal(0.9)} aria-label={t(lang, "sz.listen")}><Volume2 size={26} /></button><button className="af-ghost" onClick={() => cal(0.6)}><Snail size={18} /> {t(lang, "cm.slow")}</button></div>
      <textarea className="af-write-area cm-in" rows={3} value={v} onChange={(e) => setV(e.target.value)} disabled={!!r} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={t(lang, "cm.type")} aria-label={t(lang, "cm.type")} lang="en" onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); bak(); } }} />
      {!r ? <button className="af-q-next" disabled={!v.trim()} onClick={bak}>{t(lang, "common.check")} <Check size={16} /></button> : (
        <>
          <div className={"cm-r" + (r.d ? " is-ok" : "")}>
            <p className="cm-s"><b>{r.d ? t(lang, "cm.right") : t(lang, "cm.near", { p: Math.round(r.acc * 100) })}</b></p>
            {r.acc < 0.5 ? <><p className="sx-line-t"><Kelimeler text={it.en} onWord={onWord} /></p><p className="cm-you">{t(lang, "cm.you")} <span className="en">{v.trim()}</span></p></> : <p className="sx-line-t">{r.ops.map((o, k) => (o.t === "ok" ? <button key={k} className="cm-w" onClick={() => onWord(o.w)}>{o.w}</button> : o.t === "sub" ? <span key={k} className="is-sub"><s>{o.got}</s> <b>{o.w}</b></span> : o.t === "del" ? <span key={k} className="is-del">{o.w}</span> : <s key={k}>{o.got}</s>)).flatMap((x, k) => [x, <React.Fragment key={"b" + k}> </React.Fragment>])}</p>}
            {it.tr ? <p className="cm-tr">{it.tr}</p> : null}
          </div>
          <Sonra lang={lang} last={last} onNext={onNext} />
        </>
      )}
    </div>
  );
}
function Kur({ it, lang, onAnswer, onNext, onWord, last }) {
  const [sec, setSec] = useState([]), [r, setR] = useState(null);
  const kalan = it.chips.filter((c) => !sec.includes(c));
  const bak = () => { const d = sec.map((c) => c.w).join(" ") === it.dogru.join(" "); setR(d ? "ok" : "no"); onAnswer(d); if (d) speak(it.en); };
  return (
    <div>
      <p className="af-q-text cm-q">{it.tr}</p>
      <div className={"af-build" + (r === "ok" ? " af-build-solved" : "")} aria-live="polite">{sec.length ? sec.map((c) => <button key={c.j} className="af-chip" disabled={!!r} onClick={() => setSec(sec.filter((x) => x !== c))}>{c.w}</button>) : <span className="af-build-empty">{t(lang, "cm.tapWords")}</span>}</div>
      {!r ? <><div className="af-pool">{kalan.map((c) => <button key={c.j} className="af-chip af-chip-pool" onClick={() => setSec([...sec, c])}>{c.w}</button>)}</div>
        <button className="af-q-next" disabled={kalan.length > 0} onClick={bak}>{t(lang, "common.check")} <Check size={16} /></button></> : (
        <><div className={"cm-r" + (r === "ok" ? " is-ok" : "")}><p className="cm-s"><b>{t(lang, r === "ok" ? "cm.right" : "cm.rightIs")}</b></p><p className="sx-line-t"><Kelimeler text={it.en} onWord={onWord} /></p></div><Sonra lang={lang} last={last} onNext={onNext} /></>
      )}
    </div>
  );
}
function Secmeli({ it, kip, lang, onAnswer, onNext, onWord, last }) {
  const s = kip === "bosluk" ? it.g : it.o, [sel, setSel] = useState(null), [r, setR] = useState(false);
  const bak = () => { setR(true); onAnswer(sel === s.ans); if (kip === "bosluk") speak(it.en); };
  return (
    <div>
      <p className="af-q-text">{kip === "bosluk" ? (r ? <Kelimeler text={it.en} onWord={onWord} /> : <>{s.once}<span className="af-cz-gap is-now">____</span>{s.sonra}</>) : r ? <Kelimeler text={it.en} onWord={onWord} /> : it.en}</p>
      {kip === "bosluk" ? <p className="cm-tr cm-up">{it.tr}</p> : null}
      <div className="af-mcq-opts">{s.opts.map((o, i) => <button key={i} className={"af-mcq-opt" + (r ? (i === s.ans ? " is-correct" : i === sel ? " is-wrong" : " is-dim") : i === sel ? " is-sel" : "") + (kip === "ceviri" ? " is-tr" : "")} disabled={r} onClick={() => setSel(i)}><span className="af-mcq-key">{String.fromCharCode(65 + i)}</span><span>{o}</span>{r && i === s.ans ? <Check size={15} className="af-mcq-ic" /> : r && i === sel ? <X size={15} className="af-mcq-ic" /> : null}</button>)}</div>
      {!r ? <button className="af-q-next" disabled={sel === null} onClick={bak}>{t(lang, "common.check")} <Check size={16} /></button> : <Sonra lang={lang} last={last} onNext={onNext} />}
    </div>
  );
}
