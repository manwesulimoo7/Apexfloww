/* ============================================================
   APEXFLOW :: METİN — dokunulabilir İngilizce metin
   Kelimeye dokununca anlamı çekmecede açılır. Kanıt cümlesi yalnız
   cevap denetlendikten sonra vurgulanır; sözlükçedeki kelimelerin
   altı noktalıdır ve o metindeki anlamı gösterilir.
============================================================ */
import React, { useState, useEffect, useMemo, useRef } from "react";
import { Play, Pause, Plus, Check } from "lucide-react";
import { useLang, t } from "./i18n.js";
import { speak, stopSpeak, speechSupported } from "./lib.js";
import { findAll, findPhrase, tireli, wordAt } from "./kaynak.js";
import { useDict, WordSheet, Say, inDeck } from "./kelime.jsx";

export function caretAt(x, y) {
  if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); return c ? [c.offsetNode, c.offset] : null; }
  if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); return r ? [r.startContainer, r.startOffset] : null; }
  return null;
}
export function offsetIn(root, node, off) { let n = 0; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { if (w.currentNode === node) return n + off; n += w.currentNode.nodeValue.length; } return -1; }

/* dokunulan yerin kelimesi: seçim kaydı; boşluğa dokunulduysa null; yok sayılacaksa undefined */
export function kelimeYakala(e, d, ps) {
  const el = e.target.closest("[data-t]"); if (!el || !d) return undefined;
  const g = window.getSelection && window.getSelection(); if (g && String(g).trim().length > 1) return undefined;   // metin seçiyor
  const c = caretAt(e.clientX, e.clientY); if (!c) return undefined;
  const i = +el.dataset.t, off = offsetIn(el, c[0], c[1]); if (off < 0) return undefined;
  const w = wordAt(ps[i], off); if (!w) return undefined;
  const r = document.createRange(); let n = 0, ok = false; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) { const len = tw.currentNode.nodeValue.length; if (w.s >= n && w.s < n + len) { r.setStart(tw.currentNode, w.s - n); r.setEnd(tw.currentNode, Math.min(len, w.e - n)); ok = true; break; } n += len; }
  if (ok && ![...r.getClientRects()].some((q) => e.clientX > q.left - 8 && e.clientX < q.right + 8 && e.clientY > q.top - 6 && e.clientY < q.bottom + 6)) return null;
  const c2 = tireli(d, ps[i], w.s, w.e), parca = findAll(d, w.w);       // "to-day": önce bütünü, sonra dokunulan parçası
  return { i, ...w, ...(c2 || {}), list: c2 ? [...c2.list, ...parca.filter((x) => !c2.list.includes(x))] : parca, phrase: c2 ? null : findPhrase(d, w.words, w.at) };
}

/* işaretleri tek sıraya dök: [baş, son, sınıf]; çakışmada önce gelen kazanır */
export const isaretle = (text, l) => {
  const out = []; let at = 0;
  for (const [a, b, k, ek] of [...l].sort((x, y) => x[0] - y[0] || y[1] - x[1])) {
    if (a < at) continue; if (a > at) out.push(text.slice(at, a));
    out.push(<mark key={a} className={"is-" + k} title={ek}>{text.slice(a, b)}</mark>); at = b;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
};
/* koyu yazılan aralıklar işaretlerden bağımsızdır: metin önce onlara bölünür, işaretler her parçada ayrı konur */
const kalinla = (text, kal, l) => {
  if (!kal || !kal.length) return isaretle(text, l);
  const sinir = [...new Set([0, text.length, ...kal.flatMap(([a, b]) => [a, b])])].sort((x, y) => x - y), out = [];
  for (let i = 0; i + 1 < sinir.length; i++) { const [a, b] = [sinir[i], sinir[i + 1]], ic = isaretle(text.slice(a, b), l.filter((m) => m[0] < b && m[1] > a).map((m) => [Math.max(m[0], a) - a, Math.min(m[1], b) - a, m[2], m[3]])); out.push(kal.some((k) => k[0] <= a && k[1] >= b) ? <b key={"b" + a}>{ic}</b> : <React.Fragment key={"d" + a}>{ic}</React.Fragment>); }
  return out;
};
const bul = (text, q) => { const i = text.indexOf(q); return i < 0 ? null : [i, i + q.length]; };

/* p: paragraflar · w: sözlükçe [[en, tr]] · kanit: [[paragraf, alıntı]] · harf: paragraf harfleri görünsün · et: her paragrafın yanındaki etiket */
export function Metin({ p, w = [], kanit = [], harf, et, kal, store, go, kaynak, ses = "en-GB", kutu, sade }) {
  const { d } = useDict(), [sel, setSel] = useState(null), kok = useRef(null), ref = kutu || kok;
  const sozl = useMemo(() => { const var_ = new Set(); return p.map((x) => { const o = []; for (const [en, tr] of w) { if (var_.has(en)) continue; const m = new RegExp("(^|[^A-Za-z])(" + en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[a-z]{0,3})(?![A-Za-z])", "i").exec(x); if (m) { var_.add(en); const s = m.index + m[1].length; o.push([s, s + m[2].length, "g", tr]); } } return o; }); }, [p, w]);
  const kan = useMemo(() => p.map((x, i) => kanit.filter(([k]) => k === i).map(([, q]) => bul(x, q)).filter(Boolean).map(([a, b]) => [a, b, "k"])), [p, kanit]);
  const dokun = (e) => { const s = kelimeYakala(e, d, p); if (s === undefined) return; stopSpeak(); setSel(s); };
  const not = sel ? (sozl[sel.i].find(([a, b]) => sel.s < b && sel.e > a) || null) : null;
  return (
    <>
      <div ref={ref} className={"mt en" + (sade ? " is-sade" : "")} lang="en" onClick={dokun}>
        {p.map((x, i) => <div key={i} className="mt-b">{harf ? <b className="mt-h" aria-hidden="true">{String.fromCharCode(65 + i)}</b> : null}{et ? <span className="mt-e" lang={et[i][1]}>{et[i][0]}</span> : null}<p data-t={i} data-p={i}>{kalinla(x, kal && kal.filter((y) => y[0] === i).map((y) => [y[1], y[2]]), [...kan[i], ...(kan[i].length ? sozl[i].filter(([a, b]) => !kan[i].some((k) => a < k[1] && b > k[0])) : sozl[i]), ...(sel && sel.i === i && !kan[i].length && !sozl[i].some(([a, b]) => sel.s < b && sel.e > a) ? [[sel.s, sel.e, "s"]] : [])])}</p></div>)}
      </div>
      {sel ? <WordSheet word={sel.w} phrase={sel.phrase} list={sel.list} bag={not ? [p[sel.i].slice(not[0], not[1]), not[3]] : null} store={store} go={go} ctx={{ ex: sel.sentence, src: kaynak }} onClose={() => setSel(null)} /> : null}
    </>
  );
}
/* kanıt cümlesini ekranın ortasına getir */
export const kanitaKay = (kutu) => { const m = kutu && kutu.querySelector("mark.is-k"); if (m) m.scrollIntoView({ block: "center", behavior: "smooth" }); };

/* metni cihaz sesiyle okuyan düğme (insan kaydı değildir, ekranda öyle yazar) */
export function SesliOku({ p, ses = "en-GB", hiz = 0.9 }) {
  const lang = useLang(), [cal, setCal] = useState(false), n = useRef(0);
  useEffect(() => () => { n.current++; stopSpeak(); }, []);
  if (!speechSupported()) return null;
  const git = (i, k) => { if (k !== n.current) return; if (i >= p.length) { setCal(false); return; } speak(p[i], { lang: ses, rate: hiz, onend: () => setTimeout(() => git(i + 1, k), 250) }); };
  return <button className="sx-chip" aria-pressed={cal} onClick={() => { if (cal) { n.current++; stopSpeak(); setCal(false); } else { setCal(true); git(0, ++n.current); } }}>{cal ? <Pause size={15} /> : <Play size={15} />} {t(lang, cal ? "ok.stop" : "ok.listen")}</button>;
}

/* metnin sözlükçesi: hepsi tek dokunuşla desteye */
export function Sozlukce({ w, p, lv, store, kaynak, baslik }) {
  const lang = useLang();
  if (!w || !w.length) return null;
  const cumle = (en) => { for (const x of p) { const c = x.match(/[^.!?]+[.!?]+["”’']?/g) || [x], s = c.find((y) => y.toLowerCase().includes(en.toLowerCase())); if (s) return s.trim(); } return en; };
  const ekle = ([en, tr, ex]) => store.addCard({ w: en, tr, pos: "", lv, ex: ex || cumle(en) }, { ex: ex || cumle(en), src: kaynak }), kalan = w.filter(([en]) => !inDeck(store.state, en));
  return (
    <section className="mt-w"><h3>{baslik || t(lang, "ok.words")}</h3>
      <ul>{w.map(([en, tr, ex]) => { const var_ = inDeck(store.state, en); return <li key={en}><Say text={en} /><span><b className="en">{en}</b> <small>{tr}</small></span><button className="rd-ic" disabled={var_} onClick={() => ekle([en, tr, ex])} aria-label={var_ ? t(lang, "sz.inDeck") : t(lang, "ok.addWord", { w: en })}>{var_ ? <Check size={17} /> : <Plus size={17} />}</button></li>; })}</ul>
      {kalan.length > 1 ? <button className="af-ghost" onClick={() => kalan.forEach(ekle)}><Plus size={16} /> {t(lang, "ok.addAll", { n: kalan.length })}</button> : null}
    </section>
  );
}
