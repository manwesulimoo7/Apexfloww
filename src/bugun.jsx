/* ============================================================
   APEXFLOW :: BUGÜN — günün 20 dakikalık oturumu
   Ana ekranda tek düğme: ne çalışacağın, neden, kaç dakika, nerede kaldın.
   Akış: tekrar → yeni malzeme → yanlışın çözümü → aynı beceri yeni metinde → yarın.
   Plan oturum.js'ten gelir; her cevap anında kaydedilir, yarıda kalan oturum aynı yerden sürer.
============================================================ */
import React, { useState, useMemo, useRef, useEffect } from "react";
import { ArrowRight, BookOpen, Check, Eye, NotebookPen, SkipForward, Target, X } from "lucide-react";
import { VOCAB } from "./catalog.js";
import { useLang, t, pick } from "./i18n.js";
import { buildVocabSession, speechSupported } from "./lib.js";
import { loadBirim } from "./kaynak.js";
import { kaynaklar, denemeler } from "./dizinler.js";
import { cumleler, kanitCumle, goruldu, maskele, dinBec, GUN } from "./ogren.js";
import { DinleMasa, DinleInceleme, DinleKaynak, KacanYaz, kacanCumleler, dinleListe } from "./dinle.jsx";
import { oturumPlani, oturumAc, oturumBitir, kayitOku, disBitti, disYol, adimSonuc, bugunBiten, adres, taniGerek, taniPlani, alanOf } from "./oturum.js";
import { BICIM, turAdi, adet } from "./bicim.js";
import { ModuleBar, SupportEndCard } from "./modules.jsx";
import { useLoad, Loading, Say } from "./kelime.jsx";
import { Metin, Sozlukce, kanitaKay } from "./metin.jsx";
import { Calisma, Geri, Ikili, Bicim, kisaSoru, verilenMetin } from "./calis.jsx";
import { okumaListe, becAdi } from "./okuma.jsx";
import { paketListe } from "./paket.jsx";
import { UcluCalis, KopruCalis, KopruSeridi, KelimeEk, dosyaListe, ucluListe } from "./dosya.jsx";
import { soruGetir, useKanit, Ust } from "./defter.jsx";
import { sinavAdi, bugunku, denemeVar, kodAdi } from "./program.jsx";
import { gunIsleri } from "./plan.js";

const anaAdim = (p) => p.adimlar.find((x) => x.s === "ana");

/* bir adımın başlığı: soru türü, dersin ya da görevin adı */
export function isBasligi(p, lang) {
  if (p.kod === "tani") return t(lang, "gu.tani");
  const a = anaAdim(p); if (p.kod[0] === "p") return pick(lang, ...turAdi(p.sinav, p.kod.slice(2)));
  if (a.r === "konusma") return t(lang, "gu.konusma"); if (a.r === "dinleme") return t(lang, "gu.a_dinleme"); if (a.r === "okuma") return t(lang, "gu.okuma"); if (a.r === "dosya") return a.ad; return pick(lang, a.tr, a.ad);
}
const anaTur = (a) => (a.r === "ders" ? "ders" : a.r === "yazma" ? "yazma" : ["konusma", "sahne", "dinleme"].includes(a.r) ? a.r : a.r === "dosya" ? "dosya" : a.n ? "metin" : "cumle");
const adimAd = (a, lang) => (a.s === "tani" ? kodAdi([a.sinav, a.kod], lang) : t(lang, a.s === "ana" ? "gu.a_" + anaTur(a) : a.s === "coz" ? "gu.s_coz" : a.s === "tekrar" ? "gu.s_tekrar" : a.s === "kopru" ? "gu.s_kopru" : "gu.s_uyg"));
const taniSoru = (p) => p.adimlar.reduce((x, y) => x + y.js.length, 0);
function altSatir(p, lang) {
  if (p.kod === "tani") return t(lang, "gu.alt_tani", { e: sinavAdi(p.sinav, lang), n: taniSoru(p), t: p.adimlar.length });
  const a = anaAdim(p), e = sinavAdi(p.sinav, lang), n = (a.js || []).length, tur = anaTur(a);
  return t(lang, "gu.alt_" + tur, { e, n, ad: a.ad || "", lv: a.lv || "" });
}
const becAd = (B, b, lang) => { if (B && becAdi(B, b, lang) !== b) return becAdi(B, b, lang).toLocaleLowerCase(lang); const m = /^(yds|yokdil|ielts|toefl)-(.+)$/.exec(b || ""); return m ? pick(lang, ...turAdi(m[1].toUpperCase(), m[2])).toLocaleLowerCase(lang) : b; };
/* gerekçe: sayılar oturum.js'in kullanıcı kayıtlarından okuduğu sayılardır */
export function nedenYaz(p, B, lang, lv) {
  const x = p.neden, tur = p.kod.slice(2), a = anaAdim(p); if (x.k === "tani") return t(lang, "gu.n_tani");
  if (x.k === "taniSon") return t(lang, "gu.n_taniSon", { y: x.y, n: x.n });
  if (x.k === "zayif") return t(lang, "gu.n_zayif", { b: becAd(B, x.b, lang), y: x.y, n: x.n });
  if (x.k === "ilk" && (a.r === "dosya" || a.r === "sahne")) return t(lang, a.r === "dosya" ? "gu.n_ilkDosya" : "gu.n_ilkSahne");
  if (x.k === "ilk") { const b = p.kod[0] === "p" ? turNo(p.sinav, tur) : null; return b ? t(lang, "gu.n_ilkNo", { n: b[1] - b[0] + 1, a: b[0], b: b[1] }) : t(lang, p.sinav === "GENEL" ? "gu.n_ilkGenel" : "gu.n_ilk", { e: sinavAdi(p.sinav, lang), lv: a.lv || lv }); }
  if (x.k === "ara") return t(lang, x.g === 0 ? "gu.n_araBugun" : x.g === 1 ? "gu.n_araDun" : "gu.n_ara", { g: x.g }) + (x.n ? " " + t(lang, "gu.n_araSonuc", { n: x.n, d: x.d }) : "");
  return t(lang, "gu.n_" + x.k, { lv: x.k === "temel" ? lv : a.lv || lv, e: sinavAdi(p.hedef, lang) });
}
const turNo = (sinav, tur) => { const b = BICIM[sinav] && BICIM[sinav].b.find((x) => x.tur === tur); return b && b.no; };
const havuzNotu = (a, lang) => (a.metin ? t(lang, "gu.p_metin") : a.baska ? t(lang, "gu.p_baska", { e: a.baska === "alan" ? t(lang, "gu.p_alan") : sinavAdi(a.baska, lang) }) : null);

/* adım karoları: dakika, ad; biten turkuaz, sıradaki beyaz çerçeveli */
export function Karolar({ adimlar, at }) {
  const lang = useLang();
  return <ol className="gk">{adimlar.map((a, i) => <li key={i} className={i < at ? "is-ok" : i === at ? "is-now" : ""} aria-current={i === at ? "step" : undefined}><b>{i < at ? <Check size={22} aria-label={t(lang, "gu.ok")} /> : a.dk}{i < at ? null : <small>{t(lang, "gu.dk")}</small>}</b><span>{adimAd(a, lang)}</span></li>)}</ol>;
}

/* ana ekranın cevabı: "Bugün ne çalışacağım?" */
export function BugunKarti({ store, go, onSeviye }) {
  const lang = useLang(), { state } = store, K = useLoad(kaynaklar, []), kayit = kayitOku(state), acik = kayit.acik, biten = bugunBiten(state);
  const plan = useMemo(() => (K.v ? oturumPlani(state, K.v) : null), [K.v, state.oturum, state.plan, state.level, state.soru]); // eslint-disable-line react-hooks/exhaustive-deps
  const bakis = plan && plan.neden.k === "temel" && taniGerek(state, plan.hedef) ? taniPlani(state, K.v, plan.hedef, { lv: "B1", alan: alanOf(state.plan) }) : null;      // temeli kurulan öğrenci de sınavın sorularını merak edebilir
  const kalan = state.plan && state.plan.tarih && state.plan.sinav !== "GENEL" ? Math.round((new Date(state.plan.tarih + "T12:00:00") - new Date().setHours(12, 0, 0, 0)) / GUN) : null;
  const ust = <p className="gu-u">{t(lang, "gu.q")}{kalan != null && kalan >= 0 ? <span>{t(lang, "pr.left", { e: sinavAdi(state.plan.sinav, lang), n: kalan })}</span> : null}</p>;
  const diz = useLoad(denemeler, []), [gec, setGec] = useState(false), denemeli = !gec && diz.v && !gunIsleri(state.plan, new Date(), 0, denemeVar(diz.v, state)).includes("oturum") && !bugunku(state).deneme;
  const ac = (x) => { store.setAlan("oturum", (o) => ({ ...kayitOku({ oturum: o }), acik: oturumAc(x) })); go("bugun", {}); }, basla = () => ac(plan);
  if (!state.level && !acik) return <div className="gu">{ust}<h1>{t(lang, "gu.noLevel")}</h1><p className="gu-n">{t(lang, "gu.noLevelP")}</p>
    <button className="hero-cta" onClick={() => onSeviye("test")}><span><b>{t(lang, "ba.test")}</b><small>{t(lang, "ba.testP")}</small></span><ArrowRight size={22} /></button><button className="hero-link gu-alt" onClick={() => onSeviye("sec")}>{t(lang, "ba.know")}</button></div>;
  if (!K.v && !acik) return <div className="gu">{ust}{K.err ? <><h1>{t(lang, "review.title")}</h1><p className="gu-n">{t(lang, "gu.offline")}</p><button className="hero-cta" onClick={() => go("vocab", {})}><span><b>{t(lang, "gu.start")}</b></span><ArrowRight size={22} /></button><button className="hero-link" onClick={K.retry}>{t(lang, "ky.retry")}</button></> : <><h1 className="is-bekle">{t(lang, "gu.loading")}</h1><div className="gu-bos" /></>}</div>;
  if (acik) {
    const a = acik.adimlar[acik.adim] || acik.adimlar[0], n = (a.js || []).length, coz = adimSonuc(acik, a).length;
    return <div className="gu">{ust}<h1>{isBasligi(acik, lang)}</h1><p className="gu-n">{t(lang, n && coz ? "gu.whereN" : "gu.where", { a: acik.adim + 1, s: adimAd(a, lang).toLocaleLowerCase(lang), c: coz, n: n - coz })}</p><Karolar adimlar={acik.adimlar} at={acik.adim} />
      <button className="hero-cta" onClick={() => go("bugun", {})}><span><b>{t(lang, "gu.resume")}</b><small>{t(lang, "gu.min", { n: acik.adimlar.slice(acik.adim).reduce((x, y) => x + y.dk, 0) })}</small></span><ArrowRight size={22} /></button></div>;
  }
  if (!plan) return null;
  if (denemeli && !biten.length) return <div className="gu">{ust}<h1>{t(lang, "gu.exam")}</h1><p className="gu-n">{t(lang, "gu.examP")}</p>
    <button className="hero-cta" onClick={() => go("deneme", {})}><span><b>{t(lang, "gu.examGo")}</b></span><ArrowRight size={22} /></button><button className="hero-link gu-alt" onClick={() => setGec(true)}>{t(lang, "gu.examNo")}</button></div>;
  if (biten.length) {
    const x = biten[biten.length - 1];
    return <div className="gu">{ust}<h1>{t(lang, "gu.done")}</h1><p className="gu-n">{x.n ? t(lang, "gu.doneLine", { n: x.n, d: x.d }) + " " : ""}{t(lang, "gu.next", { ad: isBasligi(plan, lang) })}</p>
      <button className="hero-cta" onClick={basla}><span><b>{t(lang, "gu.more")}</b><small>{isBasligi(plan, lang)}, {t(lang, "gu.min", { n: plan.dk })}</small></span><ArrowRight size={22} /></button></div>;
  }
  return <div className="gu">{ust}<h1>{isBasligi(plan, lang)}</h1><p className="gu-a">{altSatir(plan, lang)}</p><Karolar adimlar={plan.adimlar} at={-1} />
    <p className="gu-n"><Target size={17} /> <span>{nedenYaz(plan, K.v.B, lang, state.level)}</span></p>
    <button className="hero-cta" onClick={basla}><span><b>{t(lang, "gu.start")}</b><small>{t(lang, "gu.min", { n: plan.dk })}</small></span><ArrowRight size={22} /></button>
    {plan.kod === "tani" ? <button className="hero-link gu-alt" onClick={() => store.setAlan("basla", (b) => ({ ...b, tani: 0 }))}>{t(lang, "gu.taniGec")}</button> : bakis ? <button className="hero-link gu-alt" onClick={() => ac(bakis)}>{t(lang, "gu.taniBak", { e: sinavAdi(plan.hedef, lang) })}</button> : null}</div>;
}

/* ---------- oturum ekranı ---------- */
export function BugunOdasi({ store, go, award, onBack }) {
  const lang = useLang(), { state } = store, K = useLoad(kaynaklar, []), acik = kayitOku(state).acik, [biten, setBiten] = useState(null);
  const yaz = (f) => store.setAlan("oturum", (o) => { const k = kayitOku({ oturum: o }); return k.acik ? { ...k, acik: f(k.acik) } : k; });
  useEffect(() => { window.scrollTo(0, 0); }, [acik && acik.adim, !!biten]); // eslint-disable-line react-hooks/exhaustive-deps
  const bas = (sub) => <ModuleBar title={t(lang, "gu.title")} sub={sub} onBack={onBack} />;
  if (biten) return <>{bas(sinavAdi(biten.sinav, lang))}{biten.kod === "tani" ? <SonTani acik={biten} K={K.v} store={store} go={go} onBack={onBack} onSonra={(x) => { store.setAlan("oturum", (o) => ({ ...kayitOku({ oturum: o }), acik: oturumAc(x) })); setBiten(null); }} /> : <Son acik={biten} K={K.v} store={store} go={go} onBack={onBack} />}</>;
  if (!K.v) return <>{bas()}<Loading err={K.err} retry={K.retry}>{t(lang, "gu.loading")}</Loading></>;
  if (!acik) return <>{bas()}<Onizle K={K.v} store={store} /></>;
  const a = acik.adimlar[acik.adim], son = acik.adim + 1 >= acik.adimlar.length, tani = acik.kod === "tani";
  const ileri = (gec) => {                                              // gec: başka ekrandaki iş atlandı, bitti sayılmaz
    const atla = gec === "gec" ? { gec: 1 } : {};
    if (!son) { yaz((x) => (x.adim === acik.adim ? { ...x, ...atla, adim: x.adim + 1 } : x)); return; }
    if (atla.gec) yaz((x) => ({ ...x, ...atla }));
    setBiten({ ...(kayitOku(store.state).acik || acik), ...atla }); store.setAlan("oturum", (o) => oturumBitir(kayitOku({ oturum: o }))); store.bumpDaily("oturum"); store.touchStreak();
  };
  const cevap = (k, ok, v) => yaz((x) => ({ ...x, c: { ...x.c, [k]: [ok ? 1 : 0, v] } }));
  const ortak = { a, acik, store, go, award, B: K.v.B, cevap, ileri, sonEtiket: son ? t(lang, "gu.toEnd") : t(lang, "gu.nextStep") };
  return (
    <>
      {bas([sinavAdi(acik.sinav, lang), isBasligi(acik, lang)].join(", "))}
      <div className="gu-k"><Karolar adimlar={acik.adimlar} at={acik.adim} /></div>
      <div key={acik.adim}>
        {a.s === "kopru" ? <KopruAdim {...ortak} /> : a.s === "tekrar" ? (a.tip === "yanlis" ? <TekrarYanlis {...ortak} /> : <TekrarKelime {...ortak} />)
          : a.s === "coz" ? (anaAdim(acik).r === "dinleme" ? <DinleCoz {...ortak} ana={anaAdim(acik)} /> : <Coz {...ortak} ana={anaAdim(acik)} yaz={yaz} />)
            : a.r === "dinleme" ? <DinleAdim {...ortak} /> : a.r === "dosya" ? <DosyaAdim {...ortak} /> : a.js ? <Malzeme {...ortak} /> : <Disarida {...ortak} />}
      </div>
      <p className="gu-x"><button className="lnk" onClick={() => { if (tani) store.setAlan("basla", (b) => ({ ...b, tani: 0 })); store.setAlan("oturum", (o) => ({ ...kayitOku({ oturum: o }), acik: null })); }}>{t(lang, tani ? "gu.taniGec" : "gu.drop")}</button></p>
    </>
  );
}
function Onizle({ K, store }) {
  const lang = useLang(), { state } = store, plan = useMemo(() => oturumPlani(state, K), [K, state.oturum]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!plan) return <p className="lead">{t(lang, "tu.noPool")}</p>;
  return <div className="dar"><section className="on"><p className="on-c">{t(lang, bugunBiten(state).length ? "gu.nextOne" : "gu.q")}</p><h2>{isBasligi(plan, lang)}</h2><p className="on-m">{altSatir(plan, lang)}</p><Karolar adimlar={plan.adimlar} at={-1} /><p className="on-n"><Target size={16} /> {nedenYaz(plan, K.B, lang, state.level)}</p>
    <button className="af-q-next" onClick={() => store.setAlan("oturum", (o) => ({ ...kayitOku({ oturum: o }), acik: oturumAc(plan) }))}>{t(lang, "gu.start")}, {t(lang, "gu.min", { n: plan.dk })} <ArrowRight size={17} /></button></section></div>;
}
const Bas = ({ h, p, not }) => <header className="gu-b"><h2>{h}</h2>{p ? <p className="lead">{p}</p> : null}{not ? <p className="fine">{not}</p> : null}</header>;

/* 1. adım: defterden vakti gelen iki yanlış */
function TekrarYanlis({ a, store, award, go, ileri, cevap, acik, sonEtiket }) {
  const lang = useLang(), kn = useKanit(), yuk = useLoad(async () => (await Promise.all(a.ks.filter((k) => !acik.c[k] && (store.state.yanlis || {})[k]).map((k) => soruGetir({ ...store.state.yanlis[k], k }, lang).catch(() => null)))).filter((x) => x && x.q), []);
  useEffect(() => { if (yuk.v && !yuk.v.length) ileri(); }, [yuk.v]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!yuk.v || !yuk.v.length) return <Loading err={yuk.err} retry={yuk.retry}>{t(lang, "yd.loading")}</Loading>;
  return <div className="af-substage"><Bas h={t(lang, "gu.tekrarH", { n: yuk.v.length })} p={t(lang, "gu.tekrarP")} />
    <Calisma liste={yuk.v} store={store} award={award} go={null} tekrar onBitti={() => ileri()} sonEtiket={sonEtiket} onKanit={kn.goster} onSoru={(e, c) => { if (c) cevap(e.k, c.ok, c.v); else kn.sil(); }}
      ust={(e) => <Ust e={e} kn={kn} store={store} go={go} lang={lang} />} /></div>;
}
/* ya da vakti gelen kelimeler */
function TekrarKelime({ a, store, award, ileri, sonEtiket }) {
  const lang = useLang(), ids = useRef(null), [i, setI] = useState(0), [ac, setAc] = useState(false);
  if (!ids.current) ids.current = buildVocabSession(store.state.srs, VOCAB, store.state.level || "A1", { size: a.n, maxNew: 0 }).ids;
  const kart = VOCAB.find((v) => v.id === ids.current[i]);
  useEffect(() => { if (!kart) ileri(); }, [!kart]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!kart) return null;
  const not = (g) => { store.gradeCard(kart.id, g, kart.aka); store.bumpDaily("vocab"); store.touchStreak(); if (i + 1 >= ids.current.length) ileri(); else { setI(i + 1); setAc(false); } }, bag = (store.state.baglam || {})[kart.id];
  return <div className="af-substage"><Bas h={t(lang, "gu.kelimeH", { n: ids.current.length })} p={t(lang, "gu.kelimeP")} />
    <div className="af-srs"><p className="af-q-prog">{t(lang, "cl2.of", { a: i + 1, b: ids.current.length })}</p><div className="af-srs-word">{kart.w} <Say text={kart.w} /></div>
      {!ac ? <button className="af-srs-reveal" onClick={() => setAc(true)}><Eye size={15} /> {t(lang, "vr.reveal")}</button> : <>
        <div className="af-srs-back"><div className="af-srs-tr">{kart.tr}</div><div className="af-srs-ex">“{(bag && bag.ex) || kart.ex}”</div><KelimeEk key={kart.id} kart={kart} store={store} award={award} /></div>
        <div className="af-srs-grades"><button className="af-srs-grade is-again" onClick={() => not("again")}>{t(lang, "vr.again")}</button><button className="af-srs-grade is-good" onClick={() => not("good")}>{t(lang, "vr.good")}</button><button className="af-srs-grade is-easy" onClick={() => not("easy")}>{t(lang, "vr.easy")}</button></div></>}
    </div><p className="fine">{i + 1 >= ids.current.length ? sonEtiket : null}</p></div>;
}

/* kitapta yakalanan kelimeler sınav cümlesinde: oturum yarıda kalırsa yalnız görülmemiş olanlar sorulur */
function KopruAdim({ a, store, go, award, ileri, sonEtiket }) {
  const lang = useLang(), l = useRef(null);
  if (!l.current) l.current = a.ids.filter((id) => !(store.state.kopru || {})[id]).map((id) => ({ id, v: VOCAB.find((v) => v.id === id), ...((store.state.baglam || {})[id] || {}) })).filter((x) => x.v);
  useEffect(() => { if (!l.current.length) ileri(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return l.current.length ? <div className="af-substage"><Bas h={t(lang, "gu.kopruH", { n: l.current.length })} p={t(lang, "kp.lead")} /><KopruCalis l={l.current} store={store} go={go} award={award} onBitti={() => ileri()} sonEtiket={sonEtiket} /></div> : null;
}
/* üç kelimenin dosyası ve karışık görevler */
function DosyaAdim({ a, acik, store, go, award, B, cevap, ileri, sonEtiket }) {
  const lang = useLang(), { yuk, m, hepsi } = useMalzeme(a, B), liste = useRef(null);
  if (hepsi && !liste.current) liste.current = ucluListe(hepsi, a.js, (e) => !!acik.c[e.k]);
  useEffect(() => { if (liste.current && !liste.current.length) ileri(); }, [!!hepsi]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m || !liste.current.length) return <Loading err={yuk.err} retry={yuk.retry}>{t(lang, "kd.loading")}</Loading>;
  return <UcluCalis s={m} liste={liste.current} coz={liste.current.length < a.js.length} store={store} go={go} award={award} sonEtiket={sonEtiket} onSoru={(e, c) => { if (c) cevap(e.k, c.ok, c.v); }} onBitti={(s) => { for (const x of s) store.recordStat("Kelime dosyası", x.ok); store.markDone("dosya:" + m.id); ileri(); }} />;
}

/* "sınavını tanı" adımının başlığı: türün adı, öğrencinin ne yapacağı ve sınavdaki yeri */
function TaniBas({ a }) {
  const lang = useLang(), b = BICIM[a.sinav].b.find((x) => x.tur === (a.kod === "l" ? "@dinle" : a.kod.slice(2))), n = b && adet(b);
  return <Bas h={kodAdi([a.sinav, a.kod], lang)} p={b ? pick(lang, ...b.is) + "." : null} not={n ? t(lang, "gu.taniYer", { n, a: b.no[0], b: b.no[1] }) : null} />;
}
/* malzemeyi yükle ve soru listesine çevir */
const useMalzeme = (a, B) => { const yuk = useLoad(() => loadBirim(a.r, a.f, a.id), [a.id]), hepsi = useMemo(() => (!yuk.v ? null : a.r === "okuma" ? okumaListe(yuk.v, B) : a.r === "dinleme" ? dinleListe(yuk.v, B) : a.r === "dosya" ? dosyaListe(a.f, yuk.v) : paketListe(a.f, yuk.v)), [yuk.v, B]); return { yuk, m: yuk.v, hepsi }; }; // eslint-disable-line react-hooks/exhaustive-deps
/* 2. ve 4. adım: yeni metin ya da yeni cümleler */
function Malzeme({ a, acik, store, go, award, B, cevap, ileri, sonEtiket }) {
  const lang = useLang(), { state } = store, { yuk, m, hepsi } = useMalzeme(a, B), liste = useRef(null), [yan, setYan] = useState("sol"), [kanit, setKanit] = useState([]), kutu = useRef(null);
  useEffect(() => { if (kanit.length && yan === "sol") requestAnimationFrame(() => kanitaKay(kutu.current)); }, [kanit, yan]);
  if (hepsi && !liste.current) liste.current = a.js.map((j) => hepsi[j]).filter((e) => e && !acik.c[e.k]);      // girişte dondurulur
  useEffect(() => { if (liste.current && !liste.current.length) ileri(); }, [!!hepsi]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m || !liste.current.length) return <Loading err={yuk.err} retry={yuk.retry}>{t(lang, "ok.opening")}</Loading>;
  const metinli = !!m.p, on = (a.r === "okuma" ? "article:" : "paket:") + m.id;
  const bitti = (s) => { for (const x of s) store.recordStat(a.r === "okuma" ? "Okuma" : "pk:" + a.f, x.ok); if (hepsi.every((e) => goruldu(state, e.k) || s.some((x) => x.e.k === e.k))) store.markDone(on); ileri(); };
  const goster = metinli ? (e, k) => { setKanit([...k]); setYan("sol"); requestAnimationFrame(() => kanitaKay(kutu.current)); } : null;
  const soru = <div className="ok-q"><Calisma liste={liste.current} store={store} award={award} go={go} onBitti={bitti} onKanit={goster} onSoru={(e, c) => { if (c) cevap(e.k, c.ok, c.v); else setKanit([]); }} sonEtiket={sonEtiket} /></div>;
  const uyg = a.s === "uyg", bas = a.s === "tani" ? <TaniBas a={a} /> : <Bas h={t(lang, uyg ? "gu.uygH" : metinli ? "gu.metinH" : "gu.cumleH", { n: liste.current.length })} p={uyg ? t(lang, "gu.uygP") : null} not={havuzNotu(a, lang) || (m.y ? pick(lang, m.y[0], m.y[1]) : null)} />;
  if (!metinli) return <div className="af-substage">{bas}{soru}</div>;
  return <>{bas}<Ikili yan={yan} setYan={setYan} solAd={<><BookOpen size={16} /> {t(lang, "dn.passage")}</>} sagAd={t(lang, "dn.questions")}
    sol={<article className="ok-m">{m.ad ? <header className="ok-h"><h2 className="en">{m.ad}</h2>{m.tr ? <p>{m.tr}</p> : null}</header> : null}<Metin p={m.p} w={m.w} kanit={kanit} kal={m.kal} harf={m.s.some((q) => q.par) || m.harf} store={store} go={go} kaynak={(a.r === "okuma" ? "ok:" : "pk:") + m.id} kutu={kutu} /><button className="af-q-next ok-go" onClick={() => setYan("sag")}>{t(lang, "common.toQuestions")} <ArrowRight size={16} /></button><Kaynak m={m} /></article>} sag={soru} /></>;
}
function Kaynak({ m }) {
  const lang = useLang();
  return m.kaynak ? <p className="fine ok-src">{t(lang, "ok.sources")} {m.kaynak.map(([ad, u], i) => <React.Fragment key={i}>{i ? "; " : ""}{u ? <a href={u} target="_blank" rel="noreferrer" lang="en">{ad}</a> : ad}</React.Fragment>)}</p> : m.kur ? <p className="fine ok-src">{t(lang, "ok.fiction")}</p> : null;
}

/* dinleme adımı: parça ekranıyla aynı masa; sonuç ve açıklamalar burada, kaçırılan cümleler bir sonraki adımda */
function DinleAdim({ a, acik, store, go, award, B, cevap, ileri, sonEtiket }) {
  const lang = useLang(), { state } = store, { yuk, m, hepsi } = useMalzeme(a, B), liste = useRef(null), uyg = a.s === "uyg";
  if (hepsi && !liste.current) liste.current = a.js.map((j) => hepsi[j]).filter((e) => e && !acik.c[e.k]);
  useEffect(() => { if (liste.current && !liste.current.length) ileri(); }, [!!hepsi]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m || !liste.current.length) return <Loading err={yuk.err} retry={yuk.retry}>{t(lang, "dy.loading")}</Loading>;
  const bitti = (s, { oku }) => { for (const x of s) { cevap(x.e.k, x.ok, x.v); if (!oku) store.recordStat("Dinleme", x.ok); } if (hepsi.every((e) => goruldu(state, e.k) || s.some((x) => x.e.k === e.k))) store.markDone("listening:" + m.id); store.bumpDaily("listening"); };
  return <>{a.s === "tani" ? <TaniBas a={a} /> : <Bas h={t(lang, uyg ? "gu.uygH" : "gu.dinleH", { n: liste.current.length })} p={uyg ? t(lang, "gu.uygDinle") : `${m.ad}, ${m.tr}`} />}
    <DinleMasa m={m} liste={liste.current} store={store} award={award} go={go} onBitti={bitti} son={(s, { an }) => <div className="ok-r"><p className="dy-p" role="status"><b>{s.filter((x) => x.ok).length}/{s.length}</b> {t(lang, s.every((x) => x.ok) ? "gu.dinleTam" : "gu.dinleYan")}</p><div><DinleInceleme s={s} an={an} go={go} store={store} /></div><DinleKaynak m={m} /><button className="af-q-next" onClick={() => ileri()}>{sonEtiket} <ArrowRight size={17} /></button></div>} /></>;
}
/* dinlemede yanlışın çözümü: cevabın geçtiği cümle bir kez daha okunur, öğrenci duyduğunu yazar */
function DinleCoz({ acik, ana, store, go, award, B, ileri, sonEtiket }) {
  const lang = useLang(), { yuk, m, hepsi } = useMalzeme(ana, B), l = useRef(null), [son, setSon] = useState(null);
  if (hepsi && !l.current) { const s = adimSonuc(acik, ana).map((x) => ({ e: hepsi.find((e) => e.k === x.k), ok: x.ok })).filter((x) => x.e); l.current = speechSupported() ? kacanCumleler(m, s, 3) : { l: [] }; }
  useEffect(() => { if (l.current && !l.current.l.length) ileri(); }, [!!hepsi]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!hepsi || !l.current.l.length) return <Loading err={yuk.err} retry={yuk.retry}>{t(lang, "dy.loading")}</Loading>;
  const y = l.current.yanlis;
  return <div className="af-substage"><Bas h={t(lang, y ? "dy.dikteMiss" : "dy.dikteAll")} p={t(lang, y ? "dy.dikteMissP" : "dy.dikteAllP", { n: l.current.l.length })} />
    {son ? <><p className="kb-s" role="status"><Check size={18} /> {t(lang, son[0] === son[1] ? "dy.dikteFull" : "gu.dikteDone", { a: son[0], b: son[1] })}</p><button className="af-q-next" onClick={() => ileri()}>{sonEtiket} <ArrowRight size={17} /></button></>
      : <KacanYaz m={m} l={l.current.l} store={store} award={award} go={go} onBitti={(a, b) => setSon([a, b])} />}</div>;
}

/* ---------- 3. adım: yanlışın çözümü ----------
   Metinli soruda kanıtı öğrenci bulur; cümle sorusunda seçtiği şıkkı hangi gerekçenin elediğini seçer.
   İkiden az yanlış varsa saklanan "bir adım zor" soru sorulur. */
function Coz({ acik, ana, store, go, award, B, cevap, ileri, yaz, sonEtiket }) {
  const lang = useLang(), { yuk, m, hepsi } = useMalzeme(ana, B), l = useRef(null), at = acik.cz || 0;
  if (hepsi && !l.current) {
    const yan = adimSonuc(acik, ana).filter((x) => !x.ok).map((x) => ({ e: hepsi.find((e) => e.k === x.k), v: x.v })).filter((x) => x.e).slice(0, 2);
    l.current = [...yan, ...(yan.length < 2 && ana.yedek != null && hepsi[ana.yedek] && !goruldu(store.state, adres(ana, ana.yedek)) ? [{ e: hepsi[ana.yedek], zor: 1 }] : [])];
  }
  if (!hepsi) return <Loading err={yuk.err} retry={yuk.retry}>{t(lang, "ok.opening")}</Loading>;
  const x = l.current[at], sonuncu = at + 1 >= l.current.length, gec = () => { if (sonuncu) ileri(); else yaz((o) => ({ ...o, cz: (o.cz || 0) + 1 })); }, etiket = sonuncu ? sonEtiket : t(lang, "common.next");
  if (!x) return <div className="af-substage"><Bas h={t(lang, "gu.temizH")} p={t(lang, "gu.temizP")} /><button className="af-q-next" onClick={() => ileri()}>{sonEtiket} <ArrowRight size={17} /></button></div>;
  if (x.zor) return <Zor key={x.e.k} {...{ x, m, store, go, award, cevap, ilk: !at }} onBitti={() => gec()} etiket={etiket} />;
  const q = x.e.q, metinde = m.p && q.k && q.k.length && !x.e.q.pt, neden = q.x && q.x[x.v] && Object.keys(q.x).length >= 3;
  return metinde ? <KanitBul key={x.e.k} {...{ x, m, go, store, etiket }} onBitti={gec} /> : neden ? <NedenSec key={x.e.k} {...{ x, go, store, etiket }} onBitti={gec} />
    : <div className="af-substage" key={x.e.k}><Bas h={t(lang, "gu.bakH")} /><Soz e={x.e} v={x.v} /><Geri e={x.e} v={x.v} ok={false} go={go} store={store} /><button className="af-q-next" onClick={gec}>{etiket} <ArrowRight size={17} /></button></div>;
}
function Zor({ x, m, store, go, award, cevap, onBitti, etiket, ilk }) {
  const lang = useLang(), [yan, setYan] = useState("sag"), [kanit, setKanit] = useState([]), kutu = useRef(null);
  const goster = m.p ? (e, k) => { setKanit([...k]); setYan("sol"); requestAnimationFrame(() => kanitaKay(kutu.current)); } : null;
  const soru = <div className="ok-q"><Calisma liste={[x.e]} store={store} award={award} go={go} onBitti={onBitti} onKanit={goster} onSoru={(e, c) => { if (c) cevap(e.k, c.ok, c.v); }} sonEtiket={etiket} /></div>;
  const bas = <Bas h={t(lang, "gu.zorH")} p={t(lang, ilk ? "gu.zorP" : "gu.zorP2")} />;
  if (!m.p) return <div className="af-substage">{bas}{soru}</div>;
  return <>{bas}<Ikili yan={yan} setYan={setYan} solAd={<><BookOpen size={16} /> {t(lang, "dn.passage")}</>} sagAd={t(lang, "dn.questions")} sol={<article className="ok-m"><Metin p={m.p} w={m.w} kanit={kanit} kal={m.kal} harf={m.s.some((q) => q.par) || m.harf} store={store} go={go} kaynak={"gu:" + m.id} kutu={kutu} /></article>} sag={soru} /></>;
}
const Soz = ({ e, v }) => { const lang = useLang(); return <div className="gu-s"><p className="af-q-text" lang="en">{e.bag ? <span className="gu-bag">{e.bag[0]}</span> : null}{e.q.pt && !/^Which/.test(e.q.q || "") ? null : kisaSoru(e.q)}</p><p className="gb-r"><span>{t(lang, "cl2.yours")}</span> <b className="en">{verilenMetin(e.q, v)}</b></p></div>; };

/* kanıt cümlesine dokun: metin cümle cümle açılır, iki yanlıştan sonra yeri gösterilir */
function KanitBul({ x, m, go, store, onBitti, etiket }) {
  const lang = useLang(), { e, v } = x, q = e.q, hedef = useMemo(() => new Set(q.k.flatMap(([i, a]) => kanitCumle(m.p[i] || "", a).map((c) => i + "." + c))), [e]), [yan, setYan] = useState([]), [bul, setBul] = useState(null), son = useRef(null); // eslint-disable-line react-hooks/exhaustive-deps
  const bitti = bul || yan.length >= 2, dokun = (k) => { if (bitti || yan.includes(k)) return; if (hedef.has(k)) setBul(k); else setYan([...yan, k]); };
  useEffect(() => { if (bitti && son.current) son.current.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [bitti]);
  const par = [...new Set(q.k.map(([i]) => i))], goster = m.p.length > 4 ? m.p.map((_, i) => i).filter((i) => par.some((y) => Math.abs(y - i) <= 1)) : m.p.map((_, i) => i);      // uzun metinde ilgili bölüm açılır
  return (
    <div className="af-substage"><Bas h={t(lang, "gu.kanitH")} p={t(lang, q.a === "NG" ? "gu.kanitNG" : "gu.kanitP")} /><Soz e={e} v={v} />
      <div className="kb en" lang="en">{goster.map((i) => <p key={i}>{cumleler(m.p[i]).map(([a, b], c) => { const k = i + "." + c, dogru = bitti && hedef.has(k); return <React.Fragment key={k}><span role="button" tabIndex={bitti ? -1 : 0} aria-disabled={!!bitti} className={"kb-c" + (dogru ? " is-ok" : yan.includes(k) ? " is-no" : "")} onClick={() => dokun(k)} onKeyDown={(y) => { if (y.key === "Enter" || y.key === " ") { y.preventDefault(); dokun(k); } }}>{m.p[i].slice(a, b)}</span> </React.Fragment>; })}</p>)}</div>
      {goster.length < m.p.length ? <p className="fine">{t(lang, "gu.kesit")}</p> : null}
      <p className="kb-s" role="status">{bul ? <><Check size={18} /> {t(lang, "gu.kanitOk")}</> : yan.length === 1 ? <><X size={18} /> {t(lang, "gu.kanitNo")}</> : bitti ? <>{t(lang, "gu.kanitGor")}</> : null}</p>
      {bitti ? <div ref={son}><Geri e={e} v={v} ok={false} go={go} store={store} /><button className="af-q-next" onClick={onBitti}>{etiket} <ArrowRight size={17} /></button></div> : <button className="af-ghost" onClick={() => setYan(["-", "--"])}>{t(lang, "gu.goster")}</button>}</div>
  );
}
/* seçtiğin şıkkı hangi gerekçe eliyor: gerekçeler o sorunun şıklarına aittir, şıkkın kendisi yazılmaz */
function NedenSec({ x, go, store, onBitti, etiket }) {
  const lang = useLang(), { e, v } = x, q = e.q, [sec, setSec] = useState(null);
  const l = useMemo(() => { const oteki = Object.keys(q.x).filter((k) => k !== String(v)), t0 = e.k.length + Number(v || 0), iki = [oteki[t0 % oteki.length], oteki[(t0 + 1) % oteki.length]].filter((k, i, a) => a.indexOf(k) === i), y = [...iki]; y.splice(t0 % (iki.length + 1), 0, String(v)); return y; }, [e]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="af-substage"><Bas h={t(lang, "gu.nedenH")} p={t(lang, "gu.nedenP")} /><Soz e={e} v={v} />
      <div className="af-mcq-opts">{l.map((k, i) => <button key={k} className={"af-mcq-opt" + (sec == null ? "" : k === String(v) ? " is-correct" : k === sec ? " is-wrong" : " is-dim")} disabled={sec != null} onClick={() => setSec(k)}><span className="af-mcq-key">{"ABC"[i]}</span><span><Bicim>{sec == null ? maskele(pick(lang, q.x[k][0], q.x[k][1]), q.o[k]) : pick(lang, q.x[k][0], q.x[k][1])}</Bicim></span></button>)}</div>
      {sec != null ? <><Geri e={e} v={v} ok={false} go={go} store={store} /><button className="af-q-next" onClick={onBitti}>{etiket} <ArrowRight size={17} /></button></> : null}</div>
  );
}

/* ders, yazma ve konuşma kendi ekranında yapılır; bitince oturum bunu kayıttan anlar */
function Disarida({ a, store, go, ileri, sonEtiket }) {
  const lang = useLang(), ok = disBitti(store.state, a), tur = anaTur(a), git = disYol(a);
  return <div className="af-substage"><Bas h={tur === "konusma" ? t(lang, "gu.konusma") : pick(lang, a.tr, a.ad)} p={t(lang, "gu.d_" + tur, { n: a.dk })} />
    {ok ? <><p className="kb-s" role="status"><Check size={18} /> {t(lang, "gu.disOk")}</p><button className="af-q-next" onClick={() => ileri()}>{sonEtiket} <ArrowRight size={17} /></button></>
      : <div className="ok-a"><button className="af-q-next" onClick={() => go(git[0], { ...git[1], oturum: 1 })}>{t(lang, "gu.git_" + tur)} <ArrowRight size={17} /></button><button className="af-ghost" onClick={() => ileri("gec")}><SkipForward size={16} /> {t(lang, "gu.atla")}</button></div>}</div>;
}
/* başka ekrandayken üstte ince şerit: oturuma dön */
export function OturumSeridi({ store, go }) {
  const lang = useLang(), acik = kayitOku(store.state).acik, a = acik && acik.adimlar[acik.adim]; if (!a || a.js || a.s !== "ana") return null;
  const ok = disBitti(store.state, a);
  return <button className={"gu-serit" + (ok ? " is-ok" : "")} onClick={() => go("bugun", {})}>{ok ? <Check size={17} /> : null}<span>{t(lang, ok ? "gu.stripOk" : "gu.strip", { a: acik.adim + 1, b: acik.adimlar.length })}</span><b>{t(lang, "gu.stripGo")} <ArrowRight size={16} /></b></button>;
}

/* ---------- sonuç: ne gelişti, nerede yanıldın, yarın ne var ---------- */
const SONRA = { okuma: ["articles", "gu.toText"], dinleme: ["listening", "gu.toPiece"], paket: ["tur", "tu.types"], dosya: ["dosya", "kd.title"] };
function Son({ acik, K, store, go, onBack }) {
  const lang = useLang(), { state } = store, ana = anaAdim(acik), uyg = acik.adimlar.find((x) => x.s === "uyg"), r = adimSonuc(acik, ana), y = uyg ? adimSonuc(acik, uyg) : [], tk = acik.adimlar.find((x) => x.s === "tekrar"), duz = tk && tk.ks ? tk.ks.filter((k) => acik.c[k] && acik.c[k][0]).length : 0;
  const d = r.filter((x) => x.ok).length, yd = y.filter((x) => x.ok).length, yarin = useMemo(() => (K ? oturumPlani(state, K, { now: Date.now() + GUN }) : null), [K, state.oturum]); // eslint-disable-line react-hooks/exhaustive-deps
  const yuk = useLoad(() => (ana.js && ana.n ? loadBirim(ana.r, ana.f, ana.id) : Promise.resolve(null)), []), m = yuk.v, B = K && K.B, yan = r.length - d + (y.length - yd);
  return (
    <div className="af-substage gu-r">
      <div className="af-result"><div className="af-result-cap">{t(lang, acik.gec ? "gu.doneGec" : "gu.done")}</div>{r.length ? <div className="af-result-lv">{d}/{r.length}</div> : null}<p className="af-result-blurb">{r.length ? t(lang, acik.tekrar ? "gu.r_eski" : "gu.r_ana", { n: r.length, d, ad: isBasligi(acik, lang) }) : t(lang, acik.gec ? "gu.r_gec" : "gu.r_dis", { ad: isBasligi(acik, lang) })}</p></div>
      <ul className="gu-l">
        {y.length ? <li><b>{yd}/{y.length}</b><span>{t(lang, !(ana.bec && uyg.bec === ana.bec && B && B.b[ana.bec]) ? "gu.r_uyg" : ana.r === "dinleme" ? "gu.r_uygL" : "gu.r_uygB", { b: becAd(B, ana.r === "dinleme" ? dinBec(ana.bec) : ana.bec, lang) })}</span></li> : null}
        {tk && tk.ks && tk.ks.some((k) => acik.c[k]) ? <li><b>{duz}/{tk.ks.filter((k) => acik.c[k]).length}</b><span>{t(lang, "gu.r_duz")}</span></li> : null}
        {yan ? <li><b>{yan}</b><span>{t(lang, "gu.r_yan")} <button className="lnk" onClick={() => go("defter", {})}><NotebookPen size={14} /> {t(lang, "ok.toBook")}</button></span></li> : null}
      </ul>
      {yarin ? <section className="on"><p className="on-c">{t(lang, "gu.tomorrow")}</p><h2>{isBasligi(yarin, lang)}</h2><p className="on-m">{altSatir(yarin, lang)}</p><p className="on-n"><Target size={16} /> {nedenYaz(yarin, B, lang, state.level)}</p></section> : null}
      {m && m.w && m.w.length ? <Sozlukce w={m.w} p={m.p || m.ses.map((x) => x[1])} lv={m.lv} store={store} kaynak={(ana.r === "okuma" ? "ok:" : ana.r === "dinleme" ? "dl:" : "pk:") + m.id} baslik={t(lang, ana.r === "dinleme" ? "dy.wordsAfter" : "gu.words")} /> : null}
      <KopruSeridi store={store} go={go} />
      <SupportEndCard store={store} />
      <div className="af-result-row is-left"><button className="af-q-next" onClick={onBack}>{t(lang, "common.backCatalog")} <ArrowRight size={16} /></button>{SONRA[ana.r] ? <button className="af-ghost" onClick={() => (ana.r === "paket" ? go("tur", { exam: acik.sinav }) : ana.r === "dosya" ? go("dosya", {}) : go(SONRA[ana.r][0], { id: ana.id, lv: ana.lv }))}>{t(lang, SONRA[ana.r][1])}</button> : null}</div>
    </div>
  );
}
/* "sınavını tanı" sonucu: yalnız çözülen türler; hiçbir puan ya da seviye çıkarılmaz */
function SonTani({ acik, K, store, go, onBack, onSonra }) {
  const lang = useLang(), { state } = store, l = acik.adimlar.map((a) => { const r = adimSonuc(acik, a); return { a, n: r.length, d: r.filter((x) => x.ok).length }; }).filter((x) => x.n), n = l.reduce((x, y) => x + y.n, 0), d = l.reduce((x, y) => x + y.d, 0);
  const bakilan = new Set(acik.adimlar.map((a) => (a.kod === "l" ? "@dinle" : a.kod.slice(2)))), kalan = BICIM[acik.sinav].b.filter((b) => !bakilan.has(b.tur)), sonra = useMemo(() => (K ? oturumPlani(state, K) : null), [K, state.oturum]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="af-substage gu-r">
      <div className="af-result"><div className="af-result-cap">{t(lang, "gu.tn_cap", { e: sinavAdi(acik.sinav, lang) })}</div>{n ? <div className="af-result-lv">{d}/{n}</div> : null}<p className="af-result-blurb">{t(lang, n ? "gu.tn_p" : "gu.tn_bos", { n, d })}</p></div>
      <ul className="gu-l">{l.map((x) => <li key={x.a.kod}><b>{x.d}/{x.n}</b><span className="tn-t">{kodAdi([acik.sinav, x.a.kod], lang)} <button className="lnk" onClick={() => (x.a.kod === "l" ? go("listening", { exam: acik.sinav }) : go("tur", { exam: acik.sinav, f: x.a.f, alan: acik.alan || undefined }))}>{t(lang, "gu.tn_calis")}</button></span></li>)}
        {n - d ? <li><b>{n - d}</b><span>{t(lang, "gu.r_yan")} <button className="lnk" onClick={() => go("defter", {})}><NotebookPen size={14} /> {t(lang, "ok.toBook")}</button></span></li> : null}</ul>
      {kalan.length ? <p className="fine">{t(lang, "gu.tn_kalan", { l: kalan.map((b) => pick(lang, ...b.ad)).join(", ") })}</p> : null}
      {sonra ? <section className="on"><p className="on-c">{t(lang, "gu.nextOne")}</p><h2>{isBasligi(sonra, lang)}</h2><p className="on-m">{altSatir(sonra, lang)}</p><p className="on-n"><Target size={16} /> {nedenYaz(sonra, K && K.B, lang, state.level)}</p><button className="af-ghost" onClick={() => onSonra(sonra)}>{t(lang, "gu.start")}, {t(lang, "gu.min", { n: sonra.dk })} <ArrowRight size={16} /></button></section> : null}
      <div className="af-result-row is-left"><button className="af-q-next" onClick={onBack}>{t(lang, "common.backCatalog")} <ArrowRight size={16} /></button></div>
    </div>
  );
}
