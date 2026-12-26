/* ============================================================
   APEXFLOW — root
   Persistent store + placement gate + catalog routing.
   Session combo/flow lives here; XP/streak/SRS persist via useStore.
============================================================ */
import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { Styles } from "./styles.jsx";
import { useStore, useTheme, loadExternalContent, restoreCards, CONTENT_URL, SUPPORT_URL } from "./lib.js";
import { MODULE_INFO, skillOf } from "./catalog.js";
import { LangContext, t } from "./i18n.js";
import {
  TopHUD, Catalog, VocabReview, WordListRoom, GrammarHub, TopicLibrary,
  ListeningRoom, LexicalArena, ReadingMatrix,
  SyntaxForge, PressureCooker, ArticleRoom, ClozeRoom, DeckRoom, ConnectorRoom, ToeflIntegratedRoom, MockRoom,
  ParaphraseRoom, ErrorHuntRoom, FocusBar, SupportContext, SupportModal, ToastContext,
} from "./modules.jsx";
import { SpeakExamRoom } from "./speaking.jsx";
import { SahneOdasi } from "./sahne.jsx";
import { HomeBody } from "./ev.jsx";
import { LibraryRoom } from "./kitaplik.jsx";
import { DictRoom } from "./sozluk.jsx";
import { SentenceRoom } from "./cumle.jsx";
import { ExamRoom } from "./deneme.jsx";
import { SoundRoom } from "./sesler.jsx";
import { PlanRoom, LinksRoom } from "./program.jsx";
import { DefterOdasi } from "./defter.jsx";
import { DinleOdasi } from "./dinle.jsx";
import { OkumaOdasi } from "./okuma.jsx";
import { DersOdasi } from "./ders.jsx";
import { YazmaOdasi } from "./yazma.jsx";
import { TurOdasi } from "./paket.jsx";
import { DosyaOdasi, KelimeEk } from "./dosya.jsx";
import { BugunKarti, BugunOdasi, OturumSeridi } from "./bugun.jsx";
import { Baslangic, SeviyeEkrani } from "./baslangic.jsx";
import { GelisimOzeti, RaporOdasi } from "./rapor.jsx";
import { acikPencere } from "./kelime.jsx";
import { HataSiniri } from "./hata.jsx";

const DECKS = ["restate", "oddout", "oddxray", "dialogue", "paracomp", "translate"];

// sayfa yenilenince aynı ekranda kal (tarayıcı geçmişi hangi ekranda olduğunu bilir)
function acilis() {
  const s = typeof window !== "undefined" && window.history.state;
  return s && s.view && MODULE_INFO[s.view] ? { view: s.view, ctx: s.ctx || {} } : { view: "catalog", ctx: {} };
}

export default function ApexFlow() {
  const store = useStore();
  const { state } = store;
  // sözlükten eklenmiş kelimeler ilk çizimden önce havuzda olsun
  const hazir = useRef(false);
  if (!hazir.current) { hazir.current = true; restoreCards(state); }
  const lang = (state.settings && state.settings.lang) || "tr";

  // sayfa dili arayüzle aynı olsun: ekran okuyucu doğru okur, büyük harfe çevirmede i→İ olur
  useEffect(() => { document.documentElement.lang = lang === "en" ? "en" : "tr"; }, [lang]);

  const [supportOpen, setSupportOpen] = useState(false);
  const openSupport = SUPPORT_URL ? () => setSupportOpen(true) : null;

  const yer = useRef(null);
  if (!yer.current) yer.current = acilis();
  const [view, setView] = useState(yer.current.view);
  const [seviye, setSeviye] = useState(null);                         // "test" | "sec": seviye ekranı açık
  const [ctx, setCtx] = useState(yer.current.ctx);

  // session-only flow state (resets per module / per session)
  const [combo, setCombo] = useState(0);
  const [lastGain, setLastGain] = useState(0);
  const gainTimer = useRef(null);
  const flow = combo >= 3;
  const theme = useTheme(state.settings);

  // external content (content.json) — load at startup / on URL change / on manual refresh
  const [contentMsg, setContentMsg] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    const url = state.settings.contentUrl || CONTENT_URL;
    if (!url) { setContentMsg(""); return; }
    let alive = true;
    setContentMsg({ k: "app.contentLoading" });
    loadExternalContent(url).then((r) => {
      if (!alive) return;
      if (r.error && r.error !== "no-url") setContentMsg({ k: "app.contentFail", vars: { e: r.error } });
      else setContentMsg(r.total > 0 ? { k: "app.contentLoaded", vars: { n: r.total } } : { k: "app.contentUpToDate" });
    });
    return () => { alive = false; };
  }, [state.settings.contentUrl, reloadKey]);
  const reloadContent = () => setReloadKey((k) => k + 1);

  // focus mode (ephemeral timed session)
  const [focus, setFocus] = useState(null);          // { startedAt, endsAt, durationMin }
  const [distractions, setDistractions] = useState(0);
  const [nowTs, setNowTs] = useState(Date.now());
  useEffect(() => {
    if (!focus) return;
    const iv = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [focus]);
  useEffect(() => {
    if (!focus || typeof document === "undefined") return;
    const onHide = () => { if (document.hidden) setDistractions((d) => d + 1); };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [focus]);
  // ---- browser History API: back button navigates screens instead of leaving the site ----
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    // seed a base entry for the catalog so the back button has somewhere to land
    if (!window.history.state || !window.history.state.view || !MODULE_INFO[window.history.state.view]) {
      window.history.replaceState({ view: "catalog", ctx: {} }, "");
    }
    const onPop = (e) => {
      const st = e.state && e.state.view ? e.state : { view: "catalog", ctx: {} }, c = st.ctx || {};
      if ((st.sheet || 0) > acikPencere()) { window.history.back(); return; }   // kapanmış bir pencerenin kaydı: atla
      if (st.view !== yer.current.view || JSON.stringify(c) !== JSON.stringify(yer.current.ctx)) applyNav(st.view, c);   // yalnız pencere kapandıysa ekran (ve seri) yerinde kalır
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startFocus(min) { setDistractions(0); setNowTs(Date.now()); setFocus({ startedAt: Date.now(), endsAt: Date.now() + min * 60000, durationMin: min }); }
  function endFocus() {
    if (focus) {
      const elapsedMin = Math.floor((Date.now() - focus.startedAt) / 60000);
      const credited = Math.min(focus.durationMin, Math.max(0, elapsedMin));
      if (credited > 0) store.addFocusMinutes(credited);
    }
    setFocus(null); setDistractions(0);
  }
  const remainingMs = focus ? focus.endsAt - nowTs : 0;

  // module-facing award(points, isCorrect): keeps the original 2-arg contract,
  // tracks combo locally, and persists XP/streak through the store.
  // isCorrect null: daha önce doğru bilinmiş soru; çalışma sayılır, XP ve doğruluk oranı değişmez
  function award(points, isCorrect) {
    if (isCorrect === null) { store.bumpDaily("m:" + view); store.addProgress(1); store.touchStreak(); return; }
    if (isCorrect) {
      const gain = points * (combo >= 3 ? 2 : 1);
      const nc = combo + 1;
      setCombo(nc);
      setLastGain(gain);
      store.award(points, true, combo);
      store.touchStreak();
    } else {
      setCombo(0);
      setLastGain(0);
      store.award(points, false, 0);
    }
    store.bumpDaily("m:" + view);   // program hangi modülün çalışıldığını buradan bilir
    store.addProgress(1);   // every attempt counts toward the daily goal + weekly log
    if (gainTimer.current) clearTimeout(gainTimer.current);
    gainTimer.current = setTimeout(() => setLastGain(0), 900);
  }

  // gentle, auto-dismissing celebration toasts (achievements, goal, freeze)
  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);
  function pushToast(text) {
    const id = ++toastId.current;
    setToasts((ts) => [...ts, { id, text }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 4200);
  }
  function dismissToast(id) { setToasts((ts) => ts.filter((x) => x.id !== id)); }

  // shared screen switch — keeps the original session resets in one place so
  // go(), home() and popstate (browser back) all behave identically.
  function applyNav(key, c) {
    yer.current = { view: key, ctx: c || {} };
    setCtx(c || {});
    setView(key);
    setCombo(0); setLastGain(0);
  }
  // modüle girince en üstten başla; ana ekrana dönünce kaldığın karoya in
  const homeY = useRef(0);
  useLayoutEffect(() => { window.scrollTo(0, view === "catalog" ? homeY.current : 0); }, [view]);
  function go(key, c = {}) {
    if (view === "catalog") homeY.current = window.scrollY;
    applyNav(key, c);
    if (typeof window !== "undefined") window.history.pushState({ view: key, ctx: c }, "");
  }
  function home() {
    if (view === "catalog") { applyNav("catalog", {}); return; }
    // a module screen was reached via go() => one history entry to pop;
    // popstate restores the previous (catalog) screen without exiting the site.
    if (typeof window !== "undefined" && window.history.state && window.history.state.view && window.history.state.view !== "catalog") {
      window.history.back();
    } else {
      applyNav("catalog", {});
      if (typeof window !== "undefined") window.history.pushState({ view: "catalog", ctx: {} }, "");
    }
  }

  // ---- ilk açılış akışı ya da sonradan açılan seviye ekranı ----
  if (!state.basla || seviye) {
    return (
      <LangContext.Provider value={lang}>
        <div className={"af-root is-" + theme}>
          <Styles />
          {!state.basla ? <Baslangic store={store} onBitti={() => { setView("catalog"); window.scrollTo(0, 0); }} />
            : <SeviyeEkrani store={store} sec={seviye === "sec"} onKapat={() => { setSeviye(null); window.scrollTo(0, 0); }} />}
          <footer className="af-foot">{t(lang, "app.footPlace")}</footer>
        </div>
      </LangContext.Provider>
    );
  }

  const level = ctx.level || state.level || "B1";                      // seviyesini belirlemeden gezen kullanıcıda listeler ortadan açılır
  const isMock = view === "mock" || (view === "deneme" && ctx.id);

  return (
    <LangContext.Provider value={lang}>
    <ToastContext.Provider value={pushToast}>
    <SupportContext.Provider value={openSupport}>
    <div className={"af-root is-" + theme}>
      <Styles />

      {toasts.length ? (
        <div className="af-toasts">
          {toasts.map((tt) => (
            <button key={tt.id} className="af-toast" onClick={() => dismissToast(tt.id)}>{tt.text}</button>
          ))}
        </div>
      ) : null}

      {!isMock ? <TopHUD store={store} home={view === "catalog"} combo={combo} flow={flow} lastGain={lastGain} onHome={() => (view === "catalog" ? window.scrollTo(0, 0) : home())} /> : null}
      {!isMock && focus ? <FocusBar remainingMs={remainingMs} distractions={distractions} durationMin={focus.durationMin} onEnd={endFocus} /> : null}

      <HataSiniri yer={view + JSON.stringify(ctx)} lang={lang} onHome={view === "catalog" ? null : home}>
      {view === "catalog" && <Catalog store={store} go={go} content={{ msg: contentMsg, reload: reloadContent }} onFocus={startFocus} onSeviye={setSeviye} bugun={<BugunKarti store={store} go={go} onSeviye={setSeviye} />} home={<HomeBody store={store} go={go} />} rapor={<GelisimOzeti store={store} go={go} />} />}
      {view !== "catalog" ? <main className={"af-stage p-" + skillOf(view)}>
        {ctx.oturum ? <OturumSeridi store={store} go={go} /> : null}
        {view === "rapor" && <RaporOdasi store={store} go={go} onBack={home} />}
        {view === "bugun" && <BugunOdasi store={store} go={go} award={award} onBack={home} />}
        {view === "kitaplik" && <div><LibraryRoom store={store} ctx={ctx} go={go} award={award} onBack={home} /></div>}
        {view === "deneme" && <div className={ctx.id ? "" : "dar"}><ExamRoom store={store} ctx={ctx} go={go} award={award} onBack={home} /></div>}
        {["sozluk", "cumle", "sesler", "defter", "program", "linkler"].includes(view) ? <div className="dar">
          {view === "sozluk" && <DictRoom store={store} ctx={ctx} go={go} onBack={home} />}
          {view === "cumle" && <SentenceRoom store={store} ctx={ctx} go={go} award={award} onBack={home} />}
          {view === "sesler" && <SoundRoom key={(ctx.ses || "") + (ctx.mod || "")} store={store} ctx={ctx} go={go} award={award} onBack={home} />}
          {view === "defter" && <DefterOdasi store={store} go={go} award={award} onBack={home} />}
          {view === "program" && <PlanRoom store={store} go={go} onBack={home} />}
          {view === "linkler" && <LinksRoom onBack={home} />}
        </div> : null}
        {view === "dosya" && <DosyaOdasi key={(ctx.f || "") + (ctx.id || "") + (ctx.kopru || "")} store={store} ctx={ctx} go={go} award={award} onBack={home} />}
        {view === "vocab" && <VocabReview store={store} onBack={home} ek={(k) => <KelimeEk key={k.id} kart={k} store={store} award={award} go={go} />} />}
        {view === "wordlist" && <WordListRoom store={store} onBack={home} />}
        {view === "grammar" && <DersOdasi key={ctx.id || "liste"} level={level} store={store} ctx={ctx} go={go} award={award} onBack={home} yedek={<GrammarHub level={level} store={store} award={award} onBack={home} />} />}
        {view === "tur" && <TurOdasi key={(ctx.f || "liste") + (ctx.exam || "")} store={store} ctx={ctx} go={go} award={award} onBack={home} />}
        {view === "topics" && <TopicLibrary store={store} award={award} onBack={home} initialTopic={ctx.topicId} />}
        {view === "listening" && <DinleOdasi key={ctx.id || "raf"} level={level} store={store} ctx={ctx} go={go} award={award} onBack={home} yedek={<ListeningRoom level={level} store={store} award={award} onBack={home} />} />}
        {view === "articles" && <OkumaOdasi key={ctx.id || "raf"} level={level} store={store} ctx={ctx} go={go} award={award} onBack={home} yedek={<ArticleRoom level={level} store={store} award={award} onBack={home} exam={ctx.exam} field={ctx.field} />} />}
        {(view === "cloze" || view === "acloze") && <ClozeRoom key={view} kind={view} level={level} store={store} award={award} onBack={home} exam={ctx.exam} field={ctx.field} />}
        {DECKS.includes(view) && <DeckRoom key={view} kind={view} level={level} store={store} award={award} onBack={home} exam={ctx.exam} field={ctx.field} />}
        {view === "connector" && <ConnectorRoom level={level} store={store} award={award} onBack={home} />}
        {view === "sahne" && <SahneOdasi store={store} ctx={ctx} go={go} onBack={home} />}
        {view === "speakexam" && <SpeakExamRoom store={store} award={award} go={go} onBack={home} exam={ctx.exam} />}
        {view === "toeflint" && <ToeflIntegratedRoom level={level} store={store} award={award} onBack={home} />}
        {view === "paraphrase" && <ParaphraseRoom level={level} store={store} award={award} onBack={home} />}
        {view === "errorhunt" && <ErrorHuntRoom level={level} store={store} award={award} onBack={home} />}
        {view === "writing" && <YazmaOdasi key={ctx.id || "raf"} level={level} store={store} ctx={ctx} go={go} award={award} onBack={home} />}
        {view === "reading" && <ReadingMatrix onBack={home} award={award} />}
        {view === "lexical" && <LexicalArena onBack={home} award={award} />}
        {view === "syntax" && <SyntaxForge onBack={home} award={award} />}
        {view === "speaking" && <PressureCooker onBack={home} award={award} />}
        {view === "mock" && <MockRoom level={level} store={store} onBack={home} />}
      </main> : null}
      </HataSiniri>

      {view === "catalog" ? (
        <footer className="af-foot">{t(lang, "app.foot", { lv: state.level })}</footer>
      ) : null}

      {supportOpen ? <SupportModal onClose={() => setSupportOpen(false)} /> : null}
    </div>
    </SupportContext.Provider>
    </ToastContext.Provider>
    </LangContext.Provider>
  );
}
