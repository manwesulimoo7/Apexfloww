/* ============================================================
   APEXFLOW :: KİTAPLIK — raf, kitap sayfası, okuyucu
   Kelimeye dokun: anlamı çekmecede açılır. Ses: varsa LibriVox gönüllüsünün
   kaydı, yoksa cihazın sesi. Kaldığın paragraf ve biten bölümler saklanır.
============================================================ */
import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from "react";
import { Play, Pause, Headphones, Check, ChevronRight, ArrowRight, ALargeSmall, RotateCcw, RotateCw, Languages, Search, Plus, X, Clock, Glasses, SkipForward, SkipBack } from "lucide-react";
import { VOCAB, lvIndex } from "./catalog.js";
import { speak, stopSpeak, cardOf, speechSupported } from "./lib.js";
import { useLang, t, pick } from "./i18n.js";
import { loadLibrary, loadBook, findAll, findPhrase, tireli, wordAt, hardSpans, chapterWords, WORD_RE } from "./kaynak.js";
import { ModuleBar, MCQRunner, shuffle, lvCls } from "./modules.jsx";
import { Cover } from "./kapak.jsx";
import { vocabOf } from "./soru.js";
import { useDict, useLoad, Loading, WordSheet, Say, inDeck, levelIdx } from "./kelime.jsx";

export const RAFLAR = [
  ["basla", "Buradan başla", "Start here"], ["ilk", "Kısa ve kolay", "Short and easy"], ["masal", "Masallar", "Tales"], ["tek", "Tek oturuşta biter", "Finish in one sitting"],
  ["polisiye", "Polisiye", "Detective stories"], ["korku", "Korku ve gotik", "Horror and gothic"], ["bilim", "Bilimkurgu", "Science fiction"], ["macera", "Macera", "Adventure"],
  ["klasik", "Büyük romanlar", "Great novels"], ["sinav", "Sınav havasında", "Exam-like reading"],
];
const WPM = 150;                                                     // yabancı dilde okuma hızı için temkinli bir varsayım
const say = (n, lang) => n.toLocaleString(lang === "en" ? "en-GB" : "tr-TR");
export const progressOf = (state, id) => (state.kitap && state.kitap[id]) || null;
export function bookPct(state, b) {
  const p = progressOf(state, b.id); if (!p) return 0;
  const biten = new Set(p.ok || []), top = b.b.reduce((a, x) => a + x[1], 0) || 1;
  return Math.round((b.b.reduce((a, x, i) => a + (biten.has(i) ? x[1] : 0), 0) / top) * 100);
}
export const bolumAdi = (b, i, lang) => (b.b[i] && (b.b[i][0] || b.b[i].h)) || t(lang, "kt.ch", { n: i + 1 });
const sure = (s, lang) => (s >= 3600 ? t(lang, "kt.hm", { h: Math.floor(s / 3600), m: Math.round((s % 3600) / 60) }) : t(lang, "kt.min", { n: Math.max(1, Math.round(s / 60)) }));

/* rafta bir kitap */
export function BookTile({ b, state, go }) {
  const lang = useLang(), pct = bookPct(state, b);
  return (
    <button className="bk" onClick={() => go("kitaplik", { kitap: b.id })} aria-label={`${b.ad}, ${b.yazar}, ${b.lv}`}>
      <Cover b={b} pct={pct} />
      <span className="bk-t"><b>{lang === "en" ? (b.ye || b.yazar).split(",")[0] : b.tr}</b><small><i className={"lvpip " + lvCls(b.lv)} />{b.lv}{b.sn ? <><Headphones size={13} /> {sure(b.sn, lang)}</> : <>, {sure((b.n / WPM) * 60, lang)}</>}</small></span>
    </button>
  );
}

export function LibraryRoom({ store, ctx, go, onBack, award }) {
  const lib = useLoad(loadLibrary, []);
  const lang = useLang();
  if (!lib.v) return <><ModuleBar title={t(lang, "kt.title")} onBack={onBack} /><Loading err={lib.err} retry={lib.retry}>{t(lang, "kt.loading")}</Loading></>;
  const b = ctx.kitap && lib.v.find((x) => x.id === ctx.kitap);
  if (b && ctx.b != null) return <Reader key={b.id + ":" + ctx.b} b={b} bi={Math.min(ctx.b, b.b.length - 1)} at={ctx.p} store={store} go={go} onBack={onBack} award={award} />;
  if (b) return <BookPage key={b.id} b={b} store={store} go={go} onBack={onBack} />;
  return <Shelves lib={lib.v} store={store} go={go} onBack={onBack} />;
}

function Shelves({ lib, store, go, onBack }) {
  const lang = useLang(), { state } = store;
  const [q, setQ] = useState(""), [lv, setLv] = useState(""), [ses, setSes] = useState(false);
  const son = useMemo(() => lib.filter((b) => progressOf(state, b.id) && bookPct(state, b) < 100).sort((a, b) => (progressOf(state, b.id).t || 0) - (progressOf(state, a.id).t || 0)), [lib, state.kitap]);
  const k = q.trim().toLocaleLowerCase("tr");
  const uygun = (b) => (!lv || b.lv === lv) && (!ses || b.sn) && (!k || (b.ad + " " + b.tr + " " + b.yazar).toLocaleLowerCase("tr").includes(k));
  const suz = lib.filter(uygun), filtre = !!(k || lv || ses);
  const top = { k: lib.length, b: lib.reduce((a, x) => a + x.b.length, 0), h: Math.round(lib.reduce((a, x) => a + (x.sn || 0), 0) / 3600) };
  return (
    <>
      <ModuleBar title={t(lang, "kt.title")} sub={t(lang, "kt.sub", { k: top.k, h: top.h })} onBack={onBack} />
      {son[0] && !filtre ? <Resume b={son[0]} store={store} go={go} /> : null}
      <div className="ara"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(lang, "kt.search")} aria-label={t(lang, "kt.search")} />{q ? <button onClick={() => setQ("")} aria-label={t(lang, "common.clear")}><X size={17} /></button> : null}</div>
      <div className="sx-chips kt-f">
        {["A2", "B1", "B2", "C1"].map((x) => <button key={x} className={"sx-chip" + (lv === x ? " is-on" : "")} aria-pressed={lv === x} onClick={() => setLv(lv === x ? "" : x)}>{x}</button>)}
        <button className={"sx-chip" + (ses ? " is-on" : "")} aria-pressed={ses} onClick={() => setSes(!ses)}><Headphones size={15} /> {t(lang, "kt.voiced")}</button>
      </div>
      {filtre ? (suz.length ? <div className="bk-grid">{suz.map((b) => <BookTile key={b.id} b={b} state={state} go={go} />)}</div> : <p className="lead kt-none">{t(lang, "kt.none")}</p>) : RAFLAR.map(([id, tr, en]) => {
        const l = lib.filter((b) => b.raf === id); if (!l.length) return null;
        return <section key={id} className="raf"><h2>{pick(lang, tr, en)}</h2><div className="raf-s">{l.map((b) => <BookTile key={b.id} b={b} state={state} go={go} />)}</div></section>;
      })}
      <p className="fine kt-src">{t(lang, "kt.source")}</p>
    </>
  );
}

export function Resume({ b, store, go }) {
  const lang = useLang(), p = progressOf(store.state, b.id) || { c: 0 }, pct = bookPct(store.state, b);
  return (
    <button className="devam" onClick={() => go("kitaplik", { kitap: b.id, b: p.c || 0 })}>
      <Cover b={b} />
      <span className="devam-t"><small>{t(lang, "kt.continue")}</small><b className="en">{b.ad}</b><span>{bolumAdi(b, p.c || 0, lang)}</span><span className="bar"><i style={{ width: pct + "%" }} /></span></span>
      <ArrowRight size={20} />
    </button>
  );
}

function BookPage({ b, store, go, onBack }) {
  const lang = useLang(), { state } = store, p = progressOf(state, b.id), li = levelIdx(state), pct = bookPct(state, b);
  const biten = new Set((p && p.ok) || []);
  const kap = b.kap[Math.min(5, li)];
  return (
    <>
      <ModuleBar title={lang === "en" ? b.ad : b.tr} sub={pick(lang, b.yazar, b.ye || b.yazar) + (b.yil ? ", " + b.yil : "")} onBack={onBack} />
      <div className="bp">
        <Cover b={b} pct={pct} className="is-big" />
        <div className="bp-t">
          <p className="lead">{pick(lang, b.tt, b.te)}</p>
          <ul className="bp-f">
            <li><span className={"lvdot is-s " + lvCls(b.lv)}>{b.lv}</span> {t(lang, "kt.cover", { lv: state.level || "A1", p: kap })}</li>
            <li><Clock size={18} /> {t(lang, "kt.size", { n: say(b.n, lang), s: sure((b.n / WPM) * 60, lang) })}</li>
            {b.sn ? <li><Headphones size={18} /> {t(lang, "kt.human", { s: sure(b.sn, lang) })}</li> : null}
            {b.iki ? <li><Languages size={18} /> {t(lang, "kt.bilingual")}</li> : null}
          </ul>
        </div>
        <button className="af-q-next" onClick={() => go("kitaplik", { kitap: b.id, b: p ? p.c || 0 : 0 })}>{p ? t(lang, "kt.resume", { c: bolumAdi(b, p.c || 0, lang) }) : t(lang, "kt.start")} <ArrowRight size={17} /></button>
      </div>
      <h2 className="bp-h">{t(lang, "kt.contents", { n: b.b.length })}</h2>
      <div className="rows">
        {b.b.map((x, i) => (
          <button key={i} className="row bp-row" onClick={() => go("kitaplik", { kitap: b.id, b: i })}>
            <span className="bp-n">{i + 1}</span>
            <span className="row-t"><b className="en">{bolumAdi(b, i, lang)}</b><small>{x[3] && lang === "tr" ? x[3] + ", " : ""}{sure((x[1] / WPM) * 60, lang)}{x[2] ? <>, <Headphones size={13} /> {sure(x[2], lang)}</> : null}</small></span>
            {biten.has(i) ? <span className="row-ok" title={t(lang, "common.done")}><Check size={15} /></span> : <ChevronRight size={18} className="row-go" />}
          </button>
        ))}
      </div>
    </>
  );
}

/* ---------- okuyucu ---------- */
const birlestir = (text, hard, mine, sel) => {   // çakışan işaretleri tek sıraya dök
  const ev = [...hard.map(([a, b]) => [a, b, "h"]), ...mine.map(([a, b]) => [a, b, "m"])].filter(([a]) => !sel || a !== sel[0]);
  if (sel) ev.push([sel[0], sel[1], "s"]);
  ev.sort((x, y) => x[0] - y[0] || (x[2] === "m" ? -1 : 1));
  const out = []; let at = 0;
  for (const [a, b, k] of ev) { if (a < at) continue; if (a > at) out.push(text.slice(at, a)); out.push(<mark key={a} className={"is-" + k}>{text.slice(a, b)}</mark>); at = b; }
  if (at < text.length) out.push(text.slice(at));
  return out;
};
const Para = React.memo(function Para({ text, i, hard, mine, s0, s1, now, tr, openTr, onTr, first }) {
  const lang = useLang();
  if (text.startsWith("# ")) return <h3 data-p={i} className="rd-h">{text.slice(2)}</h3>;
  return (
    <div className={"rd-b" + (now ? " is-now" : "") + (first ? " is-first" : "")} data-p={i}>
      <p className="rd-p" data-t={i}>{hard.length || mine.length || s0 != null ? birlestir(text, hard, mine, s0 != null ? [s0, s1] : null) : text}</p>
      {tr ? (openTr ? <p className="rd-tr" lang="tr">{tr}</p> : <button className="rd-trb" onClick={() => onTr(i)}>{t(lang, "kt.showTr")}</button>) : null}
    </div>
  );
});
const BOS = [];
function caretAt(x, y) {
  if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); return c ? [c.offsetNode, c.offset] : null; }
  if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); return r ? [r.startContainer, r.startOffset] : null; }
  return null;
}
function offsetIn(root, node, off) { let n = 0; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { if (w.currentNode === node) return n + off; n += w.currentNode.nodeValue.length; } return -1; }

function Reader({ b, bi, at, store, go, onBack, award }) {
  const lang = useLang(), { state } = store;
  const kitap = useLoad(() => loadBook(b.id), [b.id]);
  const { d } = useDict();
  const li = levelIdx(state), ay = { fs: 1, lens: true, tr: false, ...(state.settings.okuma || {}) };
  const setAy = (k, v) => store.setSetting("okuma", { ...ay, [k]: v });
  const bol = kitap.v ? kitap.v.b[bi] : null, ps = bol ? bol.p : BOS;
  const [sel, setSel] = useState(null), [aa, setAa] = useState(false), [openTr, setOpenTr] = useState({}), [now, setNow] = useState(-1);
  const kutu = useRef(null);

  // düzeyinin üstündeki kelimeler ve destendeki kelimeler
  const memo = useMemo(() => new Map(), [d]);
  const benim = useMemo(() => { const s = new Set(); for (const v of VOCAB) if (cardOf(state.srs, v)) s.add(v.w.toLowerCase()); return s; }, [state.srs, d]);
  const hards = useMemo(() => (d && ay.lens ? ps.map((p) => hardSpans(d, p, li, memo)) : null), [d, ps, li, ay.lens, memo]);
  const mines = useMemo(() => (d && ay.lens && benim.size ? ps.map((p) => { const o = []; for (const m of p.matchAll(WORD_RE)) { const w = m[0].toLowerCase(); if (w.length > 2 && (benim.has(w) || findAll(d, w).some((e) => e.sure && benim.has(e.w.toLowerCase()) && e.i >= 1))) o.push([m.index, m.index + w.length]); } return o; }) : null), [d, ps, benim, ay.lens]);

  // kaldığın yere dön, okudukça yeri sakla
  const son = useRef(0);
  const kayit = progressOf(state, b.id);
  useLayoutEffect(() => {
    if (!bol) return;
    const p = at != null ? at : kayit && kayit.c === bi ? kayit.p || 0 : 0;
    const el = p > 0 && kutu.current && kutu.current.querySelector(`[data-p="${p}"]`);
    if (el) { el.scrollIntoView({ block: "start" }); window.scrollBy(0, -120); if (at != null) { setNow(p); setTimeout(() => setNow(-1), 2600); } } else window.scrollTo(0, 0);
    son.current = p; store.setBook(b.id, { c: bi, p });
  }, [bol]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pct, setPct] = useState(0);
  useEffect(() => {
    if (!bol) return;
    let bekle = null;
    const bak = () => {
      const h = document.documentElement; setPct(Math.min(100, Math.round((window.scrollY / Math.max(1, h.scrollHeight - h.clientHeight)) * 100)));
      let p = 0; for (const el of kutu.current.querySelectorAll("[data-p]")) { if (el.getBoundingClientRect().bottom > 130) { p = +el.dataset.p; break; } }
      if (p !== son.current) { son.current = p; clearTimeout(bekle); bekle = setTimeout(() => store.setBook(b.id, { c: bi, p }), 900); }
    };
    let raf = 0; const f = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; bak(); }); };
    window.addEventListener("scroll", f, { passive: true });
    return () => { window.removeEventListener("scroll", f); clearTimeout(bekle); cancelAnimationFrame(raf); store.setBook(b.id, { c: bi, p: son.current }); };
  }, [bol]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSpeak(), []);

  const dokun = (e) => {
    const el = e.target.closest("[data-t]"); if (!el || !d) return;
    const g = window.getSelection && window.getSelection(); if (g && String(g).trim().length > 1) return;   // metin seçiyor
    const c = caretAt(e.clientX, e.clientY); if (!c) return;
    const i = +el.dataset.t, off = offsetIn(el, c[0], c[1]); if (off < 0) return;
    const w = wordAt(ps[i], off); if (!w) return;
    const r = document.createRange(); let n = 0, ok = false; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) { const len = tw.currentNode.nodeValue.length; if (w.s >= n && w.s < n + len) { r.setStart(tw.currentNode, w.s - n); r.setEnd(tw.currentNode, Math.min(len, w.e - n)); ok = true; break; } n += len; }
    if (ok && ![...r.getClientRects()].some((q) => e.clientX > q.left - 8 && e.clientX < q.right + 8 && e.clientY > q.top - 6 && e.clientY < q.bottom + 6)) { if (sel) setSel(null); return; }
    stopSpeak();
    const c2 = tireli(d, ps[i], w.s, w.e), parca = findAll(d, w.w);       // "to-day": önce bütünü, sonra dokunulan parçası
    setSel({ i, ...w, ...(c2 || {}), list: c2 ? [...c2.list, ...parca.filter((x) => !c2.list.includes(x))] : parca, phrase: c2 ? null : findPhrase(d, w.words, w.at) });
  };
  const ctx = useMemo(() => (sel ? { ex: sel.sentence, src: b.id } : null), [sel, b.id]);
  const trAc = useCallback((i) => setOpenTr((o) => ({ ...o, [i]: true })), []);
  if (!bol) return <><ModuleBar title={bolumAdi(b, bi, lang)} sub={b.ad} onBack={onBack} /><Loading err={kitap.err} retry={kitap.retry}>{t(lang, "kt.opening", { b: b.ad })}</Loading></>;
  const iki = !!bol.t;
  return (
    <div className={"rd fs" + ay.fs}>
      <div className="rd-top">
        <button className="af-back" onClick={onBack} aria-label={t(lang, "common.back")}><ChevronRight size={22} style={{ transform: "scaleX(-1)" }} /></button>
        <div className="rd-name"><b className="en">{bolumAdi(b, bi, lang)}</b><small>{b.ad}</small></div>
        {iki ? <button className={"rd-ic" + (ay.tr ? " is-on" : "")} aria-pressed={ay.tr} onClick={() => setAy("tr", !ay.tr)} aria-label={t(lang, "kt.allTr")} title={t(lang, "kt.allTr")}><Languages size={20} /></button> : null}
        <button className={"rd-ic" + (aa ? " is-on" : "")} aria-expanded={aa} onClick={() => setAa(!aa)} aria-label={t(lang, "kt.view")} title={t(lang, "kt.view")}><ALargeSmall size={22} /></button>
        <i className="rd-pct" style={{ width: pct + "%" }} />
      </div>
      {aa ? (
        <div className="rd-aa">
          <div className="sx-row"><span>{t(lang, "kt.fs")}</span><div className="af-seg">{[0, 1, 2, 3].map((n) => <button key={n} className={"af-seg-btn" + (ay.fs === n ? " is-on" : "")} aria-pressed={ay.fs === n} style={{ fontSize: 14 + n * 3 }} onClick={() => setAy("fs", n)}>A</button>)}</div></div>
          <button type="button" role="switch" aria-checked={ay.lens} className={"sx-switch" + (ay.lens ? " is-on" : "")} onClick={() => setAy("lens", !ay.lens)}><span className="sx-switch-t"><b><Glasses size={17} /> {t(lang, "kt.lens")}</b><small>{t(lang, "kt.lensNote", { lv: state.level || "A1" })}</small></span><i /></button>
        </div>
      ) : null}
      <article ref={kutu} className="rd-in" onClick={dokun} lang="en">
        <header className="rd-head"><h1>{bolumAdi(b, bi, lang)}</h1>{bol.ht && lang === "tr" ? <p lang="tr">{bol.ht}</p> : null}{bi === 0 && !kayit ? <p className="rd-tip">{t(lang, "kt.tip")}</p> : null}</header>
        {ps.map((p, i) => <Para key={i} i={i} text={p} first={i === 0} hard={hards ? hards[i] : BOS} mine={mines ? mines[i] : BOS} s0={sel && sel.i === i ? sel.s : null} s1={sel && sel.i === i ? sel.e : null} now={now === i} tr={iki ? bol.t[i] : null} openTr={ay.tr || !!openTr[i]} onTr={trAc} />)}
      </article>
      <ChapterEnd b={b} bi={bi} ps={ps} d={d} store={store} go={go} award={award} not={kitap.v.not} ses={kitap.v.ses} />
      <Voice b={b} kitap={kitap.v} bol={bol} ps={ps} onAt={(i, scroll) => { setNow(i); if (scroll && i >= 0) { const el = kutu.current && kutu.current.querySelector(`[data-p="${i}"]`); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); } }} from={() => son.current} />
      {sel ? <WordSheet word={sel.w} phrase={sel.phrase} list={sel.list} store={store} go={go} ctx={ctx} onClose={() => setSel(null)} /> : null}
    </div>
  );
}

/* ---------- ses: insan kaydı ya da cihaz sesi ---------- */
const mm = (s) => (Number.isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "–");
function Voice({ b, kitap, bol, ps, onAt, from }) {
  const lang = useLang();
  const insan = !!(bol.a && bol.a.length && kitap.ses);
  const [mod, setMod] = useState(insan ? "insan" : "cihaz");
  const [cal, setCal] = useState(false), [hiz, setHiz] = useState(1), [izle, setIzle] = useState(true), [hata, setHata] = useState(false);
  const [pos, setPos] = useState(0), [dur, setDur] = useState(insan ? bol.a[0][1] : 0), [part, setPart] = useState(0), [acik, setAcik] = useState(false);
  const au = useRef(null), pi = useRef(0), canli = useRef({ izle: true, hiz: 1 }); canli.current = { izle, hiz };
  // paragrafların bölüm içindeki payı: kayıtta yaklaşık nerede olduğumuzu bulur
  const pay = useMemo(() => { const w = ps.map((p) => p.split(/\s+/).length); let a = 0; const top = w.reduce((x, y) => x + y, 0) || 1; return w.map((x) => { const v = a / top; a += x; return v; }); }, [ps]);
  const topSn = insan ? bol.a.reduce((a, x) => a + x[1], 0) : 0;
  const yer = (sn) => { const once = bol.a.slice(0, part).reduce((a, x) => a + x[1], 0), ilk = kitap.b[0] === bol ? 24 : 12, k = Math.max(0, (once + sn - ilk) / Math.max(1, topSn - ilk - 6)); let i = 0; while (i + 1 < pay.length && pay[i + 1] <= k) i++; return i; };
  const tek = bol.r && bol.r[1] > bol.r[0];                          // tek kayıt birkaç bölümü birden okuyor: metni izleyemeyiz
  useEffect(() => () => { if (au.current) { au.current.pause(); au.current.src = ""; } stopSpeak(); }, []);
  useEffect(() => { if (au.current) au.current.playbackRate = hiz; }, [hiz, part]);

  const cihaz = (i, sessiz = 0) => {
    let k = i; while (k < ps.length && !ps[k].trim()) k++;
    if (k >= ps.length) { setCal(false); onAt(-1); return; }
    if (!speechSupported() || sessiz > 1) { setCal(false); onAt(-1); setHata("ses"); return; }   // ses motoru yok: metni boşuna kaydırma
    pi.current = k; onAt(k, canli.current.izle); setPos(k);
    const bas = Date.now();
    speak(ps[k].replace(/^# /, ""), { lang: "en-GB", rate: 0.92 * canli.current.hiz, onend: () => cihaz(k + 1, Date.now() - bas < 150 ? sessiz + 1 : 0) });
  };
  const oynat = (sira = part) => {
    if (!au.current) {
      const a = (au.current = new Audio()); a.preload = "none";
      a.ontimeupdate = () => setPos(a.currentTime); a.onloadedmetadata = () => Number.isFinite(a.duration) && setDur(a.duration);
      a.onerror = () => { if (a.src && a.getAttribute("src")) { setHata("kayit"); setCal(false); setMod("cihaz"); } };
      a.onpause = () => setCal(false); a.onplay = () => setCal(true);
    }
    const a = au.current;
    a.onended = () => { if (sira + 1 < bol.a.length) { setPart(sira + 1); setPos(0); oynat(sira + 1); } else { setCal(false); onAt(-1); } };
    const url = kitap.ses.b + bol.a[sira][0];
    if (a.src !== url) { a.src = url; setDur(bol.a[sira][1]); }
    a.playbackRate = canli.current.hiz; a.play().catch(() => { /* onerror zaten yakalar */ });
  };
  useEffect(() => { if (mod === "insan" && cal && !tek) onAt(yer(pos), izle && Math.floor(pos) % 2 === 0); }, [Math.floor(pos)]); // eslint-disable-line react-hooks/exhaustive-deps
  const bas = () => {
    setAcik(true);
    if (cal) { if (mod === "insan") au.current && au.current.pause(); else { stopSpeak(); setCal(false); onAt(-1); } return; }
    if (mod === "insan") oynat(); else { setCal(true); cihaz(from()); }
  };
  const git = (dx) => { if (mod === "insan") { if (au.current) au.current.currentTime = Math.max(0, Math.min((au.current.duration || dur) - 1, au.current.currentTime + dx * 15)); } else { stopSpeak(); setCal(true); cihaz(Math.max(0, pi.current + dx)); } };
  const degis = (m) => { if (m === mod) return; setHata(false); if (au.current) au.current.pause(); stopSpeak(); setCal(false); onAt(-1); setPos(0); setMod(m); };
  return (
    <div className={"vo" + (acik ? " is-open" : "")}>
      {acik ? (
        <div className="vo-more">
          {hata ? <p className="vo-err" role="status">{t(lang, hata === "ses" ? "kt.noVoice" : "kt.voiceFail")}</p> : null}
          {insan ? <div className="af-seg">{[["insan", t(lang, "kt.vHuman")], ["cihaz", t(lang, "kt.vDevice")]].map(([m, l]) => <button key={m} className={"af-seg-btn" + (mod === m ? " is-on" : "")} aria-pressed={mod === m} onClick={() => degis(m)}>{l}</button>)}</div> : null}
          <div className="af-seg">{[0.75, 0.9, 1, 1.25].map((h) => <button key={h} className={"af-seg-btn" + (hiz === h ? " is-on" : "")} aria-pressed={hiz === h} onClick={() => setHiz(h)}>{String(h).replace(".", lang === "tr" ? "," : ".")}×</button>)}</div>
          {!tek || mod === "cihaz" ? <button className={"sx-chip" + (izle ? " is-on" : "")} aria-pressed={izle} onClick={() => setIzle(!izle)}>{t(lang, "kt.follow")}</button> : null}
        </div>
      ) : null}
      <div className="vo-bar">
        <button className="vo-play" onClick={bas} aria-label={cal ? t(lang, "common.pause") : t(lang, "kt.listen")}>{cal ? <Pause size={24} /> : <Play size={24} />}</button>
        {acik ? (
          <>
            <button className="rd-ic" onClick={() => git(-1)} aria-label={mod === "insan" ? t(lang, "kt.back15") : t(lang, "kt.prevP")}>{mod === "insan" ? <RotateCcw size={20} /> : <SkipBack size={20} />}</button>
            {mod === "insan" ? <label className="vo-seek"><input type="range" min="0" max={Math.max(1, Math.round(dur))} value={Math.round(pos)} aria-label={t(lang, "kt.seek")} onChange={(e) => { if (au.current) { au.current.currentTime = +e.target.value; setPos(+e.target.value); } }} /><small>{mm(pos)} / {mm(dur)}</small></label>
              : <span className="vo-seek"><span className="bar"><i style={{ width: (100 * pos) / Math.max(1, ps.length - 1) + "%" }} /></span></span>}
            <button className="rd-ic" onClick={() => git(1)} aria-label={mod === "insan" ? t(lang, "kt.fwd15") : t(lang, "kt.nextP")}>{mod === "insan" ? <RotateCw size={20} /> : <SkipForward size={20} />}</button>
          </>
        ) : <button className="vo-l" onClick={bas}><b>{t(lang, "kt.listen")}</b><small>{insan ? t(lang, tek ? "kt.byGroup" : "kt.by", { o: kitap.ses.o, a: tek ? bol.r[0] : 0, b: tek ? bol.r[1] : 0 }) : t(lang, "kt.vDevice")}{insan ? ", " + sure(topSn, lang) : ""}</small></button>}
      </div>
    </div>
  );
}

/* ---------- bölüm sonu: kelimeler, kısa test, sonraki bölüm ---------- */
function testYap(words) {
  const q = [];
  for (const x of words) {
    const v = vocabOf(x.w); if (!v || !x.ex) continue;
    const dogru = v.tr.split(/[,;(]/)[0].trim(); if (!dogru) continue;
    const ben = VOCAB.filter((y) => y.pos === v.pos && y.w !== v.w && Math.abs(lvIndex(y.lv) - lvIndex(v.lv)) <= 1);
    const yan = []; for (const y of shuffle(ben)) { const c = y.tr.split(/[,;(]/)[0].trim(); if (c && c !== dogru && !v.tr.includes(c) && !yan.includes(c)) yan.push(c); if (yan.length === 3) break; }
    if (yan.length < 3) continue;
    const opts = shuffle([dogru, ...yan]); q.push({ w: v.w, ex: x.ex, opts, ans: opts.indexOf(dogru) });
    if (q.length === 8) break;
  }
  return q;
}
function ChapterEnd({ b, bi, ps, d, store, go, award, not, ses }) {
  const lang = useLang(), { state } = store, li = levelIdx(state);
  const p = progressOf(state, b.id), bitti = !!(p && (p.ok || []).includes(bi));
  const [test, setTest] = useState(null), [skor, setSkor] = useState(null);
  const sabit = useRef(state.srs);                                    // ekledikçe liste kaymasın
  const words = useMemo(() => (d ? chapterWords(d, ps, li, (w) => { const v = vocabOf(w); return !v || !!cardOf(sabit.current, v); }, 12) : []), [d, ps, li]);
  const kelime = b.b[bi][1], son = bi + 1 >= b.b.length;
  const bitir = () => { store.finishChapter(b.id, bi, kelime, b.b.length); store.addXp(Math.max(10, Math.min(60, Math.round(kelime / 50)))); store.touchStreak(); };
  const ekle = (x) => store.addCard({ w: x.w, tr: x.tr, lv: x.lv, ex: x.ex }, { ex: x.ex, src: b.id });
  const kalan = words.filter((x) => !inDeck(state, x.w));
  return (
    <section className="ce">
      {!bitti ? <button className="af-q-next ce-go" onClick={bitir}><Check size={18} /> {t(lang, "kt.finish")}</button> : <p className="ce-ok"><Check size={18} /> {t(lang, "kt.finished", { n: say(kelime, lang) })}</p>}
      {words.length ? (
        <div className="ce-b"><h2>{t(lang, "kt.words")}</h2><p className="lead">{t(lang, "kt.wordsNote")}</p>
          <ul className="ce-w">{words.map((x) => { const var_ = inDeck(state, x.w); return <li key={x.w}><Say text={x.w} /><span><b className="en">{x.w}</b><small>{x.tr.split(",").slice(0, 2).join(",")}</small></span><button className={"ce-add" + (var_ ? " is-in" : "")} disabled={var_} onClick={() => ekle(x)} aria-label={(var_ ? t(lang, "sz.inDeck") : t(lang, "sz.add")) + ": " + x.w}>{var_ ? <Check size={17} /> : <Plus size={17} />}</button></li>; })}</ul>
          {kalan.length > 1 ? <button className="af-ghost" onClick={() => kalan.forEach(ekle)}><Plus size={16} /> {t(lang, "kt.addAll", { n: kalan.length })}</button> : null}
        </div>
      ) : null}
      {test ? (skor == null ? <div className="ce-b"><h2>{t(lang, "kt.quiz")}</h2><MCQRunner items={test.map((q) => ({ q: t(lang, "kt.quizQ", { w: q.w }), opts: q.opts, ans: q.ans }))} header={(i) => <p className="ce-ex en">{test[i].ex}</p>} award={award} points={8} store={store} statKey="kitap" onFinish={(n) => setSkor(n)} /></div>
        : <div className="ce-b af-result"><div className="af-result-cap">{t(lang, "kt.quiz")}</div><div className="af-result-lv">{skor}/{test.length}</div><button className="af-ghost" onClick={() => { setSkor(null); setTest(testYap(shuffle(chapterWords(d, ps, li, () => false, 30)))); }}>{t(lang, "kt.again")}</button></div>)
        : <button className="af-ghost" disabled={!d} onClick={() => { const q = testYap(shuffle(chapterWords(d, ps, li, () => false, 30))); setTest(q.length >= 4 ? q : null); }}>{t(lang, "kt.quizGo")}</button>}
      {!son ? <button className="devam ce-n" onClick={() => go("kitaplik", { kitap: b.id, b: bi + 1 })}><span className="devam-t"><small>{t(lang, "kt.next")}</small><b className="en">{bolumAdi(b, bi + 1, lang)}</b></span><ArrowRight size={20} /></button> : <p className="lead">{t(lang, "kt.theEnd")}</p>}
      <p className="fine">{not ? pick(lang, not[0], not[1]) + " " : ""}{b.iki ? "" : t(lang, "kt.pd")} {ses ? <>{t(lang, "kt.voiceBy")} <a href={ses.s} target="_blank" rel="noreferrer">LibriVox</a>, {ses.o}.</> : null}</p>
    </section>
  );
}
