/* ============================================================
   APEXFLOW :: KELİME — sözlük sayfası ve okurken açılan kelime çekmecesi
   İkisi aynı içeriği gösterir: anlam, okunuş, birlikte kullanım, aile,
   çevirili cümleler ve kitaplardan gerçek alıntılar.
============================================================ */
import React, { useState, useEffect, useRef } from "react";
import { Volume2, Plus, Check, X, BookOpen, ArrowUpRight, ChevronDown } from "lucide-react";
import { lvIndex } from "./catalog.js";
import { speak, stopSpeak, cardOf } from "./lib.js";
import { useLang, t, pick } from "./i18n.js";
import { loadDict, dictNow, findAll, loadEntry, loadLibrary, loadKopru } from "./kaynak.js";
import { gunNo } from "./ogren.js";
import { kitaptanMi, tekTirnak } from "./kopru.js";
import { vocabOf } from "./soru.js";
import { lvCls } from "./modules.jsx";

/* sözlük bir kez iner, sonra her yerde anında kullanılır */
export function useDict() {
  const [d, setD] = useState(dictNow());
  const [err, setErr] = useState(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (d) return;
    let ok = true; setErr(null);
    loadDict().then((x) => ok && setD(x)).catch((e) => ok && setErr(e));
    return () => { ok = false; };
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  return { d, err, retry: () => setN((x) => x + 1) };
}
/* bir kaynağı yükle: { v, err, retry } */
export function useLoad(fn, deps) {
  const [s, setS] = useState({ v: null, err: null });
  const [n, setN] = useState(0);
  useEffect(() => {
    let ok = true; setS({ v: null, err: null });
    Promise.resolve().then(fn).then((v) => ok && setS({ v, err: null })).catch((err) => ok && setS({ v: null, err }));
    return () => { ok = false; };
  }, [...deps, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...s, retry: () => setN((x) => x + 1) };
}
export function Loading({ err, retry, children }) {
  const lang = useLang();
  if (!err) return <p className="kay-wait" role="status"><i /><i /><i /><span>{children || t(lang, "ky.loading")}</span></p>;
  return <div className="kay-err" role="alert"><p>{t(lang, "ky.fail")}</p><button className="af-ghost" onClick={retry}>{t(lang, "ky.retry")}</button></div>;
}

/* kelimenin destedeki durumu: "" yok, "wait" sırada, "new"/"on" çalışılıyor */
export const inDeck = (state, w) => { const v = vocabOf(w); return !!(v && cardOf(state.srs, v)); };

export function Say({ text, big, label, accent = "en-US", rate }) {
  const lang = useLang();
  return <button className={"say" + (big ? " is-big" : "")} onClick={(e) => { e.stopPropagation(); speak(text, { lang: accent, rate: rate || 0.9 }); }} aria-label={t(lang, "sz.listen") + ": " + text} title={t(lang, "sz.listen")}><Volume2 size={big ? 20 : 16} />{label ? <span>{label}</span> : null}</button>;
}

const mark = (text, w) => {   // örnekte kelimenin kendisini belirginleştir
  const k = w.toLowerCase().slice(0, Math.max(3, w.length - (w.length > 5 ? 2 : 1)));
  return text.split(/([A-Za-z]+(?:['’][A-Za-z]+)?)/).map((x, i) => (i % 2 && x.toLowerCase().startsWith(k) ? <b key={i}>{x}</b> : x));
};

/* aynı kelime iki yerde: kitaptaki cümlesi ve sınav düzeyindeki cümle. r: elle yazılmış anlam ayrımı [romanda tr, en, makalede tr, en].
   Romandaki anlam genel bir bilgidir; öğrencinin yakaladığı cümlede hangi anlamın olduğunu bilemeyiz, o yüzden karar ona bırakılır. */
export function Ayrim({ w, kitap, sinav, r }) {
  const lang = useLang();
  return (
    <>
      <div className="ay">
        <div><h4>{t(lang, kitap ? "kp.inBook" : "kp.inNovels")}</h4>{kitap ? <><p className="en" lang="en">{mark(tekTirnak(kitap[0]), w)}</p><small>{kitap[1]}</small></> : r ? <p className="ay-a">{pick(lang, r[0], r[1])}</p> : null}</div>
        <div><h4>{t(lang, "kp.inArt")}</h4>{r ? <p className="ay-a">{pick(lang, r[2], r[3])}</p> : null}{sinav ? <p className="en" lang="en">{mark(sinav, w)}</p> : null}</div>
      </div>
      {kitap && r ? <p className="ay-n">{t(lang, "kp.decide", { a: pick(lang, r[0], r[1]) })}</p> : null}
    </>
  );
}

/* Kelimenin bütün bilgisi. onWord: başka kelimeye geç; go: başka ekrana geç; ctx: { ex, src } okurken yakalanan cümle */
export function WordInfo({ entry, store, onWord, go, ctx, brief }) {
  const lang = useLang();
  const { v, err, retry } = useLoad(() => loadEntry(entry.w), [entry.w]);
  const lib = useLoad(() => loadLibrary().catch(() => []), []);
  const [all, setAll] = useState(!brief);
  const deck = inDeck(store.state, entry.w), kop = useLoad(() => loadKopru(entry.w).catch(() => null), [entry.w]).v;
  const kart = deck ? vocabOf(entry.w) : null, bg = kart && (store.state.baglam || {})[kart.id], bekler = !!(kop && bg && kitaptanMi(bg.src) && bg.g != null && gunNo() - bg.g <= 1 && !(store.state.kopru || {})[kart.id]);
  const kitapAdi = (id) => { const b = (lib.v || []).find((x) => x.id === id); return b ? (lang === "en" ? b.ad : b.tr) : ""; };
  const add = () => {
    const ex = (ctx && ctx.ex) || (v && v.e && v.e[0] && v.e[0][0]) || (v && v.k && v.k[0] && v.k[0][3]) || entry.w;
    store.addCard({ w: entry.w, tr: v && v.t ? v.t[0][1] : entry.tr, pos: v && v.t ? v.t[0][0] : "", lv: entry.lv, ex }, ctx && ctx.src ? { ex: ctx.ex, src: ctx.src } : null);
  };
  const chips = (arr, label) => arr && arr.length ? <div className="wi-chips"><span>{label}</span>{arr.map((x) => <button key={x} className="sx-word" onClick={() => onWord(x)}>{x}</button>)}</div> : null;
  return (
    <div className="wi">
      <header className="wi-h">
        <div className="wi-w"><h2 className="en">{entry.w}</h2>
          <p>{v && v.i ? <span className="wi-ipa">/{v.i}/</span> : null}<span className={"lvdot is-s " + lvCls(entry.lv)} title={entry.sure ? t(lang, "sz.lvSure") : t(lang, "sz.lvGuess")}>{entry.lv}</span>{entry.sure ? null : <small>{t(lang, "sz.approx")}</small>}</p></div>
        <Say text={entry.w} big />
      </header>
      {v ? (
        <ol className="wi-t">{(all ? v.t : v.t.slice(0, 3)).map((x, i) => <li key={i}>{x[0] ? <em>{x[0]}</em> : null}<b>{x[1]}</b>{x[3] ? <small>{t(lang, "sz.old")}</small> : all && x[2] ? <small className="en">{x[2]}</small> : null}</li>)}</ol>
      ) : err ? <ol className="wi-t"><li><b>{entry.tr}</b></li></ol> : <ol className="wi-t"><li><b>{entry.tr}</b></li></ol>}
      <button className={"wi-add" + (deck ? " is-in" : "")} disabled={deck} onClick={add}>{deck ? <><Check size={17} /> {t(lang, "sz.inDeck")}</> : <><Plus size={17} /> {t(lang, "sz.add")}</>}</button>
      {kop && kop.r ? <div className="wi-ay"><p>{t(lang, "kp.two")}</p><Ayrim w={entry.w} r={kop.r} /></div> : null}
      {bekler ? <p className="fine wi-bek">{t(lang, "kp.wait")} <button className="lnk" onClick={() => go("dosya", { kopru: 1 })}>{t(lang, "kp.now")}</button></p> : null}
      {err ? <Loading err={err} retry={retry} /> : null}
      {v && !all ? <button className="wi-more" onClick={() => setAll(true)}>{t(lang, "sz.more")} <ChevronDown size={16} /></button> : null}
      {kop && !bekler && all ? <section><h3>{t(lang, "kp.exam")}</h3><p className="en wi-sn" lang="en">{mark(kop.c, entry.w)}</p>{kop.t ? <p className="fine">{kop.t}</p> : null}{kop.k && kop.k[0] === "okuma" ? <p className="fine">{t(lang, "kp.src")} <button className="lnk" onClick={() => go("articles", { id: kop.k[1], lv: kop.k[2] })}><span lang="en">{kop.k[3]}</span></button></p> : null}{kop.d ? <button className="af-ghost wi-kd" onClick={() => go("dosya", { f: kop.d[0], id: kop.d[1] })}>{t(lang, "kd.openWord")} <span className="en" lang="en">{entry.w}</span></button> : null}</section> : null}
      {v && all ? (
        <>
          {v.c && v.c.length ? <section><h3>{t(lang, "sz.colloc")}</h3><div className="wi-col">{v.c.map((x) => <button key={x} onClick={() => speak(x, { rate: 0.85 })}><span className="en">{x}</span><Volume2 size={14} /></button>)}</div></section> : null}
          {(v.s && v.s.length) || (v.z && v.z.length) || (v.f && v.f.length) ? <section>{chips(v.s, t(lang, "sz.syn"))}{chips(v.z, t(lang, "sz.ant"))}{chips(v.f, t(lang, "sz.fam"))}</section> : null}
          {v.d && v.d.length ? <section><h3>{t(lang, "sz.def")}</h3><ul className="wi-d">{v.d.map((x, i) => <li key={i} className="en">{x[1]}</li>)}</ul></section> : null}
          {v.e && v.e.length ? <section><h3>{t(lang, "sz.examples")}</h3><ul className="wi-e">{v.e.map((x, i) => <li key={i}><Say text={x[0]} /><span><span className="en">{mark(x[0], entry.w)}</span><small>{x[1]}</small></span></li>)}</ul></section> : null}
          {v.k && v.k.length ? (
            <section><h3>{t(lang, "sz.books", { n: (v.kn || v.k.length).toLocaleString(lang === "en" ? "en-GB" : "tr-TR") })}</h3>
              <ul className="wi-k">{v.k.map((x, i) => <li key={i}><button onClick={() => go("kitaplik", { kitap: x[0], b: x[1], p: x[2] })}><span className="en">{mark(x[3], entry.w)}</span><small><BookOpen size={14} /> {kitapAdi(x[0])} <ArrowUpRight size={14} /></small></button></li>)}</ul></section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/* Açılan pencereyi Android'in geri tuşu ve Escape kapatır; sayfa yerinde kalır.
   Pencereler iç içe açılabilir (cümle oturumu → kelime çekmecesi): her biri yalnız kendi katı kapanınca kapanır. */
let acik = 0;
export const acikPencere = () => acik;                                // ApexFlow, kapanmış pencerelerden kalan kayıtları bununla atlar
const kat = () => (window.history.state && window.history.state.sheet) || 0;
export function useKapat(on, kapat) {
  const k = useRef(kapat), ben = useRef(0); k.current = kapat;
  useEffect(() => {
    if (!on) return;
    const n = (ben.current = kat() + 1); acik++;
    window.history.pushState({ ...(window.history.state || {}), sheet: n }, "");
    const pop = (e) => { if (((e.state && e.state.sheet) || 0) < n) k.current(); }, esc = (e) => { if (e.key === "Escape" && kat() === n) window.history.back(); };
    window.addEventListener("popstate", pop); window.addEventListener("keydown", esc);
    return () => { acik--; ben.current = 0; window.removeEventListener("popstate", pop); window.removeEventListener("keydown", esc); };
  }, [on]);
  return () => { if (ben.current && kat() === ben.current) window.history.back(); else k.current(); };
}
export const odakla = (el) => { if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true }); };

/* Okurken açılan çekmece. */
export function WordSheet({ word, phrase, list, bag, store, go, ctx, onClose }) {   // bag: [metindeki biçim, o metindeki anlamı]
  const lang = useLang();
  const [path, setPath] = useState([]);
  const box = useRef(null);
  const d = dictNow();
  const now = path.length ? path[path.length - 1] : list[0];
  const close = useKapat(true, onClose);
  useEffect(() => { setPath([]); if (box.current) box.current.scrollTop = 0; }, [word, list]);
  const jump = (w) => { const e = d && findAll(d, w)[0]; if (e) { setPath([...path, e]); if (box.current) box.current.scrollTop = 0; } };
  const leave = (k, c) => { stopSpeak(); go(k, c); };
  return (
    <div className="sheet" role="dialog" aria-label={now ? now.w : word}>
      <div className="sheet-top">
        {phrase && phrase !== now ? <button className="sheet-ph" onClick={() => setPath([...path, phrase])}><span>{t(lang, "sz.phrase")}</span> <b className="en">{phrase.w}</b></button> : <span className="sheet-form">{now && word.toLowerCase() !== now.w.toLowerCase() ? <><span className="en">{word}</span></> : null}</span>}
        <button className="af-modal-x" onClick={close} aria-label={t(lang, "common.close")}><X size={19} /></button>
      </div>
      <div className="sheet-in" ref={box}>
        {bag && !path.length ? <p className="sheet-bag"><span>{t(lang, "ok.here")}</span> <b className="en">{bag[0]}</b> {bag[1]}</p> : null}
        {list.length > 1 && !path.length ? <div className="sheet-alt">{list.slice(1, 4).map((e) => <button key={e.w} className="sx-word" onClick={() => setPath([e])}>{e.w} <small>{e.tr.split(",")[0]}</small></button>)}</div> : null}
        {now ? <WordInfo key={now.w} entry={now} store={store} onWord={jump} go={leave} ctx={ctx} brief /> : (
          <div className="wi"><header className="wi-h"><div className="wi-w"><h2 className="en">{word}</h2></div><Say text={word} big /></header><p className="lead">{t(lang, "sz.unknown")}</p></div>
        )}
        {now ? <button className="wi-open" onClick={() => leave("sozluk", { w: now.w })}>{t(lang, "sz.open")} <ArrowUpRight size={15} /></button> : null}
      </div>
    </div>
  );
}

export const levelIdx = (state) => Math.max(0, lvIndex(state.level || "A1"));
