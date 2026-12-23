/* ============================================================
   APEXFLOW — root
   Persistent store + placement gate + catalog routing.
   Session combo/flow lives here; XP/streak/SRS persist via useStore.
============================================================ */
import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { Styles } from "./styles.jsx";
import { useStore, useTheme, loadExternalContent, CONTENT_URL, SUPPORT_URL } from "./lib.js";
import { skillOf } from "./catalog.js";
import { LangContext, t } from "./i18n.js";
import {
  TopHUD, Catalog, Placement, VocabReview, WordListRoom, GrammarHub, TopicLibrary,
  ListeningRoom, WritingStudio, LexicalArena, ReadingMatrix,
  SyntaxForge, PressureCooker, ArticleRoom, ClozeRoom, DeckRoom, ConnectorRoom, ToeflIntegratedRoom, MockRoom,
  ParaphraseRoom, ErrorHuntRoom, FocusBar, SupportContext, SupportModal, ToastContext,
} from "./modules.jsx";
import { SpeakExamRoom } from "./speaking.jsx";

const DECKS = ["restate", "oddout", "oddxray", "dialogue", "paracomp", "translate"];

export default function ApexFlow() {
  const store = useStore();
  const { state } = store;
  const lang = (state.settings && state.settings.lang) || "tr";

  // sayfa dili arayüzle aynı olsun: ekran okuyucu doğru okur, büyük harfe çevirmede i→İ olur
  useEffect(() => { document.documentElement.lang = lang === "en" ? "en" : "tr"; }, [lang]);

  const [supportOpen, setSupportOpen] = useState(false);
  const openSupport = SUPPORT_URL ? () => setSupportOpen(true) : null;

  const [view, setView] = useState("catalog");
  const [ctx, setCtx] = useState({});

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
    if (!window.history.state || !window.history.state.view) {
      window.history.replaceState({ view: "catalog", ctx: {} }, "");
    }
    const onPop = (e) => {
      const st = e.state && e.state.view ? e.state : { view: "catalog", ctx: {} };
      applyNav(st.view, st.ctx || {});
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
  function award(points, isCorrect) {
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

  // ---- placement gate: no level yet => take the test first ----
  if (state.level === null) {
    return (
      <LangContext.Provider value={lang}>
        <div className={"af-root is-" + theme}>
          <Styles />
          <Placement onDone={(lv) => { store.setLevel(lv); store.touchStreak(); setView("catalog"); window.scrollTo(0, 0); }}
            onLang={(l) => store.setSetting("lang", l)} />
          <footer className="af-foot">{t(lang, "app.footPlace")}</footer>
        </div>
      </LangContext.Provider>
    );
  }

  const level = ctx.level || state.level;
  const isMock = view === "mock";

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

      {view === "catalog" && <Catalog store={store} go={go} content={{ msg: contentMsg, reload: reloadContent }} onFocus={startFocus} />}
      {view !== "catalog" ? <main className={"af-stage p-" + skillOf(view)}>
        {view === "vocab" && <VocabReview store={store} onBack={home} />}
        {view === "wordlist" && <WordListRoom store={store} onBack={home} />}
        {view === "grammar" && <GrammarHub level={level} store={store} award={award} onBack={home} />}
        {view === "topics" && <TopicLibrary store={store} award={award} onBack={home} initialTopic={ctx.topicId} />}
        {view === "listening" && <ListeningRoom level={level} store={store} award={award} onBack={home} />}
        {view === "articles" && <ArticleRoom level={level} store={store} award={award} onBack={home} exam={ctx.exam} field={ctx.field} />}
        {(view === "cloze" || view === "acloze") && <ClozeRoom key={view} kind={view} level={level} store={store} award={award} onBack={home} exam={ctx.exam} field={ctx.field} />}
        {DECKS.includes(view) && <DeckRoom key={view} kind={view} level={level} store={store} award={award} onBack={home} exam={ctx.exam} field={ctx.field} />}
        {view === "connector" && <ConnectorRoom level={level} store={store} award={award} onBack={home} />}
        {view === "speakexam" && <SpeakExamRoom store={store} award={award} onBack={home} exam={ctx.exam} />}
        {view === "toeflint" && <ToeflIntegratedRoom level={level} store={store} award={award} onBack={home} />}
        {view === "paraphrase" && <ParaphraseRoom level={level} store={store} award={award} onBack={home} />}
        {view === "errorhunt" && <ErrorHuntRoom level={level} store={store} award={award} onBack={home} />}
        {view === "writing" && <WritingStudio level={level} store={store} award={award} onBack={home} />}
        {view === "reading" && <ReadingMatrix onBack={home} award={award} />}
        {view === "lexical" && <LexicalArena onBack={home} award={award} />}
        {view === "syntax" && <SyntaxForge onBack={home} award={award} />}
        {view === "speaking" && <PressureCooker onBack={home} award={award} />}
        {view === "mock" && <MockRoom level={level} store={store} onBack={home} />}
      </main> : null}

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
