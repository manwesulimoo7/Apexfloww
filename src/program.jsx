/* ============================================================
   APEXFLOW :: PROGRAM + RESMÎ KAYNAKLAR
   Program: sınava, tarihe ve günlük süreye göre bugünün işleri.
   İşler kendiliğinden işaretlenir; hiçbir şey elle tıklanmaz.
============================================================ */
import React, { useState, useMemo } from "react";
import { Check, ArrowRight, CalendarDays, ExternalLink, Repeat, BookOpen, GraduationCap, Headphones, Mic, PenLine, ClipboardList, NotebookPen, TextCursorInput, FileText, Languages, Ear } from "lucide-react";
import { dayKey } from "./lib.js";
import { useLang, t, pick } from "./i18n.js";
import { load } from "./kaynak.js";
import { IS, DAKIKA, gunIsleri, bitti, isDk } from "./plan.js";
import { ModuleBar } from "./modules.jsx";
import { useLoad, Loading } from "./kelime.jsx";

export const SINAVLAR = [["YDS", "YDS"], ["YOKDIL", "YÖKDİL"], ["IELTS", "IELTS"], ["TOEFL", "TOEFL iBT"], ["GENEL", null]];
const SIMGE = { kelime: Repeat, cumle: TextCursorInput, oku: BookOpen, defter: NotebookPen, gramer: GraduationCap, dinle: Headphones, konus: Mic, yaz: PenLine, deneme: ClipboardList, cloze: FileText, acloze: FileText, restate: FileText, paracomp: FileText, oddout: FileText, dialogue: FileText, translate: Languages, makale: BookOpen, baglac: FileText, matris: BookOpen, sesler: Ear };
const vadeli = (state, now = Date.now()) => Object.values(state.yanlis || {}).filter((m) => m.due <= now).length;
const gunFark = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
const isAdi = (k, lang) => t(lang, "pr.is." + k);
const tarihYaz = (d, lang, o) => new Date(d + "T12:00:00").toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", o || { day: "numeric", month: "long" });

/* ana ekranda bugünün işleri */
export function TodayPlan({ store, go }) {
  const lang = useLang(), { state } = store, bugun = dayKey(), daily = state.daily && state.daily.date === bugun ? state.daily : {};
  const isler = gunIsleri(state.plan, new Date(), vadeli(state)), n = isler.filter((k) => bitti(daily, k)).length, dk = isler.filter((k) => !bitti(daily, k)).reduce((a, k) => a + isDk(k), 0);
  const kalan = state.plan && state.plan.tarih ? gunFark(bugun, state.plan.tarih) : null, ad = state.plan && (SINAVLAR.find((x) => x[0] === state.plan.sinav) || [])[1];
  return (
    <section className="pr-h">
      <div className="pr-hh"><h2>{t(lang, "pr.today")}</h2><button className="pr-l" onClick={() => go("program", {})}>{!state.plan ? t(lang, "pr.setup") : kalan != null && kalan >= 0 ? t(lang, "pr.left", { e: ad || t(lang, "pr.exam"), n: kalan }) : t(lang, "pr.edit")} <ArrowRight size={15} /></button></div>
      <div className="rows">{isler.map((k) => { const Icon = SIMGE[k] || FileText, ok = bitti(daily, k); return <button key={k} className={"row pr-r" + (ok ? " is-done" : "")} onClick={() => go(IS[k][0], IS[k][0] === "kitaplik" ? {} : { level: state.level, exam: state.plan && state.plan.sinav !== "GENEL" ? state.plan.sinav : undefined })}>
        <span className="pr-i">{ok ? <Check size={18} /> : <Icon size={18} />}</span><span className="row-t"><b>{isAdi(k, lang)}</b></span><span className="pr-m">{t(lang, "common.minute", { n: isDk(k) })}</span></button>; })}</div>
      <p className="fine">{n === isler.length ? t(lang, "pr.done") : t(lang, "pr.rest", { n, a: isler.length, m: dk })}</p>
    </section>
  );
}

export function PlanRoom({ store, go, onBack }) {
  const lang = useLang(), { state } = store, takvim = useLoad(() => load("takvim.json").catch(() => null), []);
  const [p, setP] = useState(state.plan || { sinav: "YDS", tarih: "", dk: 40 }), bugun = dayKey(), kayitli = JSON.stringify(state.plan) === JSON.stringify(p);
  const degis = (o) => { const y = { ...p, ...o }; setP(y); store.setPlan(y); };
  const sinavlar = ((takvim.v && takvim.v.s) || []).filter((x) => x.id === p.sinav && x.t >= bugun).sort((a, b) => (a.t < b.t ? -1 : 1));
  const kalan = p.tarih && p.tarih >= bugun ? gunFark(bugun, p.tarih) : null;
  const hafta = useMemo(() => { const g = new Date(); return Array.from({ length: 7 }, (_, i) => { const d = new Date(g.getFullYear(), g.getMonth(), g.getDate() + i); return { d, isler: gunIsleri(p, d) }; }); }, [p.sinav, p.dk]);
  const toplam = kalan ? (k) => { let n = 0; const g = new Date(); for (let i = 0; i < Math.min(kalan, 400); i++) if (gunIsleri(p, new Date(g.getFullYear(), g.getMonth(), g.getDate() + i)).includes(k)) n++; return n; } : null;
  const say = (n) => n.toLocaleString(lang === "en" ? "en-GB" : "tr-TR");
  return (
    <>
      <ModuleBar title={t(lang, "pr.title")} sub={kalan != null ? t(lang, "pr.left", { e: (SINAVLAR.find((x) => x[0] === p.sinav) || [])[1] || t(lang, "pr.exam"), n: kalan }) : null} onBack={onBack} />
      <div className="sx-ready pr-s">
        <div><span className="sx-cap">{t(lang, "pr.which")}</span><div className="sx-chips">{SINAVLAR.map(([k, ad]) => <button key={k} className={"sx-chip" + (p.sinav === k ? " is-on" : "")} aria-pressed={p.sinav === k} onClick={() => degis({ sinav: k, tarih: p.sinav === k ? p.tarih : "" })}>{ad || t(lang, "pr.general")}</button>)}</div></div>
        <div><span className="sx-cap">{t(lang, "pr.howlong")}</span><div className="af-seg">{DAKIKA.map((d) => <button key={d} className={"af-seg-btn" + (p.dk === d ? " is-on" : "")} aria-pressed={p.dk === d} onClick={() => degis({ dk: d })}>{t(lang, "common.minute", { n: d })}</button>)}</div></div>
        <div><span className="sx-cap">{t(lang, "pr.when")}</span>
          {sinavlar.length ? <><div className="rows pr-c">{sinavlar.slice(0, 8).map((x) => { const ac = x.b && x.b[0] <= bugun && x.b[1] >= bugun, gec = x.b && x.b[1] < bugun; return <button key={x.ad} className={"row" + (p.tarih === x.t ? " is-sec" : "")} aria-pressed={p.tarih === x.t} onClick={() => degis({ tarih: x.t })}><CalendarDays size={20} /><span className="row-t"><b>{x.ad}</b><small>{tarihYaz(x.t, lang, { day: "numeric", month: "long", weekday: "long" })}. {gec ? t(lang, "pr.closed") : ac ? t(lang, "pr.open", { b: tarihYaz(x.b[1], lang) }) : t(lang, "pr.apply", { a: tarihYaz(x.b[0], lang), b: tarihYaz(x.b[1], lang) })}</small></span>{p.tarih === x.t ? <span className="row-ok"><Check size={15} /></span> : <span className="pr-m">{t(lang, "pr.days", { n: gunFark(bugun, x.t) })}</span>}</button>; })}</div>
            <p className="fine">{t(lang, "pr.cal", { d: tarihYaz(takvim.v.guncel, lang, { day: "numeric", month: "long", year: "numeric" }) })} <a href={takvim.v.kaynak} target="_blank" rel="noreferrer">ÖSYM</a></p></>
            : <input type="date" className="af-select pr-d" min={bugun} value={p.tarih || ""} onChange={(e) => degis({ tarih: e.target.value })} aria-label={t(lang, "pr.when")} />}</div>
      </div>
      {toplam ? <section className="pr-t"><h2>{t(lang, "pr.until")}</h2><ul>{[["kelime", toplam("kelime") * 14, "pr.uw"], ["oku", toplam("oku"), "pr.ub"], ["cumle", toplam("cumle") * 10, "pr.uc"], ["deneme", toplam("deneme"), "pr.ud"]].filter((x) => x[1] > 0).map(([k, n, l]) => <li key={k}><b>{say(n)}</b><span>{t(lang, l)}</span></li>)}</ul><p className="fine">{t(lang, "pr.untilNote")}</p></section> : null}
      <section className="pr-w"><h2>{t(lang, "pr.week")}</h2>{hafta.map(({ d, isler }, i) => <div key={i} className="pr-g"><b>{i ? d.toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { weekday: "long" }) : t(lang, "pr.todayD")}</b><span>{isler.map((k) => isAdi(k, lang)).join(", ")}</span><small>{t(lang, "common.minute", { n: isler.reduce((a, k) => a + isDk(k), 0) })}</small></div>)}</section>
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
