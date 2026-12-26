/* ============================================================
   APEXFLOW :: YANLIŞ DEFTERİ
   Bugün: vakti gelenler · Tüm kayıtlar · Düzelttiklerim.
   Kayıt sorunun kendisini değil adresini tutar; soru metniyle birlikte
   kaynaktan açılır. İlk doğru kalıcı öğrenme sayılmaz: araya gün girer,
   sonra aynı beceri başka bir metinde ölçülür.
============================================================ */
import React, { useState, useMemo, useRef } from "react";
import { ArrowRight, BookOpen, Check, Repeat, Target } from "lucide-react";
import { MODULE_INFO } from "./catalog.js";
import { useLang, t, pick } from "./i18n.js";
import { loadBirim, loadDizin, loadBeceri } from "./kaynak.js";
import { vadesiGelen, benzerSoru, soruBag, kanitSoz, yalinBec, GUN } from "./ogren.js";
import { ModuleBar, QUIZ, CLOZE_KIND, ClozePassage, SupportEndCard } from "./modules.jsx";
import { useLoad, Loading, useKapat } from "./kelime.jsx";
import { Calisma } from "./calis.jsx";
import { Metin, kanitaKay } from "./metin.jsx";
import { Oynatici } from "./ses.jsx";
import { Plan } from "./grafik.jsx";
import { becAdi } from "./okuma.jsx";

const modAdi = (k, lang) => (MODULE_INFO[k] ? pick(lang, MODULE_INFO[k].name, MODULE_INFO[k].name_en) : k);
export const kaynakYeri = (kay) => (kay[0] === "okuma" ? ["articles", { id: kay[2], lv: kay[1], soru: kay[3] }] : kay[0] === "ders" ? ["grammar", { id: kay[2] }] : kay[0] === "dinleme" ? ["listening", { id: kay[2], lv: kay[1], soru: kay[3] }] : kay[0] === "paket" ? ["tur", { f: kay[1] }] : kay[0] === "dosya" ? ["dosya", { f: kay[1], id: kay[2] }] : null);

/* defterdeki kaydı çözülebilir soruya çevir: yeni kayıtlar kaynaktan, eskiler kendi içinden */
export async function soruGetir(m, lang) {
  const zarf = { k: m.k, b: m.b, s: m.s, m: m.m, kay: m.kay, puan: 8 };
  if (m.kay) {
    const [tur, dosya, id, ...r] = m.kay, x = await loadBirim(tur, dosya, id);
    if (tur === "ders") return { ...zarf, q: x[r[0]][r[1]], ad: pick(lang, x.tr, x.ad), p: r[0] === "s3" ? x.m3 : null, yersiz: r[0] !== "s3", kati: 1, ders: id };
    return { ...zarf, q: x.s[r[0]], bag: soruBag(x.p, x.s[r[0]]), ad: x.ad, p: x.p || null, w: x.w, ses: x.ses || null, kim: x.kim, aks: x.aks, g: x.ses ? x.g : null, yersiz: !x.p && !x.ses };
  }
  const eski = (o) => ({ ...zarf, q: { tur: "mcq", q: o.q, o: o.opts, a: o.ans, e: o.tr, n: o.en || o.tr }, bas: o.bas });
  if (m.ref) {
    const [k, id, b] = m.ref;
    if (QUIZ[k]) { const x = QUIZ[k].src.find((y) => y.id === id); return x ? eski(QUIZ[k].card(x, lang)) : null; }
    if (CLOZE_KIND[k]) { const x = CLOZE_KIND[k].src.find((y) => y.id === id), g = x && x.blanks[b]; return g ? eski({ q: t(lang, "cl.q", { n: g.n }), opts: g.opts, ans: g.ans, tr: g.tr, en: g.en, bas: <ClozePassage item={x} at={b} /> }) : null; }
    return null;
  }
  if (!Array.isArray(m.o)) return null;
  const num = /^\((\d+)\)/.exec(m.q || "");
  return eski({ q: num ? t(lang, "dn.gap", { n: num[1] }) : (m.q || "").replace(/-{4,}/g, "____"), opts: m.o, ans: m.a, tr: m.e, en: m.en, bas: m.c ? <div className="dn-m en">{m.c.split("\n\n").map((p, i) => <p key={i}>{p.replace(/-{3,}/g, "____")}</p>)}</div> : null });
}

export function DefterOdasi({ store, go, award, onBack }) {
  const lang = useLang(), { state } = store, hepsi = useMemo(() => Object.entries(state.yanlis || {}).map(([k, m]) => ({ ...m, k })).sort((a, b) => a.due - b.due), [state.yanlis]), vade = vadesiGelen(state), eski = state.duzelen || [];
  const [set, setSet] = useState(null), [yuk, setYuk] = useState(false), [sonuc, setSonuc] = useState(null), [sek, setSek] = useState(vade.length ? "bugun" : "hepsi"), [suz, setSuz] = useState("");
  const kay = useLoad(() => Promise.all([loadBeceri(), loadDizin("okuma"), loadDizin("dinleme").catch(() => [])]).catch(() => null), []), B = kay.v && kay.v[0], dizin = kay.v && { okuma: kay.v[1], dinleme: kay.v[2] }, varBec = (b) => !!(b && B && B.b[yalinBec(b)]), becAd = (b) => (varBec(b) ? becAdi(B, b, lang) : ""), kn = useKanit();
  const basla = async (l) => { setYuk(true); const s = (await Promise.all(l.slice(0, 10).map((m) => soruGetir(m, lang).catch(() => null)))).filter((x) => x && x.q); setYuk(false); setSonuc(null); setSet(s); };
  const kapa = useKapat(!!set, () => { setSet(null); setSek(vadesiGelen(store.state).length ? "bugun" : "hepsi"); });
  if (yuk) return <><ModuleBar title={t(lang, "yd.title")} onBack={onBack} /><Loading>{t(lang, "yd.loading")}</Loading></>;
  if (set) return (
    <><ModuleBar title={t(lang, "yd.title")} onBack={kapa} /><div className="af-substage">
      {!set.length ? <div className="yd"><p className="lead">{t(lang, "yd.noSource")}</p><button className="af-ghost" onClick={kapa}>{t(lang, "common.back")}</button></div>
        : !sonuc ? <Calisma liste={set} store={store} award={award} go={go} tekrar kati={false} onKanit={kn.goster} onSoru={(e, c) => { if (!c) kn.sil(); }} onBitti={(s) => { setSonuc(s); store.touchStreak(); }} ust={(e) => <Ust e={e} kn={kn} store={store} go={go} lang={lang} ad={becAd(e.b)} />} />
          : <div className="af-result"><div className="af-result-cap">{t(lang, "yd.done")}</div><div className="af-result-lv">{sonuc.filter((x) => x.ok).length}/{sonuc.length}</div><p className="af-result-blurb">{t(lang, "yd.doneNote")}</p><SupportEndCard store={store} /><div className="af-result-row">{vade.length ? <button className="af-q-next" onClick={() => basla(vade)}>{t(lang, "yd.more")}</button> : null}<button className="af-ghost" onClick={kapa}>{t(lang, "yd.back")}</button></div></div>}
    </div></>
  );
  const bos = !hepsi.length && !eski.length;
  const turler = Object.entries(hepsi.reduce((a, m) => { const k = varBec(m.b) ? "b:" + m.b : "s:" + m.s; a[k] = (a[k] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]), turAd = (k) => (k[0] === "b" ? becAd(k.slice(2)) : k === "s:deneme" ? t(lang, "yd.exam") : modAdi(k.slice(2), lang));
  const liste = suz ? hepsi.filter((m) => (suz[0] === "b" ? m.b === suz.slice(2) : m.s === suz.slice(2) && !varBec(m.b))) : hepsi;
  const benzer = (m) => { const r = m.m && m.m.r, y = dizin && m.b && dizin[r] ? benzerSoru(dizin[r], state, { b: m.b, id: m.m.id, lv: m.m.lv, on: r === "okuma" ? "ok" : "dl" }) : null; return !y ? null : r === "okuma" ? () => go("articles", { id: y.id, lv: y.lv, b: m.b }) : () => go("listening", { id: y.id, lv: y.lv }); };
  return (
    <><ModuleBar title={t(lang, "yd.title")} sub={hepsi.length ? t(lang, "yd.sub", { n: hepsi.length }) : null} onBack={onBack} />
      {bos ? <div className="yd"><p className="lead">{t(lang, "yd.empty")}</p><button className="af-q-next" onClick={() => go("articles", {})}>{t(lang, "yd.emptyRead")} <ArrowRight size={17} /></button></div> : (
        <div className="yd">
          <div className="af-seg yd-s" role="tablist">{[["bugun", vade.length], ["hepsi", hepsi.length], ["gecmis", eski.length]].map(([k, n]) => <button key={k} role="tab" aria-selected={sek === k} className={"af-seg-btn" + (sek === k ? " is-on" : "")} onClick={() => setSek(k)}>{t(lang, "yd.t_" + k)} ({n})</button>)}</div>
          {sek === "bugun" ? (vade.length ? <><p className="lead">{t(lang, "yd.todayNote", { n: vade.length })}</p><button className="af-q-next" onClick={() => basla(vade)}>{t(lang, "yd.go", { n: Math.min(10, vade.length) })} <ArrowRight size={17} /></button><Kayitlar l={vade} {...{ lang, go, basla, benzer, becAd }} /></>
            : <><p className="lead">{hepsi.length ? t(lang, "yd.noneToday", { d: zaman(hepsi[0].due - Date.now(), lang) }) : t(lang, "yd.clean")}</p>{hepsi.length ? <button className="af-ghost" onClick={() => basla(hepsi)}>{t(lang, "yd.early")}</button> : null}</>)
            : sek === "hepsi" ? <><p className="lead">{t(lang, "yd.how")}</p>{turler.length > 1 ? <div className="sx-chips yd-c">{turler.map(([k, n]) => <button key={k} className={"sx-chip" + (suz === k ? " is-on" : "")} aria-pressed={suz === k} onClick={() => setSuz(suz === k ? "" : k)}>{turAd(k)} ({n})</button>)}</div> : null}{liste.length > 1 ? <button className="af-ghost" onClick={() => basla(liste)}><Repeat size={16} /> {t(lang, "yd.solve", { n: Math.min(10, liste.length) })}</button> : null}<Kayitlar l={liste} {...{ lang, go, basla, benzer, becAd }} /></>
              : <><p className="lead">{t(lang, "yd.pastNote")}</p>{eski.length ? <ul className="yd-l">{eski.map((m) => { const b = benzer(m); return <li key={m.k}><p className="yd-q en">{m.q || m.k}</p><p className="fine">{[becAd(m.b) || modAdi(m.s, lang), m.m && m.m.ad, t(lang, "yd.fixedOn", { d: new Date(m.bt).toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { day: "numeric", month: "long" }) })].filter(Boolean).join(", ")}</p><p className={"yd-d" + (m.tr ? " is-ok" : "")}>{m.tr ? <><Check size={16} /> {t(lang, "yd.verified")}</> : m.m ? <><Target size={16} /> {t(lang, "yd.unverified")}</> : null}</p>{!m.tr && b ? <button className="af-ghost" onClick={b}>{t(lang, "ok.similar")} <ArrowRight size={15} /></button> : null}</li>; })}</ul> : <p className="fine">{t(lang, "yd.noPast")}</p>}</>}
        </div>
      )}</>
  );
}
const zaman = (ms, lang) => (ms < 3600000 ? t(lang, "yd.inMin", { n: Math.max(1, Math.ceil(ms / 60000)) }) : ms < GUN ? t(lang, "yd.inHour", { n: Math.ceil(ms / 3600000) }) : t(lang, "yd.inDay", { n: Math.ceil(ms / GUN) }));
function Kayitlar({ l, lang, go, basla, benzer, becAd }) {
  const [n, setN] = useState(20), now = Date.now();
  return <><ul className="yd-l">{l.slice(0, n).map((m) => { const y = m.kay && kaynakYeri(m.kay), b = benzer(m); return (
    <li key={m.k}><p className="yd-q en">{(m.q || "").replace(/-{4,}/g, "____") || m.k}</p>
      {m.v ? <p className="yd-v">{t(lang, "cl2.yours")} <b className="en">{m.v}</b></p> : m.v === "" ? <p className="yd-v">{t(lang, "cl2.blank")}</p> : null}
      <p className="fine">{[becAd(m.b) || modAdi(m.s, lang), m.m && m.m.ad, m.n > 1 ? t(lang, "yd.times", { n: m.n }) : null, m.r ? t(lang, "yd.once") : null, m.due > now ? zaman(m.due - now, lang) : t(lang, "yd.now")].filter(Boolean).join(", ")}</p>
      <div className="yd-b"><button className="af-ghost" onClick={() => basla([m])}>{t(lang, "yd.one")}</button>{y ? <button className="af-ghost" onClick={() => go(...y)}><BookOpen size={15} /> {t(lang, m.kay[0] === "okuma" ? "yd.toText" : m.kay[0] === "dinleme" ? "gu.toPiece" : m.kay[0] === "dosya" ? "yd.toWord" : "yd.toLesson")}</button> : null}{b ? <button className="af-ghost" onClick={b}>{t(lang, "ok.similar")}</button> : null}</div></li>); })}</ul>
    {l.length > n ? <button className="af-ghost" onClick={() => setN(n + 30)}>{t(lang, "yd.moreList")}</button> : null}</>;
}
/* kanıt cevaptan sonra gösterilir: metinde işaretlenir, seste o an çalınır */
export function useKanit() {
  const oy = useRef(null), kutu = useRef(null), [kanit, setKanit] = useState([]);
  return { oy, kutu, kanit, sil: () => setKanit([]), goster: (e, k) => { setKanit([...k]); if (e.ses) { if (oy.current) oy.current.cal(kanitSoz(e.ses, k)); return; } const d = kutu.current && kutu.current.closest("details"); if (d) d.open = true; requestAnimationFrame(() => kanitaKay(kutu.current)); } };
}
/* sorunun üstünde: becerisi ve gerekiyorsa metni ya da sesi */
export function Ust({ e, kn, store, go, lang, ad }) {
  const uzun = e.p && e.p.join(" ").split(" ").length > 130;
  return <>{ad || e.ad ? <p className="cl-t">{[ad, e.ad].filter(Boolean).join(", ")}</p> : null}
    {e.bas || null}
    {e.ses ? <div className="yd-c"><Oynatici key={e.k} ref={kn.oy} serit ses={e.ses} kim={e.kim} aks={new Set(e.ses.map((x) => x[0])).size < 2 ? e.aks : undefined} hiz={e.m && e.m.lv === "A1" ? 0.75 : 0.95} />{e.g ? <Plan g={e.g} /> : null}</div> : null}
    {e.p ? <details className="yd-m" open={!uzun}><summary><BookOpen size={16} /> {t(lang, "yd.openText")}</summary><Metin key={e.k} p={e.p} w={e.w} harf={e.q.par} kanit={kn.kanit} kutu={kn.kutu} store={store} go={go} kaynak={"yd:" + e.k} /></details> : null}</>;
}
