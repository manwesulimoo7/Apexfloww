/* ============================================================
   APEXFLOW :: SÖZLÜK — İngilizce ya da Türkçe yaz, ikisini de arar
============================================================ */
import React, { useState, useMemo, useEffect, useRef, useDeferredValue } from "react";
import { Search, X, ChevronRight } from "lucide-react";
import { VOCAB, lvIndex } from "./catalog.js";
import { stableRank, dayKey } from "./lib.js";
import { useLang, t } from "./i18n.js";
import { findAll, search } from "./kaynak.js";
import { ModuleBar, lvCls } from "./modules.jsx";
import { useDict, Loading, WordInfo, levelIdx } from "./kelime.jsx";

/* günün kelimesi: düzeyine yakın, tarihten türeyen sabit seçim */
export function wordOfDay(state, gun = dayKey()) {
  const li = levelIdx(state), pool = VOCAB.filter((v) => { const i = lvIndex(v.lv); return i === Math.min(5, li + 1) && v.w.length > 4 && !v.w.includes(" "); });
  if (!pool.length) return null;
  let en = null, r = Infinity; for (const v of pool) { const k = stableRank(gun + v.id); if (k < r) { r = k; en = v; } }
  return en;
}

export function DictRoom({ store, ctx, go, onBack }) {
  const lang = useLang();
  const { d, err, retry } = useDict();
  const [q, setQ] = useState(ctx.q || "");
  const dq = useDeferredValue(q);
  const inp = useRef(null);
  const sonuc = useMemo(() => (d && dq.trim() ? search(d, dq, 24) : null), [d, dq]);
  const e = d && ctx.w ? findAll(d, ctx.w)[0] || null : null;
  useEffect(() => { window.scrollTo(0, 0); if (e) store.seen(e.w); }, [ctx.w, !!e]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ctx.odak && inp.current) inp.current.focus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ac = (w) => { setQ(""); go("sozluk", { w }); };
  const son = (store.state.sonKelime || []).slice(0, 12), gun = useMemo(() => wordOfDay(store.state), [store.state.level]);
  const satir = (x) => (
    <button key={x.w} className="row sz-r" onClick={() => ac(x.w)}>
      <span className="row-t"><b className="en">{x.w}</b><small>{x.tr}</small></span>
      <span className={"lvdot is-s " + lvCls(x.lv)}>{x.lv}</span><ChevronRight size={17} className="row-go" />
    </button>
  );
  return (
    <>
      <ModuleBar title={t(lang, "sz.title")} sub={ctx.w ? null : t(lang, "sz.sub", { n: d ? d.list.length.toLocaleString(lang === "en" ? "en-GB" : "tr-TR") : "43.000" })} onBack={onBack} />
      <div className="sz">
        <form className="ara is-big" role="search" onSubmit={(ev) => { ev.preventDefault(); const f = sonuc && (sonuc.en[0] || sonuc.tr[0]); if (f) ac(f.w); }}>
          <Search size={19} /><input ref={inp} type="search" enterKeyHint="search" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={q} onChange={(ev) => setQ(ev.target.value)} placeholder={t(lang, "sz.ph")} aria-label={t(lang, "sz.ph")} />
          {q ? <button type="button" onClick={() => { setQ(""); inp.current && inp.current.focus(); }} aria-label={t(lang, "common.clear")}><X size={17} /></button> : null}
        </form>
        {!d ? <Loading err={err} retry={retry}>{t(lang, "sz.loading")}</Loading>
          : sonuc ? (
            sonuc.en.length || sonuc.tr.length ? (
              <>
                {sonuc.en.length ? <div className="rows">{sonuc.en.slice(0, sonuc.tr.length ? 8 : 24).map(satir)}</div> : null}
                {sonuc.tr.length ? <><h2 className="sz-h">{t(lang, "sz.byTr", { q: dq.trim() })}</h2><div className="rows">{sonuc.tr.slice(0, 16).map(satir)}</div></> : null}
              </>
            ) : <p className="lead">{t(lang, "sz.none", { q: dq.trim() })}</p>
          ) : e ? <div className="sz-page"><WordInfo key={e.w} entry={e} store={store} onWord={(w) => ac(w)} go={go} /></div>
            : ctx.w ? <p className="lead">{t(lang, "sz.none", { q: ctx.w })}</p>
              : (
                <>
                  {gun ? <button className="sz-gun" onClick={() => ac(gun.w)}><small>{t(lang, "sz.today")}</small><b className="en">{gun.w}</b><span>{gun.tr}</span></button> : null}
                  {son.length ? <><h2 className="sz-h">{t(lang, "sz.recent")}</h2><div className="sx-chips">{son.map((w) => <button key={w} className="sx-word" onClick={() => ac(w)}>{w}</button>)}</div></> : null}
                  <h2 className="sz-h">{t(lang, "sz.try")}</h2>
                  <div className="sx-chips">{(lang === "tr" ? ["karar", "çekingen", "take care of", "ubiquitous", "vazgeçmek", "went"] : ["decision", "take care of", "ubiquitous", "went", "reluctant"]).map((w) => <button key={w} className="sx-word" onClick={() => setQ(w)}>{w}</button>)}</div>
                  <p className="fine kt-src">{t(lang, "sz.source")}</p>
                </>
              )}
      </div>
    </>
  );
}
