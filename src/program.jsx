/* ============================================================
   APEXFLOW :: PROGRAM + RESMÎ KAYNAKLAR
   Program: sınava, alana, hedef puana, tarihe ve günlük süreye göre çalışma.
   Günün oturumu bugun.jsx'te; burada günün geri kalanı ve haftanın önizlemesi var.
   İşler kendiliğinden işaretlenir; hiçbir şey elle tıklanmaz.
============================================================ */
import React, { useState, useMemo } from "react";
import { Check, ArrowRight, CalendarDays, ExternalLink, Repeat, BookOpen, GraduationCap, Headphones, Mic, PenLine, ClipboardList, NotebookPen, TextCursorInput, FileText, FolderOpen, Languages, Ear, Target, Drama } from "lucide-react";
import { dayKey, buildVocabSession } from "./lib.js";
import { useLang, t, pick } from "./i18n.js";
import { VOCAB } from "./catalog.js";
import { load } from "./kaynak.js";
import { IS, DAKIKA, gunIsleri, destek, bitti, isDk } from "./plan.js";
import { BICIM, turAdi } from "./bicim.js";
import { onizle } from "./oturum.js";
import { kaynaklar, denemeler } from "./dizinler.js";
import { ModuleBar } from "./modules.jsx";
import { useLoad, Loading } from "./kelime.jsx";

export const SINAVLAR = [["YDS", "YDS"], ["YOKDIL", "YÖKDİL"], ["IELTS", "IELTS"], ["TOEFL", "TOEFL iBT"], ["GENEL", null]];
const SIMGE = { oturum: CalendarDays, tur: Target, kelime: Repeat, cumle: TextCursorInput, oku: BookOpen, defter: NotebookPen, gramer: GraduationCap, dinle: Headphones, konus: Mic, sahne: Drama, yaz: PenLine, deneme: ClipboardList, cloze: FileText, acloze: FileText, restate: FileText, paracomp: FileText, oddout: FileText, dialogue: FileText, translate: Languages, makale: BookOpen, dosya: FolderOpen, baglac: FileText, sesler: Ear };
const vadeli = (state, now = Date.now()) => Object.values(state.yanlis || {}).filter((m) => m.due <= now).length;
const gunFark = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
const isAdi = (k, lang) => t(lang, "pr.is." + k);
const tarihYaz = (d, lang, o) => new Date(d + "T12:00:00").toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", o || { day: "numeric", month: "long" });

const isGit = (k, state, go) => go(IS[k][0], IS[k][0] === "kitaplik" ? {} : { level: state.level, exam: state.plan && state.plan.sinav !== "GENEL" ? state.plan.sinav : undefined, field: state.plan && state.plan.alan });
export const bugunku = (state) => { const g = dayKey(); return state.daily && state.daily.date === g ? state.daily : {}; };
/* çözülmemiş denemeler: programın deneme günü ancak bunlar bitene kadar gelir */
export const acikDenemeler = (dizin, state) => { const p = state.plan || {}, r = new Set(((state.deneme && state.deneme.runs) || []).map((x) => x.id)); return (dizin || []).filter((d) => d.sinav === p.sinav && (!d.alan || d.alan === (p.alan || "sosyal")) && !r.has(d.id)); };
export const denemeVar = (dizin, state) => !state.plan || !dizin || acikDenemeler(dizin, state).length > 0;

/* ana ekranda günün oturumundan sonrası: kelimeler, uzun günlerin öteki işleri, isteğe bağlı destek */
export function GununKalani({ store, go }) {
  const lang = useLang(), { state } = store, daily = bugunku(state), plan = state.plan, vade = vadeli(state), diz = useLoad(denemeler, []);
  const isler = gunIsleri(plan, new Date(), vade, denemeVar(diz.v, state)).filter((k) => k !== "oturum"), uzun = isler.length > 0, l = uzun ? (isler.includes("kelime") ? isler : ["kelime", ...isler]) : ["kelime", ...(vade ? ["defter"] : [])], kalan = isler.filter((k) => !bitti(daily, k)), ek = destek(plan);
  const s = useMemo(() => buildVocabSession(state.srs, VOCAB, state.level || "A1"), [state.srs, state.level]), kelime = s.dueTotal ? t(lang, "ev.words", { n: s.dueTotal }) : s.freshCount ? t(lang, "ev.wordsNew", { n: s.freshCount }) : t(lang, "ev.wordsOk");
  return (
    <section className="pr-h">
      <div className="pr-hh"><h2>{t(lang, uzun ? "ev.rest" : "ev.extra")}</h2><button className="pr-l" onClick={() => go("program", {})}>{t(lang, plan ? "pr.edit" : "pr.setup")} <ArrowRight size={15} /></button></div>
      <div className="rows">{l.map((k) => { const Icon = SIMGE[k] || FileText, ok = bitti(daily, k); return <button key={k} className={"row pr-r" + (ok ? " is-done" : "")} onClick={() => isGit(k, state, go)}>
        <span className="pr-i">{ok ? <Check size={18} /> : <Icon size={18} />}</span><span className="row-t"><b>{k === "kelime" ? t(lang, "review.title") : isAdi(k, lang)}</b>{k === "kelime" ? <small>{kelime}</small> : k === "defter" && vade ? <small>{t(lang, "ev.miss", { n: vade })}</small> : null}</span><span className="pr-m">{t(lang, "common.minute", { n: isDk(k) })}</span></button>; })}</div>
      {uzun ? <p className="fine">{kalan.length ? t(lang, "pr.rest", { n: isler.length - kalan.length, a: isler.length, m: kalan.reduce((a, k) => a + isDk(k), 0) }) : t(lang, "pr.done")}</p> : null}
      {ek.length ? <div className="ev-d"><h3>{t(lang, "ev.support")}</h3><p className="fine">{t(lang, "ev.supportNote", { e: sinavAdi(plan.sinav, lang) })}</p><div className="sx-chips">{ek.map((k) => { const Icon = SIMGE[k]; return <button key={k} className="sx-chip" onClick={() => isGit(k, state, go)}><Icon size={16} /> {isAdi(k, lang)}</button>; })}</div></div> : null}
    </section>
  );
}
export const sinavAdi = (k, lang) => (SINAVLAR.find((x) => x[0] === k) || [])[1] || t(lang, "pr.general");
/* rotasyondaki bir başlığın adı */
export const kodAdi = ([s, kod], lang) => (kod[0] === "p" ? pick(lang, ...turAdi(s, kod.slice(2))) : t(lang, "pr.k_" + kod[0]));
/* hedef puan: resmî ölçekte, isteğe bağlı */
export const HEDEF = { YDS: [50, 55, 60, 65, 70, 75, 80, 85, 90], YOKDIL: [50, 55, 60, 65, 70, 75, 80, 85, 90], IELTS: [5, 5.5, 6, 6.5, 7, 7.5, 8], TOEFL: [3, 3.5, 4, 4.5, 5, 5.5, 6] };
export function hedefNotu(p, lang) { if (!p.hedef) return null; return ["YDS", "YOKDIL"].includes(p.sinav) ? t(lang, "pr.hedefYds", { p: p.hedef, n: Math.ceil(p.hedef / 1.25) }) : t(lang, "pr.hedef" + p.sinav); }

/* hedef puan, günlük süre, sınav tarihi: programda ve ilk açılışta aynı form. Hepsi isteğe bağlı; kisa: ilk açılışta yalnız en yakın tarihler */
export function HedefFormu({ p, degis, takvim, kisa }) {
  const lang = useLang(), bugun = dayKey(), sinavlar = ((takvim && takvim.s) || []).filter((x) => x.id === p.sinav && x.t >= bugun).sort((a, b) => (a.t < b.t ? -1 : 1));
  return (
    <>
        {HEDEF[p.sinav] ? <div><span className="sx-cap">{t(lang, "pr.hedef")}</span><select className="af-select pr-d" value={p.hedef || ""} onChange={(e) => degis({ hedef: e.target.value ? +e.target.value : undefined })} aria-label={t(lang, "pr.hedef")}><option value="">{t(lang, "pr.hedefYok")}</option>{HEDEF[p.sinav].map((x) => <option key={x} value={x}>{x.toLocaleString(lang === "en" ? "en-GB" : "tr-TR", { minimumFractionDigits: p.sinav === "IELTS" ? 1 : 0 })}</option>)}</select>{p.hedef ? <p className="fine">{hedefNotu(p, lang)}</p> : null}</div> : null}
        <div>{kisa && p.sinav === "GENEL" ? null : <span className="sx-cap">{t(lang, "pr.howlong")}</span>}<div className="af-seg" role="group" aria-label={t(lang, "pr.howlong")}>{DAKIKA.map((d) => <button key={d} className={"af-seg-btn" + (p.dk === d ? " is-on" : "")} aria-pressed={p.dk === d} onClick={() => degis({ dk: d })}>{t(lang, "common.minute", { n: d })}</button>)}</div></div>
        {p.sinav !== "GENEL" || p.tarih ? <div><span className="sx-cap">{t(lang, "pr.when")}</span>
          {sinavlar.length ? <><div className="rows pr-c">{sinavlar.slice(0, kisa ? 4 : 8).map((x) => { const ac = x.b && x.b[0] <= bugun && x.b[1] >= bugun, gec = x.b && x.b[1] < bugun; return <button key={x.ad} className={"row" + (p.tarih === x.t ? " is-sec" : "")} aria-pressed={p.tarih === x.t} onClick={() => degis({ tarih: x.t })}><CalendarDays size={20} /><span className="row-t"><b>{x.ad}</b><small>{tarihYaz(x.t, lang, { day: "numeric", month: "long", weekday: "long" })}. {gec ? t(lang, "pr.closed") : ac ? t(lang, "pr.open", { b: tarihYaz(x.b[1], lang) }) : t(lang, "pr.apply", { a: tarihYaz(x.b[0], lang), b: tarihYaz(x.b[1], lang) })}</small></span>{p.tarih === x.t ? <span className="row-ok"><Check size={15} /></span> : <span className="pr-m">{t(lang, "pr.days", { n: gunFark(bugun, x.t) })}</span>}</button>; })}</div>
            <p className="fine">{t(lang, "pr.cal", { d: tarihYaz(takvim.guncel, lang, { day: "numeric", month: "long", year: "numeric" }) })} <a href={takvim.kaynak} target="_blank" rel="noreferrer">ÖSYM</a></p></>
            : <input type="date" className="af-select pr-d" min={bugun} value={p.tarih || ""} onChange={(e) => degis({ tarih: e.target.value })} aria-label={t(lang, "pr.when")} />}</div> : null}
    </>
  );
}

export function PlanRoom({ store, go, onBack }) {
  const lang = useLang(), { state } = store, takvim = useLoad(() => load("takvim.json").catch(() => null), []);
  const [p, setP] = useState(state.plan || { sinav: "YDS", tarih: "", dk: 20 }), bugun = dayKey(), kayitli = JSON.stringify(state.plan) === JSON.stringify(p), K = useLoad(() => kaynaklar().catch(() => null), []), diz = useLoad(denemeler, []);
  const degis = (o) => { const y = { ...p, ...o }; setP(y); store.setPlan(y); };
  const kalan = p.tarih && p.tarih >= bugun ? gunFark(bugun, p.tarih) : null;
  const dv = denemeVar(diz.v, { ...state, plan: p }), hafta = useMemo(() => { const g = new Date(), l = onizle(state, K.v, p, 7); let k = 0; return Array.from({ length: 7 }, (_, i) => { const d = new Date(g.getFullYear(), g.getMonth(), g.getDate() + i), isler = gunIsleri(p, d, 0, dv); return { d, isler, ot: isler.includes("oturum") ? l[k++] : null }; }); }, [p.sinav, p.dk, p.alan, K.v, dv, state.oturum]); // eslint-disable-line react-hooks/exhaustive-deps
  /* sınava kadar her işten kaç kez: deneme saatleri elde olan denemelerle sınırlıdır */
  const toplam = useMemo(() => { if (!kalan) return null; const say = {}, g = new Date(); let saat = diz.v ? Math.ceil(acikDenemeler(diz.v, { ...state, plan: p }).reduce((a, d) => a + d.sure, 0) / 3600) : 0; for (let i = 0; i < Math.min(kalan, 400); i++) { const l = gunIsleri(p, new Date(g.getFullYear(), g.getMonth(), g.getDate() + i), 0, saat > 0); if (l.includes("deneme")) saat--; for (const k of l) say[k] = (say[k] || 0) + 1; } return (k) => say[k] || 0; }, [kalan, p.sinav, p.dk, p.alan, diz.v]), ek = destek(p); // eslint-disable-line react-hooks/exhaustive-deps
  const say = (n) => n.toLocaleString(lang === "en" ? "en-GB" : "tr-TR");
  return (
    <>
      <ModuleBar title={t(lang, "pr.title")} sub={kalan != null ? t(lang, "pr.left", { e: (SINAVLAR.find((x) => x[0] === p.sinav) || [])[1] || t(lang, "pr.exam"), n: kalan }) : null} onBack={onBack} />
      <div className="sx-ready pr-s">
        <div><span className="sx-cap">{t(lang, "pr.which")}</span><div className="sx-chips">{SINAVLAR.map(([k, ad]) => <button key={k} className={"sx-chip" + (p.sinav === k ? " is-on" : "")} aria-pressed={p.sinav === k} onClick={() => degis({ sinav: k, tarih: p.sinav === k ? p.tarih : "", ...(p.sinav === k ? {} : { hedef: undefined }) })}>{ad || t(lang, "pr.general")}</button>)}</div>
          {p.sinav === "YOKDIL" ? <><span className="sx-cap pr-al">{t(lang, "pr.field")}</span><div className="sx-chips" role="group" aria-label={t(lang, "pr.field")}>{BICIM.YOKDIL.alan.map(([k, tr, en]) => <button key={k} className={"sx-chip" + ((p.alan || "sosyal") === k ? " is-on" : "")} aria-pressed={(p.alan || "sosyal") === k} onClick={() => degis({ alan: k })}>{pick(lang, tr, en)}</button>)}</div></> : null}</div>
        <HedefFormu p={p} degis={degis} takvim={takvim.v} />
      </div>
      {toplam ? <section className="pr-t"><h2>{t(lang, "pr.until")}</h2><ul>{[["oturum", toplam("oturum"), "pr.uo"], ["soru", toplam("oturum") * 9 + toplam("tur") * 8, "pr.us"], ["kelime", toplam("kelime") * 14, "pr.uw"], ["deneme", toplam("deneme"), "pr.ud"]].filter((x) => x[1] > 0).map(([k, n, l]) => <li key={k}><b>{say(n)}</b><span>{t(lang, l)}</span></li>)}</ul><p className="fine">{t(lang, "pr.untilNote")}</p></section> : null}
      <section className="pr-w"><h2>{t(lang, "pr.week")}</h2>{hafta.map(({ d, isler, ot }, i) => <div key={i} className="pr-g"><b>{i ? d.toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { weekday: "long" }) : t(lang, "pr.todayD")}</b><span>{isler.map((k, y) => { const x = k === "oturum" && ot ? kodAdi(ot, lang) : isAdi(k, lang); return <React.Fragment key={k}>{y === 0 ? <strong>{x}</strong> : ", " + (lang === "tr" ? x.toLocaleLowerCase("tr") : x[0].toLowerCase() + x.slice(1))}</React.Fragment>; })}</span><small>{t(lang, "common.minute", { n: isler.reduce((a, k) => a + isDk(k), 0) })}</small></div>)}{ek.length ? <p className="fine">{t(lang, "pr.optional", { l: ek.map((k) => isAdi(k, lang).toLocaleLowerCase(lang)).join(", ") })}. {["YDS", "YOKDIL"].includes(p.sinav) ? t(lang, "pr.optionalNote") : null}</p> : null}</section>
      {kayitli ? <p className="fine" role="status">{t(lang, "pr.saved")}</p> : null}
    </>
  );
}

/* ---------- Resmî Kaynaklar ---------- */
export function LinksRoom({ onBack }) {
  const lang = useLang(), v = useLoad(() => load("linkler.json"), []);
  return (
    <><ModuleBar title={t(lang, "lk.title")} sub={t(lang, "lk.sub")} onBack={onBack} />
      {!v.v ? <Loading err={v.err} retry={v.retry} /> : v.v.g.map((g) => <section key={g.ad} className="group"><h2>{pick(lang, g.ad, g.en)}</h2><div className="rows">{g.l.map((x) => <a key={x.u} className="row lk" href={x.u} target="_blank" rel="noreferrer"><span className="row-t"><b>{pick(lang, x.ad, x.en)}</b><small>{pick(lang, x.n, x.ne)}</small></span><ExternalLink size={17} className="row-go" /></a>)}</div></section>)}
      {v.v ? <p className="fine kt-src">{t(lang, "lk.checked", { d: tarihYaz(v.v.guncel, lang, { day: "numeric", month: "long", year: "numeric" }) })}</p> : null}</>
  );
}
