/* ============================================================
   APEXFLOW :: RAPOR — ölçülen beceriler
   XP emeği anlatır; burada yalnız ölçülen başarı var. Sekiz yeni soruya
   ulaşmayan beceri için hüküm verilmez, yeni gelen öğrenciye sayı uydurulmaz.
   Sayılar olcum.js'ten gelir.
============================================================ */
import React, { useMemo } from "react";
import { ArrowRight, ChevronRight, Timer } from "lucide-react";
import { GRAMMAR, MODULE_INFO } from "./catalog.js";
import { useLang, t, pick, qtypeLabel, rankFor } from "./i18n.js";
import { tierFor } from "./lib.js";
import { loadBeceri, loadDizin } from "./kaynak.js";
import { BICIM, adet, turAdi } from "./bicim.js";
import { YETER, GUN, yalinBec, beceriOzet } from "./ogren.js";
import { genelOzet, turOzet, beceriler, tasima, tempo, denemeKayit } from "./olcum.js";
import { kayitOku, alanOf } from "./oturum.js";
import { ModuleBar } from "./modules.jsx";
import { useLoad } from "./kelime.jsx";
import { becAdi } from "./okuma.jsx";
import { sinavAdi, kodAdi } from "./program.jsx";
import { KarneDugmesi } from "./karne.jsx";

const yer = (lang) => (lang === "en" ? "en-GB" : "tr-TR"), say = (n, lang) => n.toLocaleString(yer(lang));
const sureYaz = (s, lang) => (s < 60 ? t(lang, "rp.sn", { s }) : t(lang, "rp.dksn", { d: Math.floor(s / 60), s: s % 60 }));
const tarih = (ms, lang, o = {}) => new Date(ms).toLocaleDateString(yer(lang), { day: "numeric", month: "short", ...o });

/* bir satır: ad, ilk denemede başarı, belirsizlik payı; açınca nereden geldiği */
function Satir({ ad, not, o, bec, git, ek }) {
  const lang = useLang(), sec = o.sn && o.n ? Math.round(o.sn / o.n) : null;
  return (
    <details className="rp-s">
      <summary><span className="rp-a"><b>{ad}</b>{not ? <small>{not}</small> : null}{o.yeter ? null : <small>{t(lang, "rp.az")}</small>}</span>{o.yeter ? <span className="rp-y"><b>{t(lang, "common.pct", { p: o.yuzde })}</b><small>{t(lang, "rp.soru", { n: o.n })}</small></span> : <span className="rp-y is-az">{o.n}/{YETER}</span>}
        {o.yeter ? <span className="rp-bar" aria-hidden="true"><b style={{ width: o.ar[0] + "%" }} /><i style={{ left: o.ar[0] + "%", width: o.ar[1] - o.ar[0] + "%" }} /><u style={{ left: o.yuzde + "%" }} /></span> : null}</summary>
      <div className="rp-d">
        <p>{t(lang, o.yeter ? "rp.d_ilk" : o.n ? "rp.d_ilkAz" : "rp.d_ilkYok", { n: o.n, d: o.d, a: o.ar ? o.ar[0] : 0, b: o.ar ? o.ar[1] : 0 })}</p>
        {bec && o.son ? <p className="rp-n"><span>{t(lang, "rp.d_son", { n: o.son.length })}</span><span className="dots" role="img" aria-label={t(lang, "rp.d_sonAlt", { n: o.son.length, d: [...o.son].filter((c) => c === "1").length })}>{[...o.son].map((c, i) => <i key={i} className={c === "1" ? "is-ok" : "is-no"} />)}</span></p> : null}
        {bec && o.tn ? <p>{t(lang, "rp.d_tas", { n: o.tn, d: o.td })}</p> : null}
        {o.gn ? <p>{t(lang, "rp.d_gor", { n: o.gn, d: o.gd })}</p> : null}
        {sec ? <p>{t(lang, "rp.d_sn", { s: sureYaz(sec, lang) })}</p> : null}
        {ek || null}
        {git ? <button className="af-ghost" onClick={git}>{t(lang, "rp.calis")} <ArrowRight size={16} /></button> : null}
      </div>
    </details>
  );
}
/* yeterli verisi olmayan alt beceriler tek kartta: sayı var, oran yok */
function AzVeri({ l, ad }) {
  const lang = useLang();
  return <div className="rp-z"><p>{t(lang, "rp.azlar")}</p><ul>{l.map((x) => <li key={x.b}>{ad(x)} <b>{x.n}/{YETER}</b></li>)}</ul></div>;
}
const Bolum = ({ h, p, children }) => <section className="rp-b"><h2>{h}</h2>{p ? <p className="fine">{p}</p> : null}{children}</section>;

/* ana ekrandaki kısa özet: emek ve ölçüm yan yana, ayrıntı kendi sayfasında */
export function GelisimOzeti({ store, go }) {
  const lang = useLang(), { state } = store, { next, pct } = tierFor(state.xp), g = useMemo(() => genelOzet(state), [state.soru]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="af-report">
      <h2>{t(lang, "rep.title")}</h2>
      {state.total > 0 ? <KarneDugmesi store={store} /> : null}
      <button className="row rp-o" onClick={() => go("rapor", {})}><span className="row-t"><b>{pick(lang, MODULE_INFO.rapor.name, MODULE_INFO.rapor.name_en)}</b><small>{g.yeter ? t(lang, "rp.ozet", { n: say(g.n, lang), d: say(g.d, lang) }) : t(lang, g.n ? "rp.ozetAz" : "rp.ozetYok", { n: g.n, y: YETER })}</small></span>{g.yeter ? <span className="rp-y"><b>{t(lang, "common.pct", { p: g.yuzde })}</b></span> : null}<ArrowRight size={19} className="row-go" /></button>
      <div className="xpbox">
        <p><b>{say(state.xp, lang)} XP</b> <span>{next ? t(lang, "rep.toNext", { n: say(next - state.xp, lang), b: rankFor(next, lang) }) : t(lang, "rep.top")}</span></p>
        <span className="bar is-gold"><i style={{ width: pct + "%" }} /></span>
        <small>{t(lang, "rep.bandNote")}</small>
      </div>
      {state.focusMinutes ? <div className="af-report-focus"><Timer size={13} /> {t(lang, "rep.focus")} <b>{t(lang, "common.minute", { n: state.focusMinutes })}</b></div> : null}
    </section>
  );
}

export function RaporOdasi({ store, go, onBack }) {
  const lang = useLang(), { state } = store, plan = state.plan, sinav = plan && BICIM[plan.sinav] ? plan.sinav : null, alan = alanOf(plan), B = useLoad(() => loadBeceri().catch(() => null), []).v, ders = useLoad(() => loadDizin("ders").catch(() => []), []).v || [];
  const havuz = useLoad(() => Promise.all(["okuma", "dinleme"].map((x) => loadDizin(x).catch(() => []))).then((l) => l.map((d) => [...new Set(d.flatMap((m) => m.b || []))])), []).v || [[], []];
  const g = genelOzet(state), tas = tasima(state), tm = tempo(state), runs = denemeKayit(state), oku = beceriler(state, "okuma"), dinle = beceriler(state, "dinleme"), gram = beceriler(state, "ders"), kel = beceriler(state, "kelime"), gecmis = [...kayitOku(state).gecmis].reverse().slice(0, 7);
  const bas = <ModuleBar title={pick(lang, MODULE_INFO.rapor.name, MODULE_INFO.rapor.name_en)} sub={t(lang, "rp.sub")} onBack={onBack} />, seviye = state.level ? (state.test && state.test.lv === state.level ? t(lang, "rp.lvTest", { lv: state.level, d: state.test.d, n: state.test.n, t: tarih(state.test.t, lang, { month: "long" }) }) : t(lang, "rp.lvSec", { lv: state.level })) : null;
  const turler = sinav ? BICIM[sinav].b.filter((b) => b.tur[0] !== "@") : [], dersAd = (id) => { const d = ders.find((x) => x.id === id); return d ? pick(lang, d.tr, d.ad) : id; };
  const becSatir = (x, on) => <Satir key={x.b} ad={B ? becAdi(B, on ? yalinBec(x.b) : x.b, lang) : x.b} o={x} bec git={on ? () => go("listening", {}) : B && B.b[x.b] && B.b[x.b][2] ? () => go("grammar", { id: B.b[x.b][2] }) : null} />;
  const altBeceri = (l, on) => { if (!B) return null; const az = l.filter((x) => !x.yeter), var_ = new Set(l.map((x) => yalinBec(x.b))), y = havuz[on ? 1 : 0].filter((k) => B.b[k] && !var_.has(k)).map((k) => pick(lang, B.b[k][0], B.b[k][1]).toLocaleLowerCase(lang)); return <>{(az.length > 1 ? l.filter((x) => x.yeter) : l).map((x) => becSatir(x, on))}{az.length > 1 ? <AzVeri l={az} ad={(x) => becAdi(B, yalinBec(x.b), lang)} /> : null}{y.length ? <p className="fine">{t(lang, "rp.yok", { l: y.join("; ") })}</p> : null}</>; };
  const sayac = Object.entries(state.stats || {}).reduce((o, [k, v]) => { const a = /^s[ka]_/.test(k) ? k.slice(0, 2) : k, p = o[a] || { c: 0, t: 0 }; return { ...o, [a]: { c: p.c + ((v && v.c) || 0), t: p.t + ((v && v.t) || 0) } }; }, {}), sayacL = Object.entries(sayac).filter(([, v]) => v.t).sort((a, b) => b[1].t - a[1].t);
  const zayifKonu = Object.entries(state.topicStats || {}).map(([id, v]) => ({ id, n: v.seen || 0, p: v.seen ? Math.round((100 * v.correct) / v.seen) : 0, k: GRAMMAR.find((x) => x.id === id) })).filter((x) => x.k && x.n >= 6 && x.p < 60).sort((a, b) => a.p - b.p);
  const turNot = (b) => { const n = adet(b); return n ? t(lang, "rp.sinavda", { n }) : null; }, sinavSn = sinav && BICIM[sinav].dk && BICIM[sinav].n ? Math.round((BICIM[sinav].dk * 60) / BICIM[sinav].n) : null, yaz = Object.keys(state.done || {}).filter((k) => k.startsWith("writing:")).length, konus = (state.speaking && state.speaking.runs) || [], yoksuz = konus.filter((x) => x.y).length;
  if (!g.n && !runs.length && !sayacL.length) return <>{bas}<div className="dar"><section className="on"><h2>{t(lang, "rp.bosH")}</h2><p className="on-m">{t(lang, "rp.bosP", { y: YETER })}</p>{seviye ? <p className="fine">{seviye}</p> : null}<button className="af-q-next" onClick={() => go("bugun", {})}>{t(lang, "rp.bosGit")} <ArrowRight size={17} /></button></section></div></>;
  return (
    <>{bas}
      <div className="dar rp">
        <p className="lead">{t(lang, "rp.lede")}</p>
        <ul className="rp-u">
          <li>{g.n ? <b>{g.d}<i>/{g.n}</i></b> : <b className="is-yok">{t(lang, "rp.dahaYok")}</b>}<span>{t(lang, "rp.t_ilk")}</span></li>
          <li>{tas.n ? <b>{tas.d}<i>/{tas.n}</i></b> : <b className="is-yok">{t(lang, "rp.dahaYok")}</b>}<span>{t(lang, "rp.t_tas")}</span></li>
          <li>{g.gn ? <b>{g.gd}<i>/{g.gn}</i></b> : <b className="is-yok">{t(lang, "rp.dahaYok")}</b>}<span>{t(lang, "rp.t_gor")}</span></li>
        </ul>
        {seviye || tm ? <div className="rp-m">{seviye ? <p>{seviye}</p> : null}{tm ? <p>{t(lang, "rp.tempo", { a: sureYaz(tm.sn, lang), n: tm.n })}{sinavSn ? " " + t(lang, "rp.tempoS", { e: sinavAdi(sinav, lang), b: sureYaz(sinavSn, lang) }) : ""}</p> : null}</div> : null}
        {sinav ? <Bolum h={t(lang, "rp.turler", { e: sinavAdi(sinav, lang) })} p={t(lang, turler.some((b) => turOzet(state, sinav, b.tur, alan).yeter) ? "rp.pay" : "rp.payAz", { y: YETER })}>{turler.map((b) => { const o = turOzet(state, sinav, b.tur, alan), k = beceriOzet(state, `${sinav.toLowerCase()}-${b.tur}`); return <Satir key={b.tur} ad={pick(lang, ...b.ad)} not={turNot(b)} o={{ ...o, sn: k.n === o.n ? k.sn : 0, son: k.son, tn: k.tn, td: k.td }} bec git={() => go("tur", { exam: sinav, f: sinav.toLowerCase() + "-" + b.tur, alan: alan || undefined })} />; })}</Bolum> : null}
        {oku.length ? <Bolum h={t(lang, "rp.oku")} p={!sinav && oku.some((x) => x.yeter) ? t(lang, "rp.pay") : null}>{altBeceri(oku)}</Bolum> : null}
        {dinle.length ? <Bolum h={t(lang, "rp.dinle")}>{altBeceri(dinle, 1)}</Bolum> : null}
        {kel.length ? <Bolum h={t(lang, "rp.kelime")} p={t(lang, "rp.kelimeP")}>{(kel.filter((x) => !x.yeter).length > 1 ? kel.filter((x) => x.yeter) : kel).map((x) => <Satir key={x.b} ad={B ? becAdi(B, x.b, lang) : x.b} o={x} bec git={() => go("dosya", {})} />)}{B && kel.filter((x) => !x.yeter).length > 1 ? <AzVeri l={kel.filter((x) => !x.yeter)} ad={(x) => becAdi(B, x.b, lang)} /> : null}</Bolum> : null}
        {gram.length ? <Bolum h={t(lang, "rp.ders")} p={t(lang, "rp.dersP")}>{gram.slice(0, 8).map((x) => <Satir key={x.b} ad={dersAd(x.b.slice(5))} o={x} bec git={() => go("grammar", { id: x.b.slice(5) })} />)}{gram.length > 8 ? <p className="fine">{t(lang, "rp.dersCok", { n: gram.length - 8 })}</p> : null}</Bolum> : null}
        {zayifKonu.length ? <Bolum h={t(lang, "tp.weakHead")} p={t(lang, "tp.weakNote")}><div className="rows">{zayifKonu.map((x) => <button key={x.id} className="row" onClick={() => go("topics", { topicId: x.id })}><span className="row-t"><b className="en">{x.k.title}</b></span><span className="pr-m">{t(lang, "tp.acc", { p: x.p })}</span><ChevronRight size={18} className="row-go" /></button>)}</div></Bolum> : null}
        {runs.length ? <Bolum h={t(lang, "rp.deneme")} p={t(lang, "rp.denemeP")}><ul className="rp-l">{runs.map((r, i) => <li key={i}><span><b>{pick(lang, r.ad, r.en || r.ad)}</b><small>{[tarih(r.t, lang), r.ilk ? t(lang, "rp.exIlk") : r.kip === "sinav" ? t(lang, "rp.exNo", { n: r.no }) : t(lang, "rp.exPr"), r.sn ? t(lang, "common.minute", { n: Math.max(1, Math.round(r.sn / 60)) }) : null].filter(Boolean).join(", ")}</small></span><b className={r.ilk ? "" : "is-yok"}>{r.p != null ? t(lang, "rp.puan", { p: say(r.p, lang) }) : `${r.d}/${r.n}`}</b></li>)}</ul></Bolum> : null}
        {gecmis.length ? <Bolum h={t(lang, "rp.oturum")}><ul className="rp-l">{gecmis.map((x, i) => <li key={i}><span><b>{x.kod === "tani" ? t(lang, "gu.tani") : kodAdi([x.s, x.kod], lang)}</b><small>{[tarih(x.g * GUN, lang, { timeZone: "UTC" }), sinavAdi(x.s, lang), x.t && x.kod !== "tani" ? t(lang, "rp.eskiSet") : null].filter(Boolean).join(", ")}</small></span><b className={x.n && !(x.t && x.kod !== "tani") ? "" : "is-yok"}>{x.n ? `${x.d}/${x.n}` : t(lang, x.a ? "rp.gecildi" : "gu.ok")}</b></li>)}</ul></Bolum> : null}
        <Bolum h={t(lang, "rp.yk")} p={t(lang, "rp.ykP", { y: yaz, k: konus.length - yoksuz, m: yoksuz, s: Object.keys(state.sahne || {}).length })} />
        {sayacL.length ? <details className="rp-k"><summary>{t(lang, "rp.log")}</summary><p className="fine">{t(lang, "rp.logP")}</p><ul className="rp-l">{sayacL.map(([k, v]) => { const m = /^pk:(\w+?)-(\w+)$/.exec(k); return <li key={k}><span>{m ? `${sinavAdi(m[1].toUpperCase(), lang)}, ${pick(lang, ...turAdi(m[1].toUpperCase(), m[2]))}` : qtypeLabel(lang, k)}</span><b className="is-yok">{v.c}/{v.t}</b></li>; })}</ul></details> : null}
        <details className="rp-k"><summary>{t(lang, "rp.nasil")}</summary><p>{t(lang, "rp.nasil1", { y: YETER })}</p><p>{t(lang, "rp.nasil2")}</p><p>{t(lang, "rp.nasil3")}</p></details>
      </div>
    </>
  );
}
