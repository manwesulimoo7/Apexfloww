/* ============================================================
   APEXFLOW :: KELİME DOSYALARI VE KÖPRÜ
   Sınav kelimeyi tek başına sormaz. Her dosyada kelimenin yanına
   gelenler, ailesi, karıştığı kelime ve sık yapılan hata durur; üç
   kelime bir üçlüdür ve görevleri karışık sorulur.
   Köprü: kitapta yakalanan kelime aynı gün, kendi yazdığımız sınav
   düzeyindeki bir cümlede sorulur. Edebî alıntı soru olmaz; yalnız
   cevaptan sonra iki kullanım yan yana gösterilir.
============================================================ */
import React, { useState, useMemo, useRef, useEffect } from "react";
import { ArrowRight, BookOpen, Check, FileText, NotebookPen, Plus, X } from "lucide-react";
import { useLang, t, pick } from "./i18n.js";
import { speak } from "./lib.js";
import { loadDizin, loadBirim, loadEntry, loadKopru, loadLibrary } from "./kaynak.js";
import { goruldu, gunNo, kelimeHali, karisik } from "./ogren.js";
import { bekleyenler, kopruSoru } from "./kopru.js";
import { bul } from "./oturum.js";
import { kopruKaynak } from "./dizinler.js";
import { ModuleBar, SupportEndCard, lvCls } from "./modules.jsx";
import { useLoad, Loading, Say, inDeck, useKapat, odakla, Ayrim } from "./kelime.jsx";
import { Bicim, Calisma, Inceleme } from "./calis.jsx";
import { Uclu } from "./cini.jsx";

const TUR = (x, lang) => x.split(", ").map((k) => t(lang, "kd.t_" + k)).join(", ");
const gor = (state, s) => s.w.map((_, i) => kelimeHali(state, s.id, i).d);
const adlar = (s) => s.w.map((w) => w.w || w).join(", ");
export const dosyaListe = (f, s) => s.s.map((q, j) => ({ k: "kd:" + s.id + ":" + j, q, b: q.b, s: "dosya", m: { r: "dosya", id: s.id, lv: s.lv, ad: adlar(s) }, kay: ["dosya", f, s.id, j], w: s.w[Math.floor(j / 3)] }));

export function DosyaOdasi({ store, ctx, go, award, onBack }) {
  const lang = useLang(), diz = useLoad(() => loadDizin("dosya"), []);
  if (ctx.kopru) return <KopruOdasi store={store} go={go} award={award} onBack={onBack} />;
  if (!diz.v) return <><ModuleBar title={t(lang, "kd.title")} onBack={onBack} /><Loading err={diz.err} retry={diz.retry} /></>;
  const d = diz.v.find((x) => x.f === ctx.f);
  if (d && ctx.id) return <SetEkrani d={d} id={ctx.id} dizin={diz.v} store={store} go={go} award={award} onBack={onBack} />;
  return d ? <Konu d={d} store={store} go={go} onBack={onBack} /> : <Duvar dizin={diz.v} store={store} go={go} onBack={onBack} />;
}

/* sıradaki üçlü: günün oturumuyla aynı planlayıcıdan */
const sirada = (dizin, state, haric) => { const x = bul(state, { dosya: haric ? dizin.map((d) => ({ ...d, l: d.l.filter((s) => s.id !== haric) })) : dizin }, "GENEL", "w", { lv: state.level || "B1" }); return x && { ...x, s: dizin.find((d) => d.f === x.f).l.find((s) => s.id === x.id), d: dizin.find((d) => d.f === x.f) }; };

function Duvar({ dizin, store, go, onBack }) {
  const lang = useLang(), { state } = store, x = sirada(dizin, state), n = dizin.reduce((a, d) => a + d.kel, 0), bitmis = (d) => d.l.reduce((a, s) => a + gor(state, s).filter((y) => y === 3).length, 0);
  return (
    <>
      <ModuleBar title={t(lang, "kd.title")} sub={t(lang, "kd.sub", { n, k: dizin.length })} onBack={onBack} />
      <div className="dar">
        <KopruSeridi store={store} go={go} />
        {x ? <section className="on kd-on"><p className="on-c">{t(lang, "kd.next")}</p><h2 className="en" lang="en">{x.ad}</h2><p className="on-m"><span className={"lvdot is-s " + lvCls(x.lv)}>{x.lv}</span> {pick(lang, ...x.d.ad)}, {t(lang, "gu.min", { n: x.dk })}</p><button className="af-q-next" onClick={() => go("dosya", { f: x.f, id: x.id })}>{t(lang, "kd.go")} <ArrowRight size={17} /></button></section> : null}
        <p className="lead kd-l">{t(lang, "kd.lead")}</p>
        <div className="wall kd-w">{dizin.map((d) => { const b = bitmis(d); return (
          <button key={d.f} className="tile" onClick={() => go("dosya", { f: d.f })}>
            <span className="kd-m">{d.l.map((s) => <Uclu key={s.id} d={gor(state, s)} size={34} />)}</span>
            <span className="tile-t"><b>{pick(lang, ...d.ad)}</b><small>{t(lang, b ? "kd.topicDone" : "kd.topicNew", { a: d.kel, b })}</small></span>
          </button>); })}</div>
        <p className="fine kd-f">{t(lang, "kd.legend")}</p>
      </div>
    </>
  );
}

function Konu({ d, store, go, onBack }) {
  const lang = useLang(), { state } = store;
  return (
    <>
      <ModuleBar title={pick(lang, ...d.ad)} sub={t(lang, "kd.topicNew", { a: d.kel })} onBack={onBack} />
      <div className="dar">
        <p className="lead kd-l">{pick(lang, ...d.oz)}</p>
        <div className="rows">{d.l.map((s) => { const h = gor(state, s); return (
          <button key={s.id} className="row kd-r" onClick={() => go("dosya", { f: d.f, id: s.id })}>
            <Uclu d={h} size={58} ad={t(lang, "kd.state", { l: s.w.map((w, i) => `${w} ${h[i]}/3`).join(", ") })} />
            <span className="row-t">{s.w.map((w, i) => <span key={w} className="kd-rw"><b className="en" lang="en">{w}</b><small>{s.tr[i]}</small></span>)}</span>
            <span className={"lvdot is-s " + lvCls(s.lv)}>{s.lv}</span>
          </button>); })}</div>
        <p className="fine kd-f">{t(lang, "kd.legend")}</p>
      </div>
    </>
  );
}

/* ---------- bir kelimenin dosyası ---------- */
export function KelimeDosyasi({ w, store, acik = true }) {
  const lang = useLang(), var_ = inDeck(store.state, w.w), soyle = (x) => speak(x, { rate: 0.85 });
  return (
    <article className={"kd" + (acik ? " is-on" : "")}>
      <header className="kd-h"><div><h2 className="en" lang="en">{w.w}</h2><p><b>{w.tr}</b> <small>{TUR(w.t, lang)}</small></p></div><Say text={w.w} big /></header>
      <p className="kd-a"><Bicim>{pick(lang, ...w.a)}</Bicim></p>
      <button className="kd-c" onClick={() => soyle(w.s[0])}><span className="en" lang="en">{w.s[0]}</span><small>{w.s[1]}</small></button>
      <section><h3>{t(lang, "kd.coll")}</h3>
        {w.c.map(([ad, l]) => <div key={ad[1]} className="kd-g"><p>{pick(lang, ...ad)}</p><ul>{l.map(([a, k, b, tr]) => <li key={a + k + b}><button onClick={() => soyle([a, k, b].filter(Boolean).join(" "))}><span className={"kd-k en" + ((a + k + b).length < 32 ? " is-tek" : "")} lang="en"><i>{a}</i> <b>{k}</b> <i>{b}</i></span><small>{tr}</small></button></li>)}</ul></div>)}</section>
      <section><h3>{t(lang, "kd.fam")}</h3><ul className="kd-y">{w.y.map(([x, tur, tr]) => <li key={x + tur}><b className="en" lang="en">{x}</b><small>{TUR(tur, lang)}</small><span>{tr}</span></li>)}</ul></section>
      {w.f.map(([x, tr, en]) => <section key={x}><h3>{t(lang, "kd.conf")} <span className="en" lang="en">{x}</span></h3><p className="kd-p"><Bicim>{pick(lang, tr, en)}</Bicim></p></section>)}
      <section><h3>{t(lang, "kd.trap")}</h3><ul className="ds-x kd-x"><li><p className="is-no"><X size={18} /> <span className="en" lang="en">{w.x[0]}</span></p><p className="is-ok"><Check size={18} /> <span className="en" lang="en">{w.x[1]}</span></p><span className="ds-w"><Bicim>{pick(lang, w.x[2], w.x[3])}</Bicim></span></li></ul></section>
      {w.n ? <section><h3>{t(lang, "kd.novel")}</h3><p className="kd-p"><Bicim>{pick(lang, ...w.n)}</Bicim></p></section> : null}
      <button className={"wi-add" + (var_ ? " is-in" : "")} disabled={var_} onClick={() => store.addCard({ w: w.w, tr: w.tr, pos: w.t, lv: w.lv, ex: w.s[0] }, { ex: w.s[0], src: "kd:" + w.w })}>{var_ ? <><Check size={17} /> {t(lang, "sz.inDeck")}</> : <><Plus size={17} /> {t(lang, "sz.add")}</>}</button>
    </article>
  );
}

/* üç dosyayı oku, sonra karışık görevler. Telefonda dosyalar tek tek, geniş ekranda üç sütun yan yana */
export function UcluCalis({ s, liste, coz, store, award, go, onSoru, onBitti, sonEtiket }) {
  const lang = useLang(), [kip, setKip] = useState(coz ? "coz" : "oku"), [i, setI] = useState(0), [bak, setBak] = useState(null), kapa = useKapat(!!bak, () => setBak(null));
  const gec = (f) => { f(); window.scrollTo(0, 0); }, gorev = () => gec(() => setKip("coz"));
  if (kip === "oku") return (
    <div className="kd-o">
      <div className="af-seg kd-s" role="tablist">{s.w.map((w, k) => <button key={w.w} role="tab" aria-selected={i === k} className={"af-seg-btn en" + (i === k ? " is-on" : "")} lang="en" onClick={() => setI(k)}>{w.w}</button>)}</div>
      <div className="kd-u">{s.w.map((w, k) => <KelimeDosyasi key={w.w} w={w} store={store} acik={i === k} />)}</div>
      <div className="cl-b kd-b">
        {i < 2 ? <button className="af-q-next kd-tel" onClick={() => gec(() => setI(i + 1))}>{t(lang, "kd.nextWord")} <span className="en" lang="en">{s.w[i + 1].w}</span> <ArrowRight size={17} /></button> : <button className="af-q-next kd-tel" onClick={gorev}>{t(lang, "kd.toTasks", { n: liste.length })} <ArrowRight size={17} /></button>}
        <button className="af-q-next kd-gen" onClick={gorev}>{t(lang, "kd.toTasks", { n: liste.length })} <ArrowRight size={17} /></button>
        {i < 2 ? <button className="af-ghost kd-tel" onClick={gorev}>{t(lang, "kd.skip")}</button> : null}
      </div>
    </div>
  );
  return (
    <div className="af-substage">
      <p className="lead kd-n">{t(lang, "kd.taskNote")} <button className="lnk" onClick={() => gec(() => setKip("oku"))}>{t(lang, "kd.toFiles")}</button></p>
      <Calisma liste={liste} store={store} award={award} go={go} onSoru={onSoru} onBitti={onBitti} sonEtiket={sonEtiket} alt={(e) => <button className="af-ghost kd-bak" onClick={() => setBak(e.w)}><FileText size={16} /> {t(lang, "kd.openWord")} <span className="en" lang="en">{e.w.w}</span></button>} />
      {bak ? <div className="af-modal-overlay" onClick={kapa}><div className="af-modal kd-mo" role="dialog" aria-modal="true" aria-label={bak.w} tabIndex={-1} ref={odakla} onClick={(x) => x.stopPropagation()}><button className="af-modal-x" onClick={kapa} aria-label={t(lang, "common.close")}><X size={18} /></button><KelimeDosyasi w={bak} store={store} /></div></div> : null}
    </div>
  );
}
/* günün oturumunda ve üçlünün kendi ekranında aynı liste: önce görülmemişler, karışık sırayla */
export const ucluListe = (hepsi, js, haric = () => false) => karisik(js).map((j) => hepsi[j]).filter((e) => e && !haric(e));

function SetEkrani({ d, id, dizin, store, go, award, onBack }) {
  const lang = useLang(), { state } = store, yuk = useLoad(() => loadBirim("dosya", d.f, id), [d.f, id]), s = yuk.v, sec = useRef(null), [sonuc, setSonuc] = useState(null);
  if (s && (!sec.current || sec.current.id !== id)) { const h = dosyaListe(d.f, s), y = h.map((e, j) => (goruldu(state, e.k) ? -1 : j)).filter((j) => j >= 0); sec.current = { id, tekrar: !y.length, yarim: y.length > 0 && y.length < h.length, liste: ucluListe(h, y.length ? y : h.map((_, j) => j)) }; }
  useEffect(() => { setSonuc(null); }, [id]);
  const bas = <ModuleBar title={pick(lang, ...d.ad)} sub={s ? adlar(s) : ""} onBack={onBack} />;
  if (!s) return <>{bas}<Loading err={yuk.err} retry={yuk.retry}>{t(lang, "kd.loading")}</Loading></>;
  if (!sonuc) return <>{bas}<UcluCalis key={id} s={s} liste={sec.current.liste} coz={false} store={store} go={go} award={award} onBitti={(r) => { setSonuc(r); store.markDone("dosya:" + id); store.touchStreak(); for (const x of r) store.recordStat("Kelime dosyası", x.ok); window.scrollTo(0, 0); }} /></>;
  const dg = sonuc.filter((x) => x.ok).length, h = gor(state, s), x = sirada(dizin, state, id);
  return (
    <>{bas}
      <div className="af-substage ok-r">
        <div className="af-result"><div className="af-result-cap">{t(lang, sec.current.tekrar ? "kd.doneAgain" : "kd.done")}</div>
          <div className="kd-son"><Uclu d={h} size={132} ad={t(lang, "kd.state", { l: s.w.map((w, i) => `${w.w} ${h[i]}/3`).join(", ") })} /><ul>{s.w.map((w, i) => <li key={w.w}><b className="en" lang="en">{w.w}</b> <span>{h[i]}/3</span></li>)}</ul></div>
          <p className="af-result-blurb">{t(lang, h.every((y) => y === 3) ? "kd.doneFull" : "kd.donePart", { n: sonuc.length, d: dg })}</p></div>
        <div className="ok-a">{x ? <button className="af-q-next" onClick={() => go("dosya", { f: x.f, id: x.id })}>{t(lang, "kd.nextSet")} <span className="en" lang="en">{x.ad}</span> <ArrowRight size={16} /></button> : null}<button className="af-ghost" onClick={() => go("dosya", {})}>{t(lang, "kd.all")}</button></div>
        {sonuc.length - dg ? <><p className="fine"><NotebookPen size={15} /> {t(lang, "ok.saved", { n: sonuc.length - dg })} <button className="lnk" onClick={() => go("defter", {})}>{t(lang, "ok.toBook")}</button></p><Inceleme sonuc={sonuc} go={go} store={store} /></> : null}
        <SupportEndCard store={store} />
      </div>
    </>
  );
}

/* ---------- köprü: kitaptan sınava ---------- */
export const useKopru = () => useLoad(kopruKaynak, []).v;
/* bekleyen kelime varsa tek satırlık çağrı: ana ekranda, bölüm sonunda ve kelime dosyalarının başında */
export function KopruSeridi({ store, go }) {
  const lang = useLang(), k = useKopru(), l = bekleyenler(store.state, k); if (!l.length) return null;
  return <button className="devam kp-s" onClick={() => go("dosya", { kopru: 1 })}><BookOpen size={20} /><span className="devam-t"><b>{t(lang, "kp.strip", { n: l.length })}</b><small className="en" lang="en">{l.slice(0, 4).map((x) => x.v.w).join(", ")}{l.length > 4 ? "…" : ""}</small></span><ArrowRight size={20} /></button>;
}
/* l: [{ id, v, ex, src }]. Soruda kitaptaki cümle görünmez, çünkü cevabı ele verirdi; cevaptan sonra iki cümle yan yana gelir */
export function KopruCalis({ l, store, go, award, onBitti, sonEtiket }) {
  const lang = useLang(), yuk = useLoad(() => Promise.all([loadLibrary().catch(() => []), ...l.map((x) => loadKopru(x.v.w).catch(() => null))]), []);
  const liste = useMemo(() => (yuk.v ? l.map((x, i) => ({ x, k: yuk.v[i + 1] })).filter((y) => y.k).map(({ x, k }) => ({ k: "kp:" + x.id, q: { ...kopruSoru(k), e: k.t || `*${k.c.slice(...k.b)}*: ${k.r ? k.r[2] : x.v.tr}`, n: k.r ? `*${k.c.slice(...k.b)}*: ${k.r[3]}` : k.t || `*${k.c.slice(...k.b)}*: ${x.v.tr}` }, s: "dosya", m: { r: "kopru", id: x.id, lv: x.v.lv }, puan: 4, deftersiz: 1, x, kp: k })) : []), [yuk.v]); // eslint-disable-line react-hooks/exhaustive-deps
  const kitap = (src) => { const b = yuk.v && yuk.v[0].find((y) => y.id === src); return b ? pick(lang, b.tr, b.ad) : t(lang, "kp.aBook"); };
  useEffect(() => { if (yuk.v && !liste.length) onBitti([]); }, [!!yuk.v]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!liste.length) return <Loading err={yuk.err} retry={yuk.retry} />;
  return <Calisma liste={liste} store={store} go={go} award={award} onBitti={onBitti} sonEtiket={sonEtiket} onSoru={(e, c) => { if (c) store.setAlan("kopru", (o) => ({ ...(o || {}), [e.x.id]: gunNo() })); }}
    ust={(e) => <div className="kp-u"><p><BookOpen size={16} /> {t(lang, "kp.from", { b: kitap(e.x.src) })}</p><p>{t(lang, "kp.cue")} <b>{e.kp.r ? pick(lang, e.kp.r[2], e.kp.r[3]) : e.x.v.tr}</b></p></div>}
    alt={(e) => <><Ayrim w={e.x.v.w} kitap={[e.x.ex, kitap(e.x.src)]} sinav={e.kp.c} r={e.kp.r} />{e.kp.n ? <p className="kd-p kp-n"><Bicim>{pick(lang, ...e.kp.n)}</Bicim></p> : null}{e.kp.d && go ? <button className="af-ghost kd-bak" onClick={() => go("dosya", { f: e.kp.d[0], id: e.kp.d[1] })}><FileText size={16} /> {t(lang, "kd.openWord")} <span className="en" lang="en">{e.x.v.w}</span></button> : null}</>} />;
}
function KopruOdasi({ store, go, award, onBack }) {
  const lang = useLang(), k = useKopru(), l = useRef(null), [son, setSon] = useState(null), yok = useRef([]);
  if (k && !l.current) { l.current = bekleyenler(store.state, k).slice(0, 8); yok.current = bekleyenler(store.state, { kume: { has: (w) => !k.kume.has(w) }, bul: k.bul }).slice(0, 8); }
  const bas = <ModuleBar title={t(lang, "kp.title")} sub={t(lang, "kp.sub")} onBack={onBack} />;
  if (!l.current) return <>{bas}<Loading /></>;
  const not = yok.current.length ? <p className="fine kd-f">{t(lang, "kp.none", { l: yok.current.map((x) => x.v.w).join(", ") })}</p> : null;
  if (!l.current.length || son) return <>{bas}<div className="af-substage"><p className="lead">{t(lang, son ? "kp.done" : "kp.empty", { n: son ? son.length : 0, d: son ? son.filter((x) => x.ok).length : 0 })}</p><div className="ok-a kd-f"><button className="af-q-next" onClick={() => go("dosya", {})}>{t(lang, "kd.title")} <ArrowRight size={16} /></button><button className="af-ghost" onClick={() => go("kitaplik", {})}>{t(lang, "ev.lib")}</button></div>{not}</div></>;
  return <>{bas}<div className="af-substage"><p className="lead kd-n">{t(lang, "kp.lead")}</p><KopruCalis l={l.current} store={store} go={go} award={award} onBitti={(r) => { setSon(r); store.touchStreak(); }} />{not}</div></>;
}

/* ---------- kelime kartının arkası: yanına gelenler, ailesi, karıştığı kelime ve bir sınav sorusu ----------
   Dosyası olan kelimede elle yazılmış bilgiler, ötekilerde sözlükten gelenler */
const kelimeBilgi = async (w) => {
  const [s, k] = await Promise.all([loadEntry(w).catch(() => null), loadKopru(w).catch(() => null)]), u = k && k.d ? await loadBirim("dosya", ...k.d).catch(() => null) : null;
  return { s, k, u, d: u && u.w.find((x) => x.w === w) };
};
export function KelimeEk({ kart, store, award, go }) {
  const lang = useLang(), yuk = useLoad(() => kelimeBilgi(kart.w), [kart.w]), [soru, setSoru] = useState(null), b = yuk.v, { state } = store;
  if (!b) return null;
  const c = (b.d ? b.d.c.flatMap(([, l]) => l.slice(0, 2)).map(([a, k, z]) => [a, k, z].filter(Boolean).join(" ")) : (b.s && b.s.c) || []).slice(0, 4), f = (b.d ? b.d.y.map((x) => x[0]) : (b.s && b.s.f) || []).filter((x) => x.toLowerCase() !== kart.w.toLowerCase()).slice(0, 4), kar = b.d && b.d.f[0];
  const sor = () => {
    if (b.d) { const i = b.u.w.indexOf(b.d), l = dosyaListe(b.k.d[0], b.u).slice(3 * i, 3 * i + 3); setSoru([[...l].sort((p, q) => ((state.soru || {})[p.k] || [0, 0, 0, 0])[3] - ((state.soru || {})[q.k] || [0, 0, 0, 0])[3])[0]]); return; }
    const y = b.k.c.slice(...b.k.b); setSoru([{ k: "kp:" + kart.id, q: { ...kopruSoru(b.k), e: b.k.t || `*${y}*: ${b.k.r ? b.k.r[2] : kart.tr}`, n: b.k.r ? `*${y}*: ${b.k.r[3]}` : b.k.t || `*${y}*: ${kart.tr}` }, s: "dosya", m: { r: "kopru", id: kart.id, lv: kart.lv }, puan: 4, deftersiz: 1 }]);
  };
  if (!c.length && !f.length && !b.k) return null;
  return (
    <div className="ke">
      {c.length ? <p><span>{t(lang, "ke.coll")}</span> <span className="en" lang="en">{c.join(", ")}</span></p> : null}
      {f.length ? <p><span>{t(lang, "ke.fam")}</span> <span className="en" lang="en">{f.join(", ")}</span></p> : null}
      {kar ? <p><span>{t(lang, "ke.conf")}</span> <span className="en" lang="en">{kar[0]}</span></p> : null}
      {b.k ? (soru ? (soru === 1 ? <p className="ke-ok"><Check size={16} /> {t(lang, "ke.done")}</p> : <div className="ke-q"><Calisma liste={soru} store={store} award={award} go={go} onBitti={() => setSoru(1)} sonEtiket={t(lang, "ke.back")} /></div>) : <button className="af-ghost" onClick={sor}>{t(lang, "ke.ask")}</button>) : null}
    </div>
  );
}
