/* ============================================================
   APEXFLOW :: EV — ana ekranın gövdesi: günün geri kalanı, kitaplık rafı, çalışma karoları
============================================================ */
import React, { useMemo } from "react";
import { ArrowRight, Drama, Mic } from "lucide-react";
import { MODULE_INFO, lvIndex } from "./catalog.js";
import { useLang, t, pick } from "./i18n.js";
import { loadLibrary } from "./kaynak.js";
import { ModuleTile } from "./modules.jsx";
import { GununKalani } from "./program.jsx";
import { BookTile, Resume, bookPct, progressOf } from "./kitaplik.jsx";
import { KopruSeridi } from "./dosya.jsx";
import { useLoad, Loading, levelIdx } from "./kelime.jsx";

/* rafta önce başladıkların, sonra düzeyine en yakın olanlar; her raftan sırayla */
export function shelfFor(lib, state) {
  const li = levelIdx(state), uz = (b) => Math.abs(lvIndex(b.lv) - Math.max(1, li)), acik = lib.filter((b) => progressOf(state, b.id) && bookPct(state, b) < 100);
  const gr = {}; for (const b of lib) if (!acik.includes(b) && bookPct(state, b) < 100) (gr[b.raf] = gr[b.raf] || []).push(b);
  for (const k in gr) gr[k].sort((a, b) => uz(a) - uz(b));
  const sira = [], ks = Object.keys(gr); for (let i = 0; sira.length < 14 && i < 6; i++) for (const k of ks) if (gr[k][i]) sira.push(gr[k][i]);
  return sira.map((b, i) => [uz(b) + i * 0.12, b]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, 14);
}
export function HomeBody({ store, go }) {
  const lang = useLang(), { state } = store, lib = useLoad(loadLibrary, []);
  const raf = useMemo(() => (lib.v ? shelfFor(lib.v, state) : []), [lib.v, state.kitap, state.level]);
  const son = lib.v ? lib.v.filter((b) => progressOf(state, b.id) && bookPct(state, b) < 100).sort((a, b) => (progressOf(state, b.id).t || 0) - (progressOf(state, a.id).t || 0))[0] : null;
  const saat = lib.v ? Math.round(lib.v.reduce((a, x) => a + (x.sn || 0), 0) / 3600) : 0;
  const vade = Object.values(state.yanlis || {}).filter((m) => m.due <= Date.now()).length;
  const runs = (state.speaking && state.speaking.runs) || [], sonK = [...runs].reverse().find((r) => r.v);
  return (
    <>
      <GununKalani store={store} go={go} />
      <section className="ev-l">
        <div className="pr-hh"><h2>{t(lang, "ev.lib")}</h2><button className="pr-l" onClick={() => go("kitaplik", {})}>{t(lang, "ev.libAll")} <ArrowRight size={15} /></button></div>
        <KopruSeridi store={store} go={go} />
        {son ? <Resume b={son} store={store} go={go} /> : null}
        {lib.err ? <Loading err={lib.err} retry={lib.retry} /> : <div className="raf-s">{lib.v ? raf.map((b) => <BookTile key={b.id} b={b} state={state} go={go} />) : Array.from({ length: 6 }, (_, i) => <span key={i} className="bk is-bos"><span className="kap" /></span>)}</div>}
        {saat ? <p className="fine">{t(lang, "ev.libNote", { h: saat })}</p> : null}
      </section>
      <section className="ev-m">
        <h2>{t(lang, "ev.more")}</h2>
        {!state.level || lvIndex(state.level) >= lvIndex(MODULE_INFO.speakexam.minLv) ? (
          <button className="spk" onClick={() => go("speakexam", { level: state.level })}><span className="disc is-rec"><Mic size={21} /></span><span className="spk-t"><b>{pick(lang, MODULE_INFO.speakexam.name, MODULE_INFO.speakexam.name_en)}</b><small>{sonK ? t(lang, "home.spkLast", { w: sonK.w, v: sonK.v }) : t(lang, "home.spk")}</small></span><ArrowRight size={20} /></button>
        ) : <button className="spk" onClick={() => go("sahne", {})}><span className="disc is-rec"><Drama size={21} /></span><span className="spk-t"><b>{pick(lang, MODULE_INFO.sahne.name, MODULE_INFO.sahne.name_en)}</b><small>{t(lang, "ev.sahne")}</small></span><ArrowRight size={20} /></button>}
        <div className="wall">{[...(state.level && lvIndex(state.level) < lvIndex(MODULE_INFO.speakexam.minLv) ? [] : ["sahne"]), "dosya", "cumle", "deneme", "sesler", "defter"].map((k) => <ModuleTile key={k} k={k} ctx={{}} go={go} sub={k === "defter" && vade ? t(lang, "ev.miss", { n: vade }) : null} />)}</div>
      </section>
    </>
  );
}
