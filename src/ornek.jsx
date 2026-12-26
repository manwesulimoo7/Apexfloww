/* ============================================================
   APEXFLOW :: ÖRNEK CEVAP VE ÖZ DEĞERLENDİRME
   Konuşma, mikrofon ve yapay zekâ olmadan da çalışılabilsin diye:
   önce kendin cevaplarsın, sonra örneği açar, cevabının düzenini
   kendin işaretlersin. Burada hiçbir şey ölçülmez; ekran bunu söyler.
   İçerik: kaynak/konusma · saf mantık: konusma.js
============================================================ */
import React, { useState, useEffect, useMemo, useRef } from "react";
import { ArrowRight, Eye, EyeOff, Lightbulb, Play, Pause, RotateCcw, Volume2 } from "lucide-react";
import { speak, stopSpeak, speechSupported } from "./lib.js";
import { useLang, t, pick } from "./i18n.js";
import { adimlar, kontrolListe, eksikParca, enZayif, yeterli, GENEL_OLCUT } from "./konusma.js";
import { Metin, SesliOku, Sozlukce } from "./metin.jsx";
import { Say } from "./kelime.jsx";
import { Bicim } from "./calis.jsx";
import { SupportEndCard } from "./modules.jsx";

const sesAyar = (store) => store.state.settings.spkVoice || "en-GB";
export const sureMetin = (lang, sn) => { const s = Math.round(sn), d = Math.floor(s / 60); return [d ? t(lang, "common.minute", { n: d }) : null, s % 60 || !d ? t(lang, "kn.sec", { n: s % 60 }) : null].filter(Boolean).join(" "); };
const metinler = (l) => l.flatMap((a) => (a.or || []).map((x) => x[1]));

export function KonuKarti({ card }) {
  return (
    <div className="sx-card">
      <p className="sx-card-h">{card.card}</p>
      <p>You should say:</p>
      <ul>{card.say.map((x) => <li key={x}>{x}</li>)}</ul>
      <p>{card.last}</p>
    </div>
  );
}

/* ---------- örnek cevap: her parçanın yanında cevapta ne işe yaradığı ---------- */
function OrnekCevap({ a, w = [], store, go, kaynak }) {
  const lang = useLang(), p = useMemo(() => a.or.map((x) => x[1]), [a]), madde = a.card ? kontrolListe(a) : null;
  const et = a.or.map(([k]) => (madde ? [madde[+k - 1][1], "en"] : [t(lang, "kn.p_" + k), lang]));
  return (
    <div className={"oc" + (madde ? " is-kart" : "")}>
      <Metin p={p} et={et} w={w} store={store} go={go} kaynak={kaynak} ses={sesAyar(store)} sade />
      <SesliOku p={p} ses={sesAyar(store)} />
    </div>
  );
}
export function OrnekAc({ a, ...P }) {
  const lang = useLang(), [acik, setAcik] = useState(false);
  if (!a || !a.or) return null;
  return acik ? <OrnekCevap a={a} {...P} /> : <button className="af-ghost oc-ac" onClick={() => setAcik(true)}><Eye size={16} /> {t(lang, "kn.show")}</button>;
}
export const Ipucu = ({ i }) => { const lang = useLang(); return i ? <p className="oc-i"><Lightbulb size={18} /><span><Bicim>{pick(lang, i[0], i[1])}</Bicim></span></p> : null; };
/* konunun kalıpları ve ipucu */
export function SetSonu({ set, l, store }) {
  const lang = useLang();
  return <><Ipucu i={set.i} />{set.w ? <Sozlukce w={set.w} p={metinler(l)} lv="B2" store={store} kaynak={"kn:" + set.id} baslik={t(lang, "kn.phrases")} /> : null}</>;
}

/* ---------- örneklerle çalış: önce soru, sonra örnek ---------- */
export function Ornekler({ mode, set, store, go, onKonus }) {
  const lang = useLang(), l = useMemo(() => adimlar(set.p2 ? "full" : "interview", set), [set]), bol = [...new Set(l.map((a) => a.part))], [b, setB] = useState(mode === "part2" ? 2 : bol[0]);
  useEffect(() => { window.scrollTo(0, 0); }, [b]);
  return (
    <div className="oc-s">
      <p className="lead">{t(lang, "kn.lead")}</p>
      {bol.length > 1 ? <div className="af-seg oc-b" role="tablist">{bol.map((x) => <button key={x} role="tab" aria-selected={b === x} className={"af-seg-btn" + (b === x ? " is-on" : "")} onClick={() => setB(x)}>Part {x}</button>)}</div> : null}
      <ol className="oc-l">{l.filter((a) => a.part === b).map((a) => (
        <li key={a.q}>
          {a.card ? <KonuKarti card={a.card} /> : <>{a.follow ? <p className="oc-f">{t(lang, "kn.follow")}</p> : null}<div className="oc-q"><Say text={a.q} accent={sesAyar(store)} /><p className="en" lang="en">{a.q}</p></div></>}
          <OrnekAc a={a} w={set.w} store={store} go={go} kaynak={"kn:" + set.id} />
        </li>))}</ol>
      <SetSonu set={set} l={l} store={store} />
      <button className="af-q-next oc-go" onClick={onKonus}>{t(lang, "kn.goSpeak")} <ArrowRight size={17} /></button>
    </div>
  );
}

/* ---------- öbek öbek: uzun cümleyi anlam öbekleriyle akılda tut ----------
   Öbek okunur, ardından onu söyleyecek kadar sessizlik bırakılır; sonunda cümlenin bütünü gelir */
const sozSuresi = (x) => Math.max(1100, x.split(" ").length * 480);
export function ObekSatiri({ b, ses, gizli, no }) {
  const lang = useLang(), [at, setAt] = useState(null), n = useRef(0), oku = (x, son) => speak(x, { lang: ses, rate: 0.9, onend: son });   // at: [öbek ya da -1, "ses" | "sen"]
  const dur = () => { n.current++; stopSpeak(); setAt(null); };
  useEffect(() => () => { n.current++; stopSpeak(); }, []);
  const basla = (bolum) => {
    dur(); const k = n.current, canli = () => k === n.current;
    const sira = (i) => { if (!canli()) return; if (i >= b.length) { setAt(null); return; } setAt([i, "ses"]); oku(b[i], () => { if (!canli()) return; setAt([i, "sen"]); setTimeout(() => sira(i + 1), sozSuresi(b[i])); }); };
    if (bolum) sira(0); else { setAt([-1, "ses"]); oku(b.join(" "), () => canli() && setAt(null)); }
  };
  if (!speechSupported()) return <p className="ob en" lang="en">{b.join(" ")}</p>;
  return (
    <>
      <p className={"ob en" + (gizli ? " is-gizli" : "")} lang="en">{no ? <b className="dn-qn">{no}</b> : null}{b.map((x, i) => <React.Fragment key={i}><span className={at && (at[0] === i || at[0] === -1) ? "is-" + at[1] : ""}>{x}</span> </React.Fragment>)}</p>
      <div className="ob-d">
        <button className="af-ghost" onClick={() => (at && at[0] >= 0 ? dur() : basla(1))}>{at && at[0] >= 0 ? <Pause size={15} /> : <Play size={15} />} {t(lang, at && at[1] === "sen" ? "kn.c.turn" : "kn.c.play")}</button>
        <button className="af-ghost" onClick={() => basla(0)}><Volume2 size={15} /> {t(lang, "kn.c.whole")}</button>
      </div>
    </>
  );
}
export function ObekCalis({ set, store, onKonus }) {
  const lang = useLang(), [gizli, setGizli] = useState(false);
  return (
    <div className="oc-s">
      <p className="lead">{t(lang, "kn.c.lead")}</p>
      <button className="af-ghost oc-ac" aria-pressed={gizli} onClick={() => setGizli(!gizli)}>{gizli ? <Eye size={16} /> : <EyeOff size={16} />} {t(lang, gizli ? "kn.c.show" : "kn.c.hide")}</button>
      <ol className="ob-l">{set.b.map((b, i) => <li key={i}><ObekSatiri b={b} no={i + 1} ses={sesAyar(store)} gizli={gizli} /></li>)}</ol>
      <Ipucu i={set.i} />
      <button className="af-q-next oc-go" onClick={onKonus}>{t(lang, "kn.c.go")} <ArrowRight size={17} /></button>
    </div>
  );
}

/* ---------- mikrofonsuz denemenin sonu: örnekle karşılaştır, kendini değerlendir ---------- */
const GIT = { kelime: ["dosya", {}], dil: ["grammar", {}], ses: ["sesler", {}] };
export function OzRapor({ cfg, set, answers, store, go, xp, onAgain, onYine, onBack }) {
  const lang = useLang(), { mode } = cfg, l = useMemo(() => adimlar(mode, set), [mode, set]);
  const [isaret, setIsaret] = useState({}), [genel, setGenel] = useState({}), kayit = useRef(null), yazildi = useRef(false);
  const sn = answers.reduce((a, x) => a + (x.dur || 0), 0), yeter = yeterli(mode, sn);
  if (kayit.current == null) kayit.current = Date.now();
  useEffect(() => {                                       // yeterince sürdüyse bir kez yazılır; ölçüm yok, yalnız süre
    if (yazildi.current || !yeter) return; yazildi.current = true;
    store.recordSpeaking({ d: kayit.current, m: mode, s: set.id, y: 1, sn: Math.round(sn) });
    store.markDone("speakexam:" + mode + ":" + set.id); store.touchStreak(); store.addXp(Math.round(xp / 2), 4);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const sec = (k, v) => { const o = { ...genel, [k]: v }; setGenel(o); if (yeter) store.setAlan("speaking", (s) => ({ ...s, runs: ((s && s.runs) || []).map((r) => (r.d === kayit.current ? { ...r, o } : r)) })); };
  const bas = (i, k) => setIsaret((x) => { const e = x[i] || []; return { ...x, [i]: e.includes(k) ? e.filter((y) => y !== k) : [...e, k] }; });
  const hazir = GENEL_OLCUT.every((k) => genel[k] != null), z = enZayif(genel), eksik = eksikParca(l, isaret);
  return (
    <div className="sx-report">
      <p className="sx-verdict">{t(lang, l.length > 1 ? "kn.r.head" : "kn.r.head1", { n: l.length, s: sureMetin(lang, sn) })}</p>
      <p className="sx-fine">{t(lang, yeter ? "kn.r.note" : "kn.r.short")}</p>
      <section>
        <h3>{t(lang, l.length > 1 ? "kn.r.answers" : "kn.r.answer")}</h3><p className="sx-fine">{t(lang, l.length > 1 ? "kn.r.answersP" : "kn.r.answerP")}</p>
        {l.map((a, i) => { const k = kontrolListe(a), e = isaret[i] || []; return (
          <details key={i} className="sx-take" open={l.length === 1 || undefined}>
            <summary><span className="sx-take-q">{a.q}</span><span className="sx-take-n">{e.length ? `${e.length}/${k.length}` : sureMetin(lang, (answers[i] || {}).dur || 0)}</span></summary>
            <ul className="oz-k">{k.map(([ad, metin]) => <li key={ad}><label><input type="checkbox" checked={e.includes(ad)} onChange={() => bas(i, ad)} /> <span className={metin ? "en" : ""} lang={metin ? "en" : undefined}>{metin || t(lang, "kn.k_" + ad)}</span></label></li>)}</ul>
            <OrnekAc a={a} w={set.w} store={store} go={go} kaynak={"kn:" + set.id} />
          </details>); })}
      </section>
      <section>
        <h3>{t(lang, "kn.r.all")}</h3>
        <div className="oz-g">{GENEL_OLCUT.map((k) => (
          <div key={k}><p id={"oz-" + k}><b>{t(lang, "kn.g_" + k)}</b><span>{t(lang, "kn.q_" + k)}</span></p><div className="af-seg" role="radiogroup" aria-labelledby={"oz-" + k}>{[2, 1, 0].map((v) => <button key={v} role="radio" aria-checked={genel[k] === v} className={"af-seg-btn" + (genel[k] === v ? " is-on" : "")} onClick={() => sec(k, v)}>{t(lang, "kn.v" + v)}</button>)}</div></div>))}</div>
      </section>
      <section aria-live="polite">
        <h3>{t(lang, "kn.r.next")}</h3>
        {hazir ? <div className="oz-s"><p>{t(lang, "kn.a_" + (z || "yok"))}</p>{eksik && eksik[2] > 1 ? <p>{t(lang, "kn.a_eksik", { x: t(lang, "kn.k_" + eksik[0]), m: eksik[1], n: eksik[2] })}</p> : null}
          {z === "akis" ? <button className="af-q-next" onClick={onYine}><RotateCcw size={16} /> {t(lang, "kn.b_akis")}</button> : z ? <button className="af-q-next" onClick={() => go(...GIT[z])}>{t(lang, "kn.b_" + z)} <ArrowRight size={16} /></button> : null}</div>
          : <p className="sx-fine">{t(lang, "kn.r.wait")}</p>}
      </section>
      <section><SetSonu set={set} l={l} store={store} /></section>
      <SupportEndCard store={store} />
      <div className="af-result-row">
        <button className={hazir && !z ? "af-q-next" : "af-ghost"} onClick={onAgain}><RotateCcw size={15} /> {t(lang, "sx.again")}</button>
        <button className="af-ghost" onClick={onBack}>{t(lang, "common.backCatalog")}</button>
      </div>
    </div>
  );
}
