/* ============================================================
   APEXFLOW :: BAŞLANGIÇ — ilk açılışta üç kısa adım
   1 hedef: sınav, YÖKDİL alanı ya da genel İngilizce
   2 hedef puan, günlük süre, sınav tarihi (hepsi isteğe bağlı)
   3 seviye: 30 soruluk test, "seviyemi biliyorum" ya da sonraya bırakma
   Seçimler anında kaydedilir. Ölçülmemiş hiçbir şey varsayılmaz: seviye
   belirlenmediyse boş kalır, ana ekran onu sorar. Sınav seçenin ilk oturumu
   "sınavını tanı" çalışmasıdır (oturum.js, TANI).
============================================================ */
import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { useLang, t, pick } from "./i18n.js";
import { load } from "./kaynak.js";
import { BICIM } from "./bicim.js";
import { Mark } from "./cini.jsx";
import { Placement, DilSec } from "./modules.jsx";
import { useLoad, useKapat } from "./kelime.jsx";
import { SINAVLAR, HedefFormu, sinavAdi } from "./program.jsx";

/* üç top burada da göstergedir: kaçıncı adımdasın */
function Adimlar({ at }) {
  const lang = useLang();
  return <p className="ba-a"><span className="dots" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={i < at ? "is-ok" : i === at ? "is-now" : ""} />)}</span>{t(lang, "ba.step", { a: at + 1, b: 3 })}</p>;
}
function Bas({ at, h, p, geri, onLang, children }) {
  const lang = useLang(), ref = useRef(null);
  useEffect(() => { window.scrollTo(0, 0); if (at && ref.current) ref.current.focus({ preventScroll: true }); }, [at]);
  return (
    <section className="hero place-hero"><div className="hero-in">
      <div className="place-bar"><span className="hud-brand"><Mark size={36} /> ApexFlow</span><DilSec onLang={onLang} /></div>
      <h1 tabIndex={-1} ref={ref}>{h}</h1><p>{p}</p>
      <div className="ba-u"><Adimlar at={at} />{geri ? <button className="hero-link" onClick={geri}><ChevronLeft size={15} /> {t(lang, "common.back")}</button> : null}</div>
      {children}
    </div></section>
  );
}

export function Baslangic({ store, onBitti }) {
  const lang = useLang(), { state } = store, plan = state.plan, [adim, setAdim] = useState(plan ? 2 : 0), [alanAc, setAlanAc] = useState(false), takvim = useLoad(() => load("takvim.json").catch(() => null), []);
  const geri1 = useKapat(adim > 0, () => setAdim(0)), geri2 = useKapat(adim > 1, () => setAdim(1)), dil = (l) => store.setSetting("lang", l);
  const sec = (sinav, alan) => { store.setPlan({ tarih: "", dk: 20, ...(plan && plan.sinav === sinav ? plan : {}), sinav, ...(alan ? { alan } : {}) }); setAdim(1); };
  /* tani: sınav seçildiyse ilk oturum sınavı tanıtır */
  const bitir = (lv, test) => { if (test) store.setAlan("test", { lv, ...test, t: Date.now() }); if (lv) { store.setLevel(lv); store.touchStreak(); } store.setAlan("basla", { t: Date.now(), tani: plan && BICIM[plan.sinav] ? 1 : 0 }); onBitti(); };
  if (adim === 2) return <Placement onLang={dil} onDone={bitir} onGec={() => bitir(null)} sifirdan={!!plan && plan.sinav === "GENEL"} ust={<div className="ba-u"><Adimlar at={2} /><button className="hero-link" onClick={geri2}><ChevronLeft size={15} /> {t(lang, "common.back")}</button></div>} />;
  if (adim === 1 && plan) return (
    <main className="place">
      <Bas at={1} h={plan.sinav === "GENEL" ? t(lang, "ba.genelH") : t(lang, "ba.planH", { e: sinavAdi(plan.sinav, lang) })} p={t(lang, plan.sinav === "GENEL" ? "ba.genelP" : "ba.planP")} geri={geri1} onLang={dil} />
      <div className="home-in"><div className="sx-ready pr-s ba-f"><HedefFormu p={plan} degis={(o) => store.setPlan({ ...plan, ...o })} takvim={takvim.v} kisa /></div>
        <button className="af-q-next ba-g" onClick={() => setAdim(2)}>{t(lang, "ba.next")} <ArrowRight size={17} /></button></div>
    </main>
  );
  return (
    <main className="place">
      <Bas at={0} h={t(lang, "ba.goalH")} p={t(lang, "ba.goalP")} onLang={dil} />
      <div className="home-in">
        <div className="rows ba-r">{SINAVLAR.map(([k]) => <React.Fragment key={k}>
          <button className={"row" + (k === "YOKDIL" && alanAc ? " is-sec" : "")} aria-expanded={k === "YOKDIL" ? alanAc : undefined} onClick={() => (k === "YOKDIL" ? setAlanAc(!alanAc) : sec(k))}><span className="row-t"><b>{sinavAdi(k, lang)}</b><small>{t(lang, "ba.d_" + k)}</small></span><ArrowRight size={18} className="row-go" /></button>
          {k === "YOKDIL" && alanAc ? <div className="ba-al" role="group" aria-label={t(lang, "pr.field")}><span className="sx-cap">{t(lang, "pr.field")}</span><div className="sx-chips">{BICIM.YOKDIL.alan.map(([a, tr, en]) => <button key={a} className={"sx-chip" + (plan && plan.sinav === "YOKDIL" && plan.alan === a ? " is-on" : "")} onClick={() => sec("YOKDIL", a)}>{pick(lang, tr, en)}</button>)}</div></div> : null}
        </React.Fragment>)}</div>
        <button className="ba-k" onClick={() => { store.setAlan("basla", { t: Date.now(), kesif: 1 }); onBitti(); }}><b>{t(lang, "ba.explore")}</b><small>{t(lang, "ba.exploreP")}</small></button>
      </div>
    </main>
  );
}

/* sonradan: seviyeyi ölç ya da seç; vazgeçilirse eski seviye durur */
export function SeviyeEkrani({ store, sec, onKapat }) {
  const kapa = useKapat(true, onKapat);
  return <Placement sec={sec} onVazgec={kapa} onLang={(l) => store.setSetting("lang", l)} onDone={(lv, s) => { if (s) store.setAlan("test", { lv, ...s, t: Date.now() }); store.setLevel(lv); store.touchStreak(); kapa(); }} />;
}
