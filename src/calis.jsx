/* ============================================================
   APEXFLOW :: ÇALIŞ — tek soru oynatıcı
   Okuma, dil bilgisi, soru türleri, dinleme ve Yanlış Defteri aynı
   soruyu aynı biçimde sorar: seç, değiştir, "Kontrol et", nedenini gör.
   Sınav biçiminde doğru ve yanlış yalnız sonuçta görünür.
============================================================ */
import React, { useState, useEffect, useRef } from "react";
import { Check, X, ArrowRight, Lightbulb, Quote, Flag, GraduationCap, RotateCcw, Copy, ExternalLink, Play } from "lucide-react";
import { useLang, t, pick } from "./i18n.js";
import { bosMu, diziMetin } from "./sinav.js";
import { dogruMu, cozuldu, bosluk3 } from "./ogren.js";
import { useKapat, odakla } from "./kelime.jsx";
import { Oynatici } from "./ses.jsx";

export const TF = { tfng: [["T", "TRUE"], ["F", "FALSE"], ["NG", "NOT GIVEN"]], ynng: [["Y", "YES"], ["N", "NO"], ["NG", "NOT GIVEN"]] };
const etiket = (q, v) => (TF[q.tur].find((x) => x[0] === v) || [v, v])[1];
export const dogruMetin = (q) => (TF[q.tur] ? etiket(q, q.a) : q.tur === "mcq" ? q.o[q.a] : q.tur === "hata" ? `${q.o[q.a]} → ${q.d}` : q.a[0]);
export const verilenMetin = (q, v) => (bosMu(v) ? "" : TF[q.tur] ? etiket(q, v) : q.tur === "mcq" || q.tur === "hata" ? q.o[v] : q.tur === "dizi" ? diziMetin(q, v) : String(v));
export const kisaSoru = (q) => (q.tur === "dizi" ? q.a[0] : q.q || (q.ses ? q.ses[1] : "")).replace(/_{3,}/g, "____").replace(/[[\]*]/g, "").slice(0, 160);

/* açıklamalarda *English* ve **vurgu** */
export function Bicim({ children }) {
  return <>{String(children || "").split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/).map((x, i) => (i % 2 ? (x.startsWith("**") ? <b key={i}>{x.slice(2, -2)}</b> : <i key={i} className="en" lang="en">{x.slice(1, -1)}</i>) : x))}</>;
}
const bosluklu = (s) => s.split(/_{3,}|-{4,}/).flatMap((x, i) => [i ? <span key={"b" + i} className="af-paracomp-gap">____</span> : null, <Bicim key={i}>{x}</Bicim>]);

/* ---------- sorunun kendisi: yönerge + cevap alanı ---------- */
const YONERGE = { fill: "cl2.fill", dizi: "cl2.dizi", hata: "cl2.hata" };
/* harfli: ortak liste ekranda bir kez durur, şıklar yalnız harf olur · sade: üstteki soruyla aynı yönerge yinelenmez */
export function Soru({ q, v, onV, bak, onEnter, no, tek, bag, harfli, sade }) {
  const lang = useLang(), harf = q.par || (q.hf && (harfli || q.o[0].length === 1)), harfAd = (o, k) => (q.par ? t(lang, "cl2.par", { h: o }) : o.length === 1 ? o : "ABCDEFGHIJ"[k] + ": " + o);
  const metin = q.pt ? <div className="so-pt en" lang="en">{q.pt.split("\n").map((x, i) => <p key={i}>{bosluklu(x)}</p>)}</div> : bag ? <div className={"so-pt en" + (bag[1] ? " is-dar" : "")} lang="en"><p>{bosluklu(bag[0])}</p></div> : null;
  const yon = sade ? null : q.ses ? "cl2.ses" : YONERGE[q.tur] || (TF[q.tur] ? "cl2." + q.tur : null);
  return (
    <div className="so">
      {metin}
      {yon ? <p className="so-y">{t(lang, yon)}</p> : null}
      {q.ses ? <div className="so-ses">{no ? <b className="dn-qn">{no}</b> : null}<Oynatici ses={[q.ses]} mini tek={tek} goster={!!bak} /></div> : null}
      {q.tur === "fill" ? <p className="af-q-text so-f" lang="en">{no ? <b className="dn-qn">{no}</b> : null}{bosluk3(q.q).map(([on, kok, son], j) => <React.Fragment key={j}><Bicim>{on}</Bicim>{kok == null ? null : <span className={"so-bir" + (kok ? " is-kok" : "")}>{kok}<input className={"dn-f" + (bak ? (bak.ok ? " is-ok" : " is-no") : "")} value={v || ""} disabled={!!bak} onChange={(e) => onV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !bosMu(v) && onEnter) onEnter(); }} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} aria-label={t(lang, "cl2.answer")} style={{ width: (q.a[0].length > 10 ? Math.min(24, q.a[0].length + 6) : 13) + "ch" }} />{son}</span>}</React.Fragment>)}</p>
        : q.tur === "hata" ? <Hatali q={q} v={v} onV={onV} bak={bak} no={no} />
          : !q.q ? null : <p className="af-q-text" lang={/[çğışöüÇĞİŞÖÜ]/.test(q.q) ? "tr" : "en"}>{no ? <b className="dn-qn">{no}</b> : null}{q.q.split("\n").map((s, i) => <React.Fragment key={i}>{i ? <br /> : null}{bosluklu(s)}</React.Fragment>)}</p>}
      {TF[q.tur] ? <div className="af-tf-opts">{TF[q.tur].map(([a, l]) => <button key={a} className={"af-tfbtn" + (bak ? (a === q.a ? " af-tfbtn-correct" : a === v ? " af-tfbtn-wrong" : " af-tfbtn-dim") : a === v ? " is-sel" : "")} disabled={!!bak} aria-pressed={a === v} onClick={() => onV(a === v ? null : a)}>{l}</button>)}</div>
        : q.tur === "mcq" ? <><div className={"af-mcq-opts" + (harf ? " is-harf" : "") + (harf && q.hf ? " is-kisa" : "")}>{q.o.map((o, k) => <button key={k} className={"af-mcq-opt" + (bak ? (k === q.a ? " is-correct" : k === v ? " is-wrong" : " is-dim") : k === v ? " is-sel" : "")} disabled={!!bak} aria-pressed={k === v} onClick={() => onV(k === v ? null : k)}><span className="af-mcq-key">{"ABCDEFGHIJ"[k]}</span>{harf ? <span className="sr">{harfAd(o, k)}</span> : <span lang={/[çğışöüÇĞİŞÖÜ]/.test(o) ? "tr" : "en"}>{o}</span>}</button>)}</div>{harf && harfli && v != null && q.o[v].length > 1 ? <p className="so-hs" lang="en">{q.o[v]}</p> : null}</>
          : q.tur === "dizi" ? <Dizi q={q} v={v || []} onV={onV} bak={bak} /> : null}
    </div>
  );
}
function Dizi({ q, v, onV, bak }) {
  const lang = useLang();
  return (
    <div className="so-d" lang="en">
      <div className={"af-build" + (bak && bak.ok ? " af-build-solved" : "")}>{v.length ? v.map((k, i) => <button key={k} className="af-chip" disabled={!!bak} onClick={() => onV(v.filter((_, j) => j !== i))}>{q.o[k]}</button>) : <span className="af-build-empty" lang={lang}>{t(lang, "cl2.tap")}</span>}{v.length && q.sn ? <span className="so-sn">{q.sn}</span> : null}</div>
      {!bak ? <div className="af-pool">{q.o.map((x, k) => (v.includes(k) ? null : <button key={k} className="af-chip af-chip-pool" onClick={() => onV([...v, k])}>{x}</button>))}</div> : null}
    </div>
  );
}
function Hatali({ q, v, onV, bak, no }) {
  let n = -1;
  return <p className="af-q-text so-h" lang="en">{no ? <b className="dn-qn">{no}</b> : null}{q.q.split(/(\[[^\]]+\])/).map((x, i) => { if (!/^\[/.test(x)) return x; const k = ++n; return <button key={i} className={"so-seg" + (bak ? (k === q.a ? " is-ok" : k === v ? " is-no" : "") : k === v ? " is-sel" : "")} disabled={!!bak} aria-pressed={k === v} onClick={() => onV(k === v ? null : k)}>{x.slice(1, -1)}</button>; })}</p>;
}

/* ---------- geri bildirim: doğru cevap, seçtiğin şık neden olmuyor, kanıt, ilgili ders ---------- */
export function Geri({ e, v, ok, onKanit, go, store, ipucu }) {
  const lang = useLang(), { q } = e, neden = !ok && q.x && !bosMu(v) ? q.x[q.tur === "fill" ? String(v).trim().toLowerCase() : v] : null, ders = q.ds || e.ders, cumle = q.tur === "dizi" || q.tur === "fill" || q.tur === "hata";
  return (
    <div className={"gb " + (ok ? "is-ok" : "is-no")} role="status">
      <p className="gb-h">{ok ? <Check size={19} /> : <X size={19} />} {t(lang, ok ? (ipucu ? "cl2.okHint" : "cl2.ok") : bosMu(v) ? "cl2.blank" : "cl2.no")}</p>
      {!ok && !bosMu(v) ? <p className="gb-r"><span>{t(lang, "cl2.yours")}</span> <b className="en">{verilenMetin(q, v)}</b></p> : null}
      {!ok || cumle ? <p className="gb-r is-d"><span>{t(lang, "cl2.right")}</span> <b className="en">{q.par ? t(lang, "cl2.par", { h: q.o[q.a] }) : dogruMetin(q)}</b></p> : null}
      {neden ? <div className="gb-n"><span>{t(lang, "cl2.why")}</span><p><Bicim>{pick(lang, neden[0], neden[1])}</Bicim></p></div> : null}
      <p className="gb-e"><Bicim>{pick(lang, q.e, q.n)}</Bicim></p>
      {q.k && q.k.length ? <div className="gb-k"><Quote size={16} /><div>{q.k.map(([p, x], i) => <p key={i} className="en" lang="en">{x}</p>)}{onKanit ? <button className="gb-m" onClick={() => onKanit(e, q.k)}>{e.s === "listening" ? <><Play size={15} /> {t(lang, "dy.play")}</> : <>{t(lang, "cl2.show")} <ArrowRight size={15} /></>}</button> : null}</div></div> : null}
      <p className="gb-f">{ders && go ? <button onClick={() => go("grammar", { id: ders })}><GraduationCap size={16} /> {t(lang, "cl2.lesson")}</button> : null}<Bildir k={e.k} store={store} /></p>
    </div>
  );
}

/* soruyu kimliğiyle bildir: ağa kendiliğinden hiçbir şey gitmez, kullanıcı kopyalar ya da GitHub'da açar */
export function Bildir({ k, store }) {
  const lang = useLang(), [ac, setAc] = useState(false), [not, setNot] = useState(""), [kop, setKop] = useState(false), kapa = useKapat(ac, () => setAc(false)), oldu = (store.state.bildirim || []).includes(k);
  const metin = `Soru: ${k}\n${not}`.trim();
  return (
    <><button onClick={() => { setAc(true); setKop(false); }}><Flag size={15} /> {t(lang, oldu ? "cl2.reported" : "cl2.report")}</button>
      {ac ? <div className="af-modal-overlay" onClick={kapa}><div className="af-modal bl" role="dialog" aria-modal="true" aria-label={t(lang, "cl2.report")} tabIndex={-1} ref={odakla} onClick={(x) => x.stopPropagation()}>
        <button className="af-modal-x" onClick={kapa} aria-label={t(lang, "common.close")}><X size={18} /></button>
        <h2>{t(lang, "cl2.report")}</h2><p className="af-support-body">{t(lang, "cl2.reportNote")}</p><p className="bl-k">{k}</p>
        <textarea className="af-textarea" rows={3} value={not} onChange={(x) => setNot(x.target.value)} placeholder={t(lang, "cl2.reportPh")} aria-label={t(lang, "cl2.reportPh")} />
        <div className="af-result-row"><button className="af-q-next" onClick={() => { store.bildir(k); const p = navigator.clipboard && navigator.clipboard.writeText(metin); if (p) p.then(() => setKop(true)).catch(() => {}); }}>{kop ? <><Check size={16} /> {t(lang, "cl2.copied")}</> : <><Copy size={16} /> {t(lang, "cl2.copy")}</>}</button>
          <a className="af-ghost" target="_blank" rel="noreferrer" onClick={() => store.bildir(k)} href={"https://github.com/manwesulimoo7/Apexlanguage/issues/new?title=" + encodeURIComponent("Soru hatası: " + k) + "&body=" + encodeURIComponent(metin)}><ExternalLink size={16} /> GitHub</a></div>
      </div></div> : null}</>
  );
}

/* ---------- bir cevabı işle: geçmiş, beceri, defter, XP ----------
   XP bir sorudan yalnız ilk kez doğru bilindiğinde kazanılır. */
export function isle({ store, award, e, v, ipucu, sn, kati, tekrar }) {
  const ok = dogruMu(e.q, v, kati), { state } = store, once = cozuldu(state, e.k), m = (state.yanlis || {})[e.k];
  store.kaydet(e.k, ok, { b: e.b, m: e.m, sn, ipucu });
  if (ok) { if (once) award(0, null); else award(ipucu ? 3 : e.puan || 6, true); } else if (once) award(0, null); else award(0, false);
  if (e.deftersiz) return ok;                                           // köprü soruları kelime kartlarıyla döner, deftere yazılmaz
  if (tekrar) store.hitMiss(e.k, ok);
  else if (!ok) store.logMiss({ k: e.k, q: kisaSoru(e.q), v: verilenMetin(e.q, v), vv: v, b: e.b, s: e.s, m: e.m, kay: e.kay });
  else if (m && m.due <= Date.now()) store.hitMiss(e.k, true);           // vadesi gelmiş yanlış burada da tekrar sayılır
  return ok;
}

/* ---------- çalışma biçimi: bir seferde bir soru ----------
   liste: [{ k: anahtar, q, b: beceri, s: modül, m: { r, id, lv, ad }, kay }] · ust: sorunun üstüne, alt: cevaptan sonra açıklamanın altına gelen parça */
export function Calisma({ liste, store, award, go, onBitti, onKanit, onSoru, kati, tekrar, ust, alt, sonEtiket }) {
  const lang = useLang(), [i, setI] = useState(0), [v, setV] = useState(null), [bak, setBak] = useState(null), [ip, setIp] = useState(false), sonuc = useRef([]), bas = useRef(Date.now()), kutu = useRef(null);
  const e = liste[i], son = i + 1 >= liste.length;
  useEffect(() => { bas.current = Date.now(); if (onSoru) onSoru(e, null); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const denetle = () => {
    if (bak || bosMu(v)) return;
    const ok = isle({ store, award, e, v, ipucu: ip, sn: (Date.now() - bas.current) / 1000, kati, tekrar });
    sonuc.current.push({ e, v, ok, ipucu: ip }); setBak({ ok }); if (onSoru) onSoru(e, { ok, v });
  };
  const ileri = () => { if (!bak) return; if (son) { onBitti(sonuc.current); return; } setI(i + 1); setV(null); setBak(null); setIp(false); if (kutu.current && kutu.current.getBoundingClientRect().top < 0) kutu.current.scrollIntoView({ block: "start" }); };
  useEffect(() => {                                                     // klavye: 1–5 ya da A–E seçer, Enter denetler ve ilerler
    const f = (x) => {
      if (x.defaultPrevented || x.ctrlKey || x.metaKey || x.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(x.target.tagName) || document.querySelector(".af-modal-overlay,.sheet")) return;
      if (x.key === "Enter" && !/^(BUTTON|A|SUMMARY)$/.test(x.target.tagName)) { x.preventDefault(); if (bak) ileri(); else denetle(); return; }
      if (bak) return; const n = TF[e.q.tur] ? 3 : e.q.tur === "mcq" ? e.q.o.length : 0, k = /^[1-9]$/.test(x.key) ? +x.key - 1 : "abcdefghij".indexOf(x.key.toLowerCase());
      if (n && x.key.length === 1 && k >= 0 && k < n) setV(TF[e.q.tur] ? TF[e.q.tur][k][0] : k);
    };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  });
  if (!e) return null;
  return (
    <div className="cl" ref={kutu}>
      <div className="cl-u"><span className="af-q-prog">{t(lang, "cl2.of", { a: i + 1, b: liste.length })}</span><span className="dots cl-n" aria-hidden="true">{liste.map((_, k) => <i key={k} className={k < sonuc.current.length ? (sonuc.current[k].ok ? "is-ok" : "is-no") : k === i ? "is-now" : ""} />)}</span></div>
      {ust ? ust(e, i) : null}
      <Soru key={e.k + i} q={e.q} bag={e.bag} v={v} onV={setV} bak={bak} onEnter={denetle} />
      {!bak && e.q.i ? (ip ? <p className="cl-i" role="status"><Lightbulb size={17} /> <span><Bicim>{pick(lang, e.q.i[0], e.q.i[1])}</Bicim></span></p> : null) : null}
      {bak ? <Geri e={e} v={v} ok={bak.ok} onKanit={e.yersiz ? null : onKanit} go={go} store={store} ipucu={ip} /> : null}
      {bak && alt ? alt(e, bak) : null}
      <div className="cl-b">
        {!bak ? <button className="af-q-next" disabled={bosMu(v)} onClick={denetle}>{t(lang, "common.check")} <Check size={16} /></button> : <button className="af-q-next" onClick={ileri}>{son ? sonEtiket || t(lang, "cl2.result") : t(lang, "common.next")} <ArrowRight size={17} /></button>}
        {!bak && e.q.i && !ip ? <button className="af-ghost" onClick={() => setIp(true)}><Lightbulb size={16} /> {t(lang, "cl2.hint")}</button> : null}
      </div>
    </div>
  );
}

/* ---------- soru kâğıdı: bütün sorular birden, sonuç en sonda ----------
   Art arda gelen boşluklar bir not kâğıdı, ortak listeli sorular bir eşleştirme çizelgesi olur.
   y: kâğıdın başındaki yönerge · harfli: ortak liste bir kez yazılır · onAns: verilen cevaplar (harita seçilen harfi gösterir)
   Boş bırakılan soru sorulur, yine de bitirilirse yanlış sayılır: doğrusu ekranda göründüğü için sonradan ilk deneme olamaz. */
const grupla = (liste) => liste.reduce((g, e, i) => { const tur = e.q.tur === "fill" && !e.q.pt && !e.bag ? "fill" : e.q.hf ? "hf" : null, s = g[g.length - 1]; if (tur && s && s.tur === tur) s.l.push(i); else g.push({ tur, l: [i] }); return g; }, []);
export function SinavKagidi({ liste, store, award, onBitti, kati, harfli, ipucu, bitirAd, y, onAns }) {
  const lang = useLang(), [ans, setAns] = useState({}), [sor, setSor] = useState(false), bas = useRef(Date.now()), bitti = useRef(false), dolu = liste.filter((_, i) => !bosMu(ans[i])).length, bos = liste.length - dolu;
  const yaz = (i, v) => { const a = { ...ans, [i]: v }; setAns(a); setSor(false); if (onAns) onAns(a); };
  const bitir = () => {
    if (bitti.current) return; if (bos && !sor) { setSor(true); return; }
    bitti.current = true; const sn = (Date.now() - bas.current) / 1000 / Math.max(1, liste.length);
    onBitti(liste.map((e, i) => {
      if (!bosMu(ans[i])) return { e, v: ans[i], ok: isle({ store, award, e, v: ans[i], sn, kati, ipucu }) };
      store.kaydet(e.k, false, { b: e.b, m: e.m, ipucu }); store.logMiss({ k: e.k, q: kisaSoru(e.q), v: "", vv: null, b: e.b, s: e.s, m: e.m, kay: e.kay }); return { e, v: null, ok: false, bos: true };
    }));
  };
  const soru = (i, sade) => <Soru q={liste[i].q} bag={liste[i].bag} no={i + 1} tek harfli={harfli} sade={sade} v={ans[i]} onV={(v) => yaz(i, v)} />;
  let son = null;                                                        // üstteki soruyla aynı yönerge yinelenmez
  return (
    <div className="cl is-sinav">
      {y ? <p className="sk-y">{y}</p> : null}
      {grupla(liste).map((g) => { const q = liste[g.l[0]].q, ayni = son === q.tur && !q.ses; son = q.tur; return (
        <section key={g.l[0]} className={"sk-g" + (g.tur ? " is-" + g.tur : "")}>
          {g.tur === "hf" && harfli && q.o[0].length > 1 ? <ol className="sk-l">{q.o.map((o, k) => <li key={k}><b>{"ABCDEFGHIJ"[k]}</b><span lang="en">{o}</span></li>)}</ol> : null}
          {g.l.map((i, k) => <div key={liste[i].k} className="sk-s">{soru(i, ayni || k > 0 || (g.tur === "fill" && !!y))}</div>)}
        </section>); })}
      <div className="cl-b" role="status">{sor && bos ? <p className="sk-b">{t(lang, "cl2.blankAsk", { n: bos })}</p> : null}<button className="af-q-next" disabled={!dolu} onClick={bitir}>{t(lang, sor && bos ? "cl2.blankGo" : bitirAd || "cl2.finish", { a: dolu, b: liste.length })} <ArrowRight size={17} /></button></div></div>
  );
}

/* ---------- yanlışların incelemesi ---------- */
export function Inceleme({ sonuc, onKanit, go, store, tumu }) {
  const l = tumu ? sonuc : sonuc.filter((x) => !x.ok);
  return <div className="in">{l.map((x) => <section key={x.e.k} className="in-s"><Soru q={x.e.q} bag={x.e.bag} v={x.v} bak={{ ok: x.ok }} no={sonuc.indexOf(x) + 1} /><Geri e={x.e} v={x.v} ok={x.ok} onKanit={onKanit} go={go} store={store} /></section>)}</div>;
}

/* iki görünüm: masaüstünde yan yana, telefonda sekme; her sekme kendi yerini hatırlar */
export function Ikili({ sol, sag, solAd, sagAd, yan, setYan }) {
  const yer = useRef({}), once = useRef(yan);
  const gec = (k) => { if (k === yan) return; yer.current[yan] = window.scrollY; setYan(k); };
  useEffect(() => { if (once.current === yan) return; once.current = yan; const y = yer.current[yan]; window.scrollTo(0, y == null ? Math.min(window.scrollY, 60) : y); }, [yan]);
  return (
    <div className="ik2">
      <div className="af-seg ik2-s" role="tablist">{[["sol", solAd], ["sag", sagAd]].map(([k, ad]) => <button key={k} role="tab" aria-selected={yan === k} className={"af-seg-btn" + (yan === k ? " is-on" : "")} onClick={() => gec(k)}>{ad}</button>)}</div>
      <div className={"ik2-a" + (yan === "sol" ? " is-on" : "")} tabIndex={0}>{sol}</div>
      <div className={"ik2-b" + (yan === "sag" ? " is-on" : "")}>{sag}</div>
    </div>
  );
}
export const Yeniden = ({ onClick }) => { const lang = useLang(); return <button className="af-ghost" onClick={onClick}><RotateCcw size={16} /> {t(lang, "cl2.again")}</button>; };
