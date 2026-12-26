/* ============================================================
   APEXFLOW :: DİNLEME — önce soruları oku, dinle, sonra cevabın geçtiği ana dön
   Raf: düzeye, kayıt türüne ve göreve göre süz; öneri gerçek geçmişinden gelir.
   Parça: bütün sorular tek kâğıtta (notta boşluk, haritada harf, eşleştirmede liste).
   Cevaplardan sonra her sorunun sesteki yeri dalganın altında numarasıyla durur;
   kaçırılan cümleler yazılarak bir kez daha duyulur.
   Okuyarak çözülen sorular dinleme ölçümüne girmez.
============================================================ */
import React, { useState, useMemo, useRef, useEffect } from "react";
import { ArrowRight, BookOpen, Clock, Ear, Headphones, NotebookPen, Search, Target } from "lucide-react";
import { LV_ORDER } from "./catalog.js";
import { useLang, t, pick } from "./i18n.js";
import { speechSupported, stopSpeak } from "./lib.js";
import { loadDizin, loadBeceri, loadBirim, findAll } from "./kaynak.js";
import { benzerSoru, siradaki, metinDurum, zayifBeceri, beceriOzet, goruldu, cozuldu, cumleler, kanitCumle, kanitSoz, dinBec, yalinBec } from "./ogren.js";
import { ModuleBar, Row, RowList, SupportEndCard, lvCls } from "./modules.jsx";
import { useLoad, Loading, WordSheet, useDict } from "./kelime.jsx";
import { Sozlukce, kelimeYakala } from "./metin.jsx";
import { SinavKagidi, Inceleme, Yeniden } from "./calis.jsx";
import { Oynatici, Yazi, AKSAN, sesler } from "./ses.jsx";
import { Plan } from "./grafik.jsx";
import { Dikte } from "./cumle.jsx";
import { becAdi, konuAdi } from "./okuma.jsx";

const ON = "dl", TUR = ["konusma", "duyuru", "ders", "mesaj", "radyo"], GOREV = ["not", "harita", "esle", "secme"], HIZ = [["slow", 0.75], ["normal", 0.95], ["fast", 1.1]];
/* genel beceri dersleri okuma içindir; dinlemede yalnız ikisinde de geçerli olanlar bağlanır */
const ORTAK_DERS = ["esanlam", "kesinlik", "cikarim", "tutum", "konusan"];
export const dinleListe = (m, B) => m.s.map((q, j) => ({ k: ON + ":" + m.id + ":" + j, q, b: dinBec(q.b), s: "listening", m: { r: "dinleme", id: m.id, lv: m.lv, ad: m.ad }, kay: ["dinleme", m.lv, m.id, j], ders: B && ORTAK_DERS.includes(q.b) && B.b[q.b] && B.b[q.b][2] }));
/* cihaz sesiyle yaklaşık süre (dakikada 150 kelime) ve soruları okuyup denetlemekle birlikte toplam */
export const dinleSn = (m) => (m.n / 150) * 60;
export const dinleDk = (m) => Math.max(2, Math.round(dinleSn(m) / 60 + m.q * 0.6));
const sinavAd = (e) => (e === "YOKDIL" ? "YÖKDİL" : e);

export function DinleOdasi({ store, ctx, go, award, onBack, level, yedek }) {
  const lang = useLang(), v = useLoad(() => Promise.all([loadDizin("dinleme"), loadBeceri()]), []);
  if (v.err && !ctx.id) return yedek;                                    // ağ yok, cihazda da kopya yok: uygulamanın içindeki parçalar
  if (!v.v) return <><ModuleBar title={t(lang, "dy.title")} onBack={onBack} /><Loading err={v.err} retry={v.retry}>{t(lang, "dy.loading")}</Loading></>;
  const [dizin, B] = v.v;
  if (ctx.id) return <Parca key={[ctx.id, ctx.soru].join()} dizin={dizin} B={B} store={store} ctx={ctx} go={go} award={award} onBack={onBack} level={level} />;
  return <Raf dizin={dizin} B={B} store={store} go={go} onBack={onBack} level={level} sinav={ctx.exam} />;
}

const zayiflar = (state, B) => zayifBeceri(state, Object.keys(B.b).map(dinBec)).map((x) => ({ ...x, y: yalinBec(x.b) }));
/* neden bu parça: yalnız kullanıcının gerçek kayıtlarından */
function neden(lang, B, state, m, { lv, sinav, zayif }) {
  const z = zayif.find((x) => m.b.includes(x.y));
  if (z) return t(lang, "dy.whyWeak", { s: becAdi(B, z.b, lang), n: z.son8, y: z.yan8, k: m.b.filter((x) => x === z.y).length });
  if (sinav && (m.sinav || []).includes(sinav)) return t(lang, "ok.whyExam", { e: sinavAd(sinav), lv: m.lv });
  return m.lv === lv ? t(lang, "ok.whyLevel", { lv }) : t(lang, "dy.whyNear", { lv: m.lv });
}

function Raf({ dizin, B, store, go, onBack, level, sinav }) {
  const lang = useLang(), { state } = store, [yalniz, setYalniz] = useState(!!sinav && dizin.some((m) => m.sinav.includes(sinav))), D = yalniz ? dizin.filter((m) => m.sinav.includes(sinav)) : dizin, ev = LV_ORDER.filter((l) => D.some((m) => m.lv === l));
  const [lv0, setLv] = useState(level), lv = ev.includes(lv0) ? lv0 : ev.find((x) => LV_ORDER.indexOf(x) >= LV_ORDER.indexOf(lv0)) || ev[ev.length - 1], [tip, setTip] = useState(""), [gorev, setGorev] = useState(""), [ara, setAra] = useState("");
  const hedef = sinav || (state.plan && state.plan.sinav !== "GENEL" ? state.plan.sinav : null), zayif = useMemo(() => zayiflar(state, B), [state.bec]); // eslint-disable-line react-hooks/exhaustive-deps
  const on = useMemo(() => siradaki(D, state, { lv: level, sinav: hedef, on: ON, zayif: zayif.map((x) => x.y) }), [D.length, state.soru, level]); // eslint-disable-line react-hooks/exhaustive-deps
  const k = ara.trim().toLocaleLowerCase("tr"), durum = (m) => metinDurum(state, ON, m.id, m.q), sure = (m) => t(lang, "common.minute", { n: dinleDk(m) });
  const duzeyde = D.filter((m) => m.lv === lv), biten = duzeyde.filter((m) => durum(m).tam).length, l = (k ? D.filter((m) => (m.ad + " " + m.tr).toLocaleLowerCase("tr").includes(k)) : duzeyde).filter((m) => (!tip || m.tip === tip) && (!gorev || m.gv.includes(gorev)));
  const satir = (m) => { const d = durum(m); return <Row key={m.id} en lv={m.lv} name={m.ad} done={d.tam} sub={[m.tr, t(lang, "dy.t_" + m.tip), d.g ? t(lang, "ok.rowSeen", { d: d.d, g: d.g, n: m.q }) : t(lang, "ok.row", { m: dinleDk(m), q: m.q })].join(", ")} onClick={() => go("listening", { id: m.id, lv: m.lv })} />; };
  return (
    <>
      <ModuleBar title={t(lang, "dy.title")} sub={t(lang, "dy.sub", { n: dizin.length, q: dizin.reduce((a, m) => a + m.q, 0) })} onBack={onBack} />
      <div className="dar">
        {on && on.kalan ? <section className="on"><p className="on-c">{t(lang, "dy.next")}</p><h2 className="en">{on.m.ad}</h2><p className="on-m"><span className={"lvdot is-s " + lvCls(on.m.lv)}>{on.m.lv}</span> {on.m.tr}, {t(lang, "dy.t_" + on.m.tip).toLocaleLowerCase(lang)}. <Clock size={15} /> {sure(on.m)}, {t(lang, "common.nQuestions", { n: on.m.q })}</p>
          <p className="on-n"><Target size={16} /> {neden(lang, B, state, on.m, { lv: level, sinav: hedef, zayif })}</p><button className="af-q-next" onClick={() => go("listening", { id: on.m.id, lv: on.m.lv })}>{t(lang, "dy.start")} <ArrowRight size={17} /></button></section> : null}
        {yalniz ? <p className="ok-only"><Headphones size={16} /> <span>{t(lang, "dy.only", { e: sinavAd(sinav), n: D.length })} <button className="lnk" onClick={() => setYalniz(false)}>{t(lang, "dy.all")}</button></span></p> : null}
        <div className="ara"><Search size={18} /><input value={ara} onChange={(e) => setAra(e.target.value)} placeholder={t(lang, "dy.search")} aria-label={t(lang, "dy.search")} /></div>
        {!k ? <div className="af-seg ok-lv" role="tablist">{ev.map((x) => <button key={x} role="tab" aria-selected={lv === x} className={"af-seg-btn" + (lv === x ? " is-on" : "")} onClick={() => setLv(x)}>{x}</button>)}</div> : null}
        <div className="ok-f"><select className="af-select" value={tip} onChange={(e) => setTip(e.target.value)} aria-label={t(lang, "dy.type")}><option value="">{t(lang, "dy.allTypes")}</option>{TUR.filter((x) => D.some((m) => m.tip === x)).map((x) => <option key={x} value={x}>{t(lang, "dy.t_" + x)}</option>)}</select>
          <select className="af-select" value={gorev} onChange={(e) => setGorev(e.target.value)} aria-label={t(lang, "dy.task")}><option value="">{t(lang, "dy.allTasks")}</option>{GOREV.filter((x) => D.some((m) => m.gv.includes(x))).map((x) => <option key={x} value={x}>{t(lang, "dy.g_" + x)}</option>)}</select></div>
        {!k ? <p className="fine ok-c">{t(lang, "dy.count", { a: biten, b: duzeyde.length, lv })}</p> : null}
        {l.length ? <RowList>{l.map(satir)}</RowList> : <p className="lead">{t(lang, "dy.none")}</p>}
        <p className="fine kt-src">{t(lang, "dy.note")}</p>
      </div>
    </>
  );
}

/* konuşma metni: kelimeye dokununca anlamı, satırdaki düğmeyle oradan dinleme */
function Metni({ m, at, kanit, onSatir, dur, store, go }) {
  const { d } = useDict(), [sel, setSel] = useState(null), ps = useMemo(() => m.ses.map((x) => x[1]), [m]), kutu = useRef(null);
  useEffect(() => {                                                     // okunan satır, yalnız metin kendi kutusunda kayıyorsa kaydırılır
    const s = kutu.current && kutu.current.querySelector(".is-now"), k = kutu.current && kutu.current.closest(".dy-a"); if (!s || !k || k.scrollHeight <= k.clientHeight + 4 || getComputedStyle(k).overflowY !== "auto") return;
    const a = s.getBoundingClientRect(), b = k.getBoundingClientRect(); if (a.top < b.top + 90 || a.bottom > b.bottom - 20) k.scrollTop += a.top - b.top - 130;
  }, [at]);
  const dokun = (e) => { if (e.target.closest("button")) return; const s = kelimeYakala(e, d, ps); if (s === undefined) return; dur(); setSel(s); };
  const not = sel ? (m.w || []).find(([en]) => { const i = ps[sel.i].toLowerCase().indexOf(en.toLowerCase()); return i >= 0 && sel.s < i + en.length && sel.e > i; }) : null;
  return <><div ref={kutu} className="dy-t" onClick={dokun}><Yazi ses={m.ses} at={at} kanit={kanit} onSatir={onSatir} /></div>
    {sel ? <WordSheet word={sel.w} phrase={sel.phrase} list={sel.list} bag={not ? [not[0], not[1]] : null} store={store} go={go} ctx={{ ex: sel.sentence, src: ON + ":" + m.id }} onClose={() => setSel(null)} /> : null}</>;
}

/* ---------- dinleme masası: oynatıcı, harita, yardım, soru kâğıdı ----------
   Parça ekranı ve günün oturumu aynı masayı kullanır.
   liste: sorulacaklar · bas: açılışta hazır sonuç (defterden gelindi) · son(s, { an, oku }): cevaplardan sonra görünecek bölüm */
export function DinleMasa({ m, liste, bas, store, award, go, onBitti, son }) {
  const lang = useLang(), sesVar = speechSupported(), tekSes = new Set(m.ses.map((x) => x[0])).size < 2;
  const [kip, setKip] = useState("calis"), [hiz, setHiz] = useState(m.lv === "A1" ? 0.75 : 0.95), [oku, setOku] = useState(!sesVar), [yardim, setYardim] = useState(false), [basladi, setBasladi] = useState(false);
  const [sonuc, setSonuc] = useState(bas || null), [kanit, setKanit] = useState(bas ? bas[0].e.q.k || [] : []), [at, setAt] = useState(-1), [ans, setAns] = useState({}), [acik, setAcik] = useState(() => !!bas || (!!window.matchMedia && window.matchMedia("(min-width:860px)").matches)), r = useRef(null), sag = useRef(null);
  const sinav = kip === "sinav" && !sonuc, no = (e) => (sonuc || []).findIndex((x) => x.e.k === e.k) + 1;
  const an = (e) => { const l = kanitSoz(m.ses, e.q.k); setKanit([...(e.q.k || [])]); if (r.current && l.length) r.current.cal(l); };
  const isaret = sonuc && !bas ? sonuc.filter((x) => x.e.q.k && x.e.q.k.length).map((x) => [x.e.q.k[0][0], no(x.e), x.ok]) : undefined;
  const harfler = m.g ? liste.map((e, i) => (e.q.hf ? (sonuc ? e.q.o[e.q.a] : ans[i] != null ? e.q.o[ans[i]] : null) : null)).filter(Boolean) : [];
  const bitti = (s) => { stopSpeak(); if (r.current) r.current.dur(); setSonuc(s); setYardim(false); if (onBitti) onBitti(s, { oku }); requestAnimationFrame(() => { if (sag.current && sag.current.getBoundingClientRect().top < 0) sag.current.scrollIntoView({ block: "start" }); }); };
  const metni = <Metni m={m} at={at} kanit={kanit} onSatir={sesVar ? (k) => r.current && r.current.cal(k) : null} dur={() => r.current && r.current.dur()} store={store} go={go} />;
  return (
    <div className={"dy" + (sonuc ? " is-son" : "")}>
      <div className="dy-a">
        {!sonuc && !basladi && sesVar && !oku ? <div className="ok-kip"><div className="af-seg" role="radiogroup" aria-label={t(lang, "ok.mode")}>{[["calis", "dy.practice"], ["sinav", "dy.examlike"]].map(([k, l]) => <button key={k} role="radio" aria-checked={kip === k} className={"af-seg-btn" + (kip === k ? " is-on" : "")} onClick={() => { setKip(k); setYardim(false); }}>{t(lang, l)}</button>)}</div><p className="fine">{t(lang, kip === "calis" ? "dy.practiceNote" : "dy.examNote")}</p></div> : null}
        <div className="dy-s">{sesVar ? <Oynatici ref={r} serit ses={m.ses} kim={m.kim} aks={tekSes ? m.aks : undefined} tek={sinav} hiz={sinav ? 0.95 : hiz} isaret={isaret} onIsaret={(n) => an(sonuc[n - 1].e)} onAt={(k) => { setAt(k); if (k >= 0) setBasladi(true); }} /> : <p className="sx-warn">{t(lang, "cm.noVoice")}</p>}</div>
        {isaret && isaret.length && sesVar ? <p className="fine dy-n">{t(lang, "dy.where")}</p> : null}
        {!sinav && sesVar ? <div className="dy-h"><div className="af-seg" role="radiogroup" aria-label={t(lang, "dy.speed")}>{HIZ.map(([k, x]) => <button key={k} role="radio" aria-checked={hiz === x} className={"af-seg-btn" + (hiz === x ? " is-on" : "")} onClick={() => setHiz(x)}>{t(lang, "dy." + k)}</button>)}</div></div> : null}
        {m.g ? <Plan g={m.g} sec={harfler} /> : null}
        {!sonuc && !sinav ? <div className="sx-chips dy-c">{m.w && m.w.length ? <button className="sx-chip" aria-expanded={yardim} onClick={() => setYardim(!yardim)}><BookOpen size={16} /> {t(lang, "dy.words", { n: m.w.length })}</button> : null}{!oku ? <button className="sx-chip" onClick={() => setOku(true)}>{t(lang, "dy.cant")}</button> : null}</div> : null}
        {yardim ? <Sozlukce w={m.w} p={m.ses.map((x) => x[1])} lv={m.lv} store={store} kaynak={ON + ":" + m.id} baslik={t(lang, "dy.wordsBefore")} /> : null}
        {sonuc ? <details className="dy-m" open={acik} onToggle={(e) => setAcik(e.currentTarget.open)}><summary>{t(lang, "dy.text")}</summary>{metni}</details> : oku ? <section className="dy-m"><p className="fine">{t(lang, "dy.cantNote")}</p>{metni}</section> : null}
      </div>
      <div className="dy-b" ref={sag}>
        {sonuc ? son(sonuc, { an: sesVar ? an : null, oku }) : <SinavKagidi liste={liste} store={store} award={award} harfli ipucu={oku} bitirAd="dy.finish" y={m.y ? pick(lang, m.y[0], m.y[1]) : t(lang, oku ? "dy.readFirst" : "dy.first")} onAns={(a) => { setAns(a); setBasladi(true); }} onBitti={bitti} />}
      </div>
    </div>
  );
}

/* yanlışlar açıklamasıyla açık gelir; doğrular istenirse */
export function DinleInceleme({ s, an, go, store }) {
  const lang = useLang(), [hepsi, setHepsi] = useState(false), d = s.filter((x) => x.ok).length;
  return <><Inceleme sonuc={s} onKanit={an} go={go} store={store} tumu={hepsi} />{d ? <button className="af-ghost dy-d" aria-expanded={hepsi} onClick={() => setHepsi(!hepsi)}>{t(lang, hepsi ? "dy.hideRight" : "dy.showRight", { n: d })}</button> : null}</>;
}

/* ---------- kaçırdığını yazarak duy ----------
   Yanlış cevapların geçtiği cümleler; yanlış yoksa parçanın en uzun kanıt cümleleri. */
export function kacanCumleler(m, s, en = 3) {
  const topla = (l) => l.flatMap((x) => (x.e.q.k || []).flatMap(([i, q]) => { const y = m.ses[i], c = cumleler(y[1]); return kanitCumle(y[1], q).slice(0, 1).map((n) => ({ i, n, sp: y[0], en: y[1].slice(c[n][0], c[n][1]) })); })).filter((c, k, a) => { const w = c.en.split(" ").length; return w >= 4 && w <= 20 && a.findIndex((z) => z.en === c.en) === k; });
  const yan = topla(s.filter((x) => !x.ok)); if (yan.length) return { l: yan.slice(0, en), yanlis: 1 };
  return { l: topla(s).sort((a, b) => b.en.length - a.en.length).slice(0, Math.min(2, en)), yanlis: 0 };
}
export function KacanYaz({ m, l, store, award, go, onBitti }) {
  const lang = useLang(), { d } = useDict(), [i, setI] = useState(0), [soz, setSoz] = useState(null), dogru = useRef(0), it = l[i], tekSes = new Set(m.ses.map((x) => x[0])).size < 2;
  useEffect(() => () => stopSpeak(), []);
  if (!it) return null;
  const kisi = sesler(m.ses, m.kim)[it.sp];
  const cevap = (ok) => { const k = "dk:" + m.id + ":" + it.i + "." + it.n; if (ok) dogru.current++; if (ok && !cozuldu(store.state, k)) award(6, true); else award(0, null); store.kaydet(k, ok, {}); };
  return (
    <div className="dk">
      <p className="cl-t">{t(lang, "dy.dikteOf", { a: i + 1, b: l.length })}{tekSes ? "" : ", " + it.sp}</p>
      <Dikte key={i} it={{ en: it.en, ses: kisi, aks: tekSes ? m.aks : AKSAN[kisi] }} lang={lang} onAnswer={cevap} onWord={(w) => { if (d) { stopSpeak(); setSoz({ w, list: findAll(d, w) }); } }} last={i + 1 >= l.length} onNext={() => { stopSpeak(); if (i + 1 < l.length) setI(i + 1); else onBitti(dogru.current, l.length); }} />
      {soz ? <WordSheet word={soz.w} list={soz.list} store={store} go={go} ctx={{ ex: it.en, src: ON + ":" + m.id }} onClose={() => setSoz(null)} /> : null}
    </div>
  );
}
export function DinleKaynak({ m }) {
  const lang = useLang();
  return <p className="fine ok-src">{m.kaynak ? <>{t(lang, "ok.sources")} {m.kaynak.map(([ad, u], i) => <React.Fragment key={i}>{i ? "; " : ""}{u ? <a href={u} target="_blank" rel="noreferrer" lang="en">{ad}</a> : ad}</React.Fragment>)}. {t(lang, "dy.original")}</> : t(lang, m.kur ? "dy.fiction" : "dy.original")}</p>;
}

function Parca({ dizin, B, store, ctx, go, award, onBack, level }) {
  const lang = useLang(), { state } = store, bilgi = dizin.find((x) => x.id === ctx.id), lv = (bilgi && bilgi.lv) || ctx.lv, yuk = useLoad(() => loadBirim("dinleme", lv, ctx.id), [ctx.id]);
  const m = yuk.v, hepsi = useMemo(() => (m ? dinleListe(m, B) : []), [m, B]), goster = ctx.soru != null ? hepsi[ctx.soru] : null;                // defterden gelindi: soru, açıklaması ve sesteki yeri açık
  const kayit = goster && ((state.yanlis || {})[goster.k] || (state.duzelen || []).find((x) => x.k === goster.k)), [tur, setTur] = useState(0), ilk = useRef(null);
  if (!m) return <><ModuleBar title={bilgi ? bilgi.ad : t(lang, "dy.title")} onBack={onBack} /><Loading err={yuk.err} retry={yuk.retry}>{t(lang, "dy.loading")}</Loading></>;
  if (!ilk.current || ilk.current.t !== tur) ilk.current = { t: tur, once: hepsi.some((x) => goruldu(state, x.k)) };
  const bitti = (s, { oku }) => { store.markDone("listening:" + m.id); for (const x of s) if (!oku) store.recordStat("Dinleme", x.ok); store.bumpDaily("listening"); store.touchStreak(); };
  const yeniden = () => { setTur((x) => x + 1); window.scrollTo(0, 0); };
  const ortak = { m, B, dizin, store, award, go, level, yeniden };
  return (
    <>
      <ModuleBar title={m.ad} sub={[m.lv, t(lang, "dy.t_" + m.tip), konuAdi(B, m.konu, lang), t(lang, "dy.meta", { q: m.s.length, m: bilgi ? dinleDk(bilgi) : 3 })].join(", ")} onBack={onBack} />
      {goster && !tur ? <DinleMasa key="defter" m={m} liste={[goster]} bas={[{ e: goster, v: kayit ? kayit.vv : null, ok: !kayit }]} store={store} award={award} go={go} son={(s, { an }) => <><Inceleme sonuc={s} onKanit={an} go={go} store={store} tumu /><div className="af-result-row is-left"><button className="af-q-next" onClick={yeniden}>{t(lang, "dy.allQ")}</button><button className="af-ghost" onClick={() => go("defter", {})}><NotebookPen size={16} /> {t(lang, "ok.toBook")}</button></div><DinleKaynak m={m} /></>} />
        : <DinleMasa key={tur} m={m} liste={hepsi} store={store} award={award} go={go} onBitti={bitti} son={(s, o) => <Sonuc {...ortak} {...o} s={s} ilk={!ilk.current.once} />} />}
    </>
  );
}

function Sonuc({ m, B, s, ilk, oku, an, dizin, store, award, go, level, yeniden }) {
  const lang = useLang(), { state } = store, d = s.filter((x) => x.ok).length, yan = s.filter((x) => !x.ok), yaz = useMemo(() => (an ? kacanCumleler(m, s) : { l: [] }), []), [dk, setDk] = useState(null); // eslint-disable-line react-hooks/exhaustive-deps
  const bec = [...new Set(s.map((x) => x.e.b))].map((b) => { const l = s.filter((x) => x.e.b === b); return { b, n: l.length, d: l.filter((x) => x.ok).length, o: beceriOzet(state, b) }; });
  const benzer = (b) => { const y = benzerSoru(dizin, state, { b, id: m.id, lv: m.lv, on: ON }); return y && y.yeni ? y : null; }, eksik = [...new Set(yan.map((x) => x.e.b))].map((b) => [b, benzer(b)]).filter((x) => x[1]).slice(0, 2);
  const sonra = siradaki(dizin, state, { lv: level, on: ON, haric: m.id, sinav: state.plan && state.plan.sinav, zayif: zayiflar(state, B).map((x) => x.y) });
  return (
    <div className="ok-r">
      <div className="af-result"><div className="af-result-cap">{t(lang, "dy.done")}</div><div className="af-result-lv">{d}/{s.length}</div><p className="af-result-blurb">{t(lang, oku ? "dy.readNote" : !ilk ? "dy.seenNote" : yan.length ? "dy.someWrong" : "dy.allRight", { n: yan.length })}</p></div>
      <div><DinleInceleme s={s} an={an} go={go} store={store} /></div>
      {yaz.l.length ? <section className="dy-y"><h3><Ear size={19} /> {t(lang, yaz.yanlis ? "dy.dikteMiss" : "dy.dikteAll")}</h3>
        {!dk ? <><p>{t(lang, yaz.yanlis ? "dy.dikteMissP" : "dy.dikteAllP", { n: yaz.l.length })}</p><button className="af-q-next" onClick={() => setDk("on")}>{t(lang, "dy.dikteStart")} <ArrowRight size={16} /></button></>
          : dk === "on" ? <KacanYaz m={m} l={yaz.l} store={store} award={award} go={go} onBitti={(a, b) => setDk([a, b])} /> : <p role="status">{t(lang, dk[0] === dk[1] ? "dy.dikteFull" : "dy.dikteDone", { a: dk[0], b: dk[1] })}</p>}</section> : null}
      {eksik.length ? <div className="ok-b">{eksik.map(([b, y]) => <button key={b} className="af-ghost" onClick={() => go("listening", { id: y.id, lv: y.lv })}>{t(lang, "dy.similarOf", { s: becAdi(B, b, lang) })} <ArrowRight size={15} /></button>)}</div> : null}
      {!oku ? <section className="ok-s"><h3>{t(lang, "dy.skills")}</h3>{bec.map((x) => <p key={x.b}><span>{becAdi(B, x.b, lang)}</span><b>{x.d}/{x.n}</b><small>{x.o.yeter ? t(lang, "dy.skillAll", { p: x.o.yuzde, n: x.o.n }) : t(lang, "ok.skillFew", { n: x.o.n })}</small></p>)}</section> : null}
      {yan.length ? <p className="fine"><NotebookPen size={15} /> {t(lang, "dy.saved", { n: yan.length })} <button className="lnk" onClick={() => go("defter", {})}>{t(lang, "ok.toBook")}</button></p> : null}
      <Sozlukce w={m.w} p={m.ses.map((x) => x[1])} lv={m.lv} store={store} kaynak={ON + ":" + m.id} baslik={t(lang, "dy.wordsAfter")} />
      <DinleKaynak m={m} />
      <SupportEndCard store={store} />
      <div className="af-result-row is-left">{sonra && sonra.kalan ? <button className="af-q-next" onClick={() => go("listening", { id: sonra.m.id, lv: sonra.m.lv })}>{t(lang, "dy.nextPiece")} <ArrowRight size={16} /></button> : null}<Yeniden onClick={yeniden} /><button className="af-ghost" onClick={() => go("listening", {})}>{t(lang, "dy.others")}</button></div>
    </div>
  );
}
