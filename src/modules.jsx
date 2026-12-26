import React, { useState, useEffect, useMemo, useRef, createContext, useContext } from "react";
import {
  Zap, Flame, Brain, BookOpen, Hammer, Mic, Timer, Target, Eye, EyeOff, Check, X, RotateCcw, Award,
  Layers, ArrowRight, Play, AlertTriangle, Scan, Gauge, TrendingUp, Lightbulb, ChevronLeft,
  Crosshair, Sparkles, Volume2, RefreshCw, GraduationCap, PenLine, ListChecks, BookMarked,
  Headphones, Repeat, Star, Lock, ChevronRight, RotateCw, Trophy, Pause, Sun, Moon, FileText,
  Replace, Filter, MessageSquare, AlignLeft, Languages as LanguagesIcon, ClipboardList, Heart,
  AudioLines, Puzzle, Swords, ScanSearch, Snowflake, Library, BookA, TextCursorInput, NotebookPen, CalendarCheck, Compass, Search, Ear,
} from "lucide-react";
import { Mark, Balls, WeekWave, Dots } from "./cini.jsx";
import { tierFor, speak, stopSpeak, speechSupported, buildVocabSession, pickSession, cardOf, analyzeWriting, scoreWithAI, themeOf, dayKey, liveStreak, SUPPORT_URL } from "./lib.js";
import { loadLibrary } from "./kaynak.js";
import { KarneDugmesi } from "./karne.jsx";
import { useLang, t, pick, exTr, tagLabel, qtypeLabel, badgeCatLabel, fieldLabel, rankFor } from "./i18n.js";
import { shuffle } from "./soru.js";
export { shuffle };
import {
  LEXICAL, PASSAGES, SYNTAX, SPEAKING,
  LEVELS, LV_ORDER, lvIndex, levelMeta,
  PLACEMENT, placementLevel, VOCAB, GRAMMAR, LISTENING, WRITING, ARTICLES, CLOZE, RESTATE, ODDOUT,
  DIALOGUE, PARACOMP, TRANSLATE, TOEFL_INTEGRATED, PARAPHRASE, ERRORHUNT, ACLOZE, ODDXRAY, CONNECTOR,
  EXAMS, MODULE_INFO, SKILLS, skillOf,
} from "./catalog.js";

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function Highlight({ text, phrases, cls }) {
  if (!phrases || !phrases.length) return <>{text}</>;
  const sorted = [...phrases].sort((a, b) => b.length - a.length);
  const set = new Set(sorted.map((s) => s.toLowerCase()));
  const re = new RegExp("(" + sorted.map(escapeRe).join("|") + ")", "gi");
  const parts = text.split(re);
  return (
    <>
      {parts.map((p, i) =>
        set.has(p.toLowerCase())
          ? <mark key={i} className={cls}>{p}</mark>
          : <span key={i}>{p}</span>
      )}
    </>
  );
}
// YÖKDİL field filter: only active when entered via YOKDIL with a chosen field.
// Items without a field default to "genel". Falls back to the full list if empty.
function byField(arr, exam, field) {
  if (exam !== "YOKDIL" || !field) return arr;
  const f = arr.filter((x) => (x.field || "genel") === field);
  return f.length ? f : arr;
}

/* ============================================================
   ÜST ŞERİT — her sayfada aynı kobalt bant. Alt kenarındaki yaldız
   çizgi sıradaki unvana kalan yolu gösterir (XP emektir, sınav puanı değil).
============================================================ */
export function TopHUD({ store, home, combo, flow, lastGain, onHome }) {
  const lang = useLang();
  const openSupport = useSupport();
  const { state, setSetting } = store;
  const { next, pct } = tierFor(state.xp);
  const light = themeOf(state.settings) === "light";
  const frozen = (state.streakFreeze && state.streakFreeze.available) || 0;
  return (
    <header className="hud">
      <div className="hud-row">
        <button className="hud-brand" onClick={onHome}><Mark /> ApexFlow</button>
        {home ? (
          <>
            <span className="hud-stat is-gold" title={t(lang, "cat.days", { n: liveStreak(state) })}><Flame size={18} /> {liveStreak(state)}<span className="sr"> {t(lang, "hud.streak")}</span></span>
            {frozen ? <span className="hud-stat" title={t(lang, "freeze.have", { n: frozen })}><Snowflake size={16} /> {frozen}<span className="sr"> {t(lang, "freeze.have", { n: frozen })}</span></span> : null}
            <button className="hud-ic" aria-label={t(lang, "cat.themeTitle")} title={t(lang, "cat.themeTitle")} onClick={() => setSetting("theme", light ? "dark" : "light")}>{light ? <Moon size={18} /> : <Sun size={18} />}</button>
            {SUPPORT_URL && openSupport ? <button className="hud-ic" aria-label={t(lang, "sup.heartTitle")} title={t(lang, "sup.heartTitle")} onClick={openSupport}><Heart size={18} /></button> : null}
          </>
        ) : (
          <>
            <span className={"hud-combo" + (flow ? " is-flow" : combo ? "" : " is-idle")} title={t(lang, "hud.bestCombo", { n: state.bestCombo || 0 })}>
              {flow ? <Flame size={16} /> : <Zap size={16} />} {combo}{flow ? <em>XP ×2</em> : null}<span className="sr"> {t(lang, "hud.combo")}</span>
            </span>
            <span className="hud-stat">{state.xp.toLocaleString(lang === "en" ? "en-GB" : "tr-TR")} XP{lastGain ? <b className="hud-gain">+{lastGain}</b> : null}</span>
          </>
        )}
      </div>
      <div className="hud-xp" title={next ? t(lang, "rep.toNext", { n: next - state.xp, b: rankFor(next, lang) }) : ""}><i style={{ width: pct + "%" }} /></div>
    </header>
  );
}

/* ============================================================
   sub-header (back bar) used by every module
============================================================ */
export function ModuleBar({ title, sub, onBack, right }) {
  const lang = useLang();
  // listeden bir derse girince ekran en üstten başlasın
  useEffect(() => { window.scrollTo(0, 0); }, [title]);
  return (
    <div className="af-modbar">
      <button className="af-back" onClick={onBack} aria-label={t(lang, "common.back")} title={t(lang, "common.back")}><ChevronLeft size={22} /></button>
      <div className="af-modbar-title">
        <h1 className="af-modbar-name">{title}</h1>
        {sub ? <span className="af-modbar-sub">{sub}</span> : null}
      </div>
      <div className="af-modbar-right">{right}</div>
    </div>
  );
}

/* seçim listesi satırı: gramer dersleri, parçalar, görevler… hepsi aynı kalıp */
export const lvCls = (lv) => "cv" + (lvIndex(lv) + 1);
export function RowList({ children }) { return <div className="rows">{children}</div>; }
export function Row({ lv, name, sub, done, pct, onClick, en }) {
  const lang = useLang();
  return (
    <button className={"row" + (done ? " is-done" : "")} onClick={onClick}>
      <span className={"lvdot " + lvCls(lv)}>{lv}</span>
      <span className="row-t"><b className={en ? "en" : ""}>{name}</b>{sub ? <small>{sub}</small> : null}
        {pct != null ? <span className="bar"><i style={{ width: pct + "%" }} /></span> : null}</span>
      {done ? <span className="row-ok" title={t(lang, "common.done")}><Check size={15} /></span> : <ChevronRight size={18} className="row-go" />}
    </button>
  );
}

/* ============================================================
   SUPPORT LAYER  (Lemon Squeezy — link-only, no payment state)
   Context lets header / settings / end-card open one shared modal.
============================================================ */
export const SupportContext = createContext(null);
export const useSupport = () => useContext(SupportContext);

// celebration toasts (gentle, auto-dismissing) — provided by the root
export const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

function openCheckout() {
  if (!SUPPORT_URL) return;
  if (typeof window !== "undefined") window.open(SUPPORT_URL, "_blank", "noopener,noreferrer");
}

export function SupportModal({ onClose }) {
  const lang = useLang();
  if (!SUPPORT_URL) return null;
  return (
    <div className="af-modal-overlay" onClick={onClose}>
      <div className="af-modal af-support-modal" onClick={(e) => e.stopPropagation()}>
        <button className="af-modal-x" onClick={onClose} aria-label="close"><X size={18} /></button>
        <div className="af-support-head"><Heart size={22} /></div>
        <h2 className="af-support-title">{t(lang, "sup.title")}</h2>
        <p className="af-support-body">{t(lang, "sup.body")}</p>
        <a className="af-support-cta" href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" onClick={onClose}>
          {t(lang, "sup.cta")}
        </a>
        <p className="af-support-note">{t(lang, "sup.note")}</p>
        <button className="af-support-later" onClick={onClose}>{t(lang, "sup.notNow")}</button>
      </div>
    </div>
  );
}

// gentle end-of-module card: every 5th completion, ≥1 day apart, until dismissed
export function SupportEndCard({ store }) {
  const lang = useLang();
  const openSupport = useSupport();
  const eligibleAtMount = () => {
    if (!SUPPORT_URL) return false;
    const sp = (store.state && store.state.supportPrompt) || { lastShown: 0, dismissed: false };
    if (sp.dismissed) return false;
    const doneCount = Object.keys(store.state.done || {}).length;
    if (doneCount === 0 || doneCount % 5 !== 0) return false;
    return Date.now() - (sp.lastShown || 0) >= 86400000;
  };
  const [show, setShow] = useState(eligibleAtMount);
  useEffect(() => { if (show) store.noteSupportShown(); /* stamp once */ }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!show) return null;
  return (
    <div className="af-support-card">
      <button className="af-support-card-x" onClick={() => setShow(false)} aria-label="close"><X size={14} /></button>
      <span className="af-support-card-ic"><Heart size={16} /></span>
      <span className="af-support-card-text">{t(lang, "sup.cardText")}</span>
      <div className="af-support-card-actions">
        <button className="af-support-card-cta" onClick={() => { setShow(false); openSupport && openSupport(); }}>{t(lang, "sup.cta")}</button>
        <button className="af-support-card-dismiss" onClick={() => { store.dismissSupport(); setShow(false); }}>{t(lang, "sup.dontShow")}</button>
      </div>
    </div>
  );
}

/* ============================================================
   MODULE A :: LEXICAL ARENA
============================================================ */
export function LexicalArena({ onBack, award }) {
  const lang = useLang();
  const deck = useMemo(() => shuffle(LEXICAL), []);
  const [i, setI] = useState(0);
  const item = deck[i % deck.length];
  const options = useMemo(() => shuffle([item.a, ...item.d]), [i]);
  const [picked, setPicked] = useState(null);
  const [tl, setTl] = useState(12);
  const [bonus, setBonus] = useState(0);

  useEffect(() => {
    if (picked) return;
    if (tl <= 0) { setPicked("__timeout__"); award(0, false); return; }
    const id = setTimeout(() => setTl((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [tl, picked]);

  function choose(opt) {
    if (picked) return;
    setPicked(opt);
    if (opt === item.a) {
      const b = tl >= 9 ? 5 : tl >= 5 ? 3 : 1;
      setBonus(b);
      award(10 + b, true);
    } else {
      setBonus(0);
      award(0, false);
    }
  }
  function next() {
    setPicked(null); setBonus(0); setTl(12); setI((x) => x + 1);
  }

  const answered = !!picked;
  const right = picked === item.a;
  return (
    <div className="af-mod">
      <ModuleBar title="Lexical Arena" sub={t(lang, "lex.sub")} onBack={onBack}
        right={
          <div className={"af-clock " + (tl <= 4 && !answered ? "af-clock-warn" : "")}>
            <Timer size={14} /> {answered ? "—" : tl + "s"}
          </div>
        } />

      <div className="af-arena">
        <div className="af-arena-q">
          <div className="af-arena-prompt">{t(lang, "lex.prompt")}</div>
          <div className="af-arena-word">{item.w}</div>
        </div>

        <div className="af-arena-opts">
          {options.map((o) => {
            const isAns = o === item.a;
            const isPicked = o === picked;
            let cls = "af-opt";
            if (answered) {
              if (isAns) cls += " af-opt-correct";
              else if (isPicked) cls += " af-opt-wrong";
              else cls += " af-opt-dim";
            }
            return (
              <button key={o} className={cls} onClick={() => choose(o)} disabled={answered}>
                <span>{o}</span>
                {answered && isAns ? <Check size={16} /> : null}
                {answered && isPicked && !isAns ? <X size={16} /> : null}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className={"af-verdict " + (right ? "af-v-ok" : "af-v-no")}>
            <div className="af-verdict-head">
              {right ? <><Check size={15} /> {t(lang, "lex.correct")} {bonus ? t(lang, "lex.speedBonus", { n: bonus }) : ""}</>
                     : <><X size={15} /> {picked === "__timeout__" ? t(lang, "lex.timeout") : t(lang, "lex.wrong")} {t(lang, "lex.comboReset")}</>}
            </div>
            <div className="af-verdict-body">{item.tr}</div>
            <button className="af-next" onClick={next}>{t(lang, "common.NEXT")} <ArrowRight size={15} /></button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   MODULE B :: DEDUCTIVE READING MATRIX
============================================================ */
export function ReadingMatrix({ onBack, award }) {
  const lang = useLang();
  const [pIdx, setPIdx] = useState(0);
  const [xray, setXray] = useState(false);
  const P = PASSAGES[pIdx];

  // answers keyed per passage
  const [tfng, setTfng] = useState({});         // {`${pIdx}-${qi}`: choice}
  const [heads, setHeads] = useState({});       // {`${pIdx}-${para}`: key}
  const [ins, setIns] = useState({});           // {`${pIdx}`: slotIdx}

  const passagePhrases = xray ? P.xrayPassage : [];

  function answerTF(qi, choice) {
    const key = `${pIdx}-${qi}`;
    if (tfng[key]) return;
    const correct = choice === P.tfng[qi].ans;
    setTfng((s) => ({ ...s, [key]: choice }));
    award(correct ? 20 : 0, correct);
  }
  function answerHead(para, val) {
    const key = `${pIdx}-${para}`;
    if (heads[key] && heads[key].locked) return;
    const item = P.headingItems.find((h) => h.para === para);
    const correct = val === item.ans;
    setHeads((s) => ({ ...s, [key]: { val, correct, locked: correct } }));
    if (correct) award(18, true); else award(0, false);
  }
  function answerIns(slot) {
    const key = `${pIdx}`;
    if (ins[key] !== undefined) return;
    const correct = slot === P.insertion.ans;
    setIns((s) => ({ ...s, [key]: slot }));
    award(correct ? 22 : 0, correct);
  }

  return (
    <div className="af-mod">
      <ModuleBar title="Deductive Reading Matrix" sub={P.title} onBack={onBack}
        right={
          <button className={"af-xray " + (xray ? "af-xray-on" : "")} onClick={() => setXray((x) => !x)}>
            {xray ? <Eye size={14} /> : <EyeOff size={14} />} X-Ray
          </button>
        } />

      <div className="af-passwitch">
        {PASSAGES.map((p, idx) => (
          <button key={p.id} className={"af-pswbtn " + (idx === pIdx ? "af-pswbtn-on" : "")}
            onClick={() => setPIdx(idx)}>Passage {idx + 1}</button>
        ))}
        {xray && (
          <div className="af-xray-legend">
            <span className="af-leg em">{t(lang, "rm.legendKey")}</span>
            <span className="af-leg sky">{t(lang, "rm.legendPara")}</span>
          </div>
        )}
      </div>

      <div className="af-read-grid">
        {/* PASSAGE */}
        <div className="af-passage">
          <div className="af-passage-title">{P.title}</div>
          {P.paras.map((par) => (
            <p key={par.id} className="af-para">
              <span className="af-para-tag">{par.id}</span>
              <Highlight text={par.text} phrases={passagePhrases} cls="af-mk-em" />
            </p>
          ))}
        </div>

        {/* QUESTIONS */}
        <div className="af-questions">
          {/* T / F / NG */}
          <div className="af-qblock">
            <div className="af-qhead"><Target size={14} /> True / False / Not Given</div>
            {P.tfng.map((q, qi) => {
              const key = `${pIdx}-${qi}`;
              const chosen = tfng[key];
              const done = !!chosen;
              const right = chosen === q.ans;
              return (
                <div key={qi} className="af-tf">
                  <div className="af-tf-stmt">
                    <span className="af-tf-n">{qi + 1}</span>
                    <span><Highlight text={q.stmt} phrases={xray ? q.xray : []} cls="af-mk-sky" /></span>
                  </div>
                  <div className="af-tf-opts">
                    {["TRUE", "FALSE", "NOT GIVEN"].map((opt) => {
                      let cls = "af-tfbtn";
                      if (done) {
                        if (opt === q.ans) cls += " af-tfbtn-correct";
                        else if (opt === chosen) cls += " af-tfbtn-wrong";
                        else cls += " af-tfbtn-dim";
                      }
                      return (
                        <button key={opt} className={cls} disabled={done}
                          onClick={() => answerTF(qi, opt)}>{opt[0] + opt.slice(1).toLowerCase()}</button>
                      );
                    })}
                  </div>
                  {done && (
                    <div className={"af-mini " + (right ? "af-mini-ok" : "af-mini-no")}>
                      {right ? <Check size={13} /> : <X size={13} />} {q.tr}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* HEADINGS */}
          <div className="af-qblock">
            <div className="af-qhead"><Layers size={14} /> Heading Matching</div>
            <div className="af-headlist">
              {P.headingOptions.map((h) => (
                <span key={h.k} className="af-headopt"><b>{h.k}</b> {h.t}</span>
              ))}
            </div>
            {P.headingItems.map((it) => {
              const key = `${pIdx}-${it.para}`;
              const st = heads[key];
              return (
                <div key={it.para} className="af-headrow">
                  <span className="af-headpara">{t(lang, "rm.paragraph", { p: it.para })}</span>
                  <select className={"af-select " + (st ? (st.correct ? "af-select-ok" : "af-select-no") : "")}
                    value={st ? st.val : ""} disabled={st && st.locked}
                    onChange={(e) => answerHead(it.para, e.target.value)}>
                    <option value="" disabled>{t(lang, "rm.pickHeading")}</option>
                    {P.headingOptions.map((h) => (
                      <option key={h.k} value={h.k}>{h.k} — {h.t}</option>
                    ))}
                  </select>
                  {st && (
                    <div className={"af-mini " + (st.correct ? "af-mini-ok" : "af-mini-no")}>
                      {st.correct ? <Check size={13} /> : <X size={13} />}{" "}
                      {st.correct ? it.tr : t(lang, "rm.tryAgain")}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* SENTENCE INSERTION */}
          <div className="af-qblock">
            <div className="af-qhead"><ArrowRight size={14} /> Sentence Insertion · {t(lang, "rm.paragraph", { p: P.insertion.anchorPara })}</div>
            <div className="af-insert-sent">“{P.insertion.sentence}”</div>
            <div className="af-insert-slots">
              {P.insertion.slots.map((s, idx) => {
                const chosen = ins[`${pIdx}`];
                const done = chosen !== undefined;
                let cls = "af-slot";
                if (done) {
                  if (idx === P.insertion.ans) cls += " af-slot-ok";
                  else if (idx === chosen) cls += " af-slot-no";
                  else cls += " af-slot-dim";
                }
                return (
                  <button key={idx} className={cls} disabled={done} onClick={() => answerIns(idx)}>
                    <span className="af-slot-n">{idx + 1}</span> {s}
                  </button>
                );
              })}
            </div>
            {ins[`${pIdx}`] !== undefined && (
              <div className={"af-mini " + (ins[`${pIdx}`] === P.insertion.ans ? "af-mini-ok" : "af-mini-no")}>
                {ins[`${pIdx}`] === P.insertion.ans ? <Check size={13} /> : <X size={13} />} {P.insertion.tr}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MODULE C :: SYNTAX FORGE
============================================================ */
export function SyntaxForge({ onBack, award }) {
  const [idx, setIdx] = useState(0);
  const item = SYNTAX[idx % SYNTAX.length];
  return <ForgeItem key={item.id} item={item} award={award} onBack={onBack}
    onNext={() => setIdx((x) => x + 1)} index={idx} total={SYNTAX.length} />;
}
function ForgeItem({ item, award, onBack, onNext, index, total }) {
  const lang = useLang();
  const order = useMemo(() => {
    // shuffle indices, ensure not already sorted
    let s = shuffle(item.frags.map((_, i) => i));
    if (s.every((v, i) => v === i)) s = s.reverse();
    return s;
  }, [item.id]);

  const [pool, setPool] = useState(order);           // original indices remaining
  const [placed, setPlaced] = useState([]);          // original indices in chosen order
  const [solved, setSolved] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const n = item.frags.length;
  const full = placed.length === n;
  const allCorrect = full && placed.every((v, i) => v === i);

  useEffect(() => {
    if (full && allCorrect && !solved && !revealed) {
      setSolved(true);
      award(25, true);
    } else if (full && !allCorrect && !solved) {
      award(0, false);
    }
  }, [full, allCorrect]);

  function place(orig) {
    if (solved || revealed) return;
    setPool((p) => p.filter((x) => x !== orig));
    setPlaced((p) => [...p, orig]);
  }
  function remove(orig) {
    if (solved || revealed) return;
    setPlaced((p) => p.filter((x) => x !== orig));
    setPool((p) => [...p, orig].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
  }
  function reset() {
    setPool(order); setPlaced([]); setSolved(false); setRevealed(false);
  }
  function reveal() {
    setPlaced(item.frags.map((_, i) => i)); setPool([]); setRevealed(true);
  }

  return (
    <div className="af-mod">
      <ModuleBar title="Syntax Forge" sub={`Band ${item.band} · ${item.label}`} onBack={onBack}
        right={<span className="af-forge-count">{index % total + 1}/{total}</span>} />

      <div className="af-forge">
        <div className="af-forge-instr">{t(lang, "sf.instr", { band: item.band })}</div>

        {/* build line */}
        <div className={"af-build " + (solved ? "af-build-solved" : "")}>
          {placed.length === 0 && <span className="af-build-empty">{t(lang, "sf.buildHere")}</span>}
          {placed.map((orig, i) => {
            let cls = "af-chip af-chip-placed";
            if (solved || revealed) cls += " af-chip-ok";
            else if (full) cls += (orig === i ? " af-chip-ok" : " af-chip-no");
            return (
              <button key={orig} className={cls} onClick={() => remove(orig)} disabled={solved || revealed}>
                {item.frags[orig]}
              </button>
            );
          })}
        </div>

        {/* pool */}
        <div className="af-pool">
          {pool.length === 0 && !full && <span className="af-build-empty">—</span>}
          {pool.map((orig) => (
            <button key={orig} className="af-chip af-chip-pool" onClick={() => place(orig)}>
              {item.frags[orig]}
            </button>
          ))}
        </div>

        {/* feedback */}
        {(solved || revealed) ? (
          <div className="af-verdict af-v-ok">
            <div className="af-verdict-head">
              {revealed ? <><Lightbulb size={15} /> {t(lang, "sf.revealed")}</> : <><Check size={15} /> {t(lang, "sf.perfect")}</>}
            </div>
            <div className="af-verdict-body">{item.tr}</div>
            <div className="af-forge-actions">
              <button className="af-next ghost" onClick={reset}><RotateCcw size={14} /> {t(lang, "sf.retry")}</button>
              <button className="af-next" onClick={() => { onNext(); }}>{t(lang, "common.NEXT")} <ArrowRight size={15} /></button>
            </div>
          </div>
        ) : full ? (
          <div className="af-verdict af-v-no">
            <div className="af-verdict-head"><AlertTriangle size={15} /> {t(lang, "sf.wrongOrder")}</div>
            <div className="af-verdict-body">
              {item.tr}
              <div className="af-forge-hint">{t(lang, "sf.hint")}</div>
            </div>
            <div className="af-forge-actions">
              <button className="af-next ghost" onClick={reset}><RotateCcw size={14} /> {t(lang, "sf.reset")}</button>
              <button className="af-next ghost" onClick={reveal}><Lightbulb size={14} /> {t(lang, "sf.showAnswer")}</button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ============================================================
   MODULE D :: 120-SECOND PRESSURE COOKER
============================================================ */
export function PressureCooker({ onBack, award }) {
  const lang = useLang();
  const [idx, setIdx] = useState(0);
  const item = SPEAKING[idx % SPEAKING.length];
  const [phase, setPhase] = useState("idle"); // idle | prep | talk | review
  const [tp, setTp] = useState(0);
  const [used, setUsed] = useState([false, false, false]);
  const [scored, setScored] = useState(false);
  const PREP = 15, TALK = 120;

  useEffect(() => {
    if (phase !== "prep" && phase !== "talk") return;
    if (tp <= 0) {
      if (phase === "prep") { setPhase("talk"); setTp(TALK); }
      else { setPhase("review"); }
      return;
    }
    const id = setTimeout(() => setTp((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [tp, phase]);

  function start() { setPhase("prep"); setTp(PREP); setUsed([false, false, false]); setScored(false); }
  function skip() {
    if (phase === "prep") { setPhase("talk"); setTp(TALK); }
    else if (phase === "talk") { setPhase("review"); }
  }
  function confirmReview() {
    if (scored) return;
    const hit = used.filter(Boolean).length;
    award(hit * 10 + 20, hit > 0); // completion + per-phrase; combo up if any phrase used
    setScored(true);
  }
  function nextPrompt() {
    setIdx((x) => x + 1); setPhase("idle"); setTp(0); setUsed([false, false, false]); setScored(false);
  }

  const totalForPhase = phase === "prep" ? PREP : TALK;
  const ring = phase === "prep" || phase === "talk"
    ? Math.max(0, Math.min(100, (tp / totalForPhase) * 100)) : 0;
  const danger = phase === "talk" && tp <= 15;

  return (
    <div className="af-mod">
      <ModuleBar title="120-Second Pressure Cooker" sub={item.type} onBack={onBack}
        right={<span className="af-forge-count">{idx % SPEAKING.length + 1}/{SPEAKING.length}</span>} />

      <div className="af-speak">
        <div className="af-speak-prompt">
          <div className="af-speak-tag">{item.type}</div>
          <div className="af-speak-q">{item.prompt}</div>
        </div>

        {/* timer */}
        <div className="af-speak-timer">
          <div className={"af-ring " + (phase === "prep" ? "prep" : phase === "talk" ? (danger ? "danger" : "talk") : "idle")}
            style={{ "--ring": ring + "%" }}>
            <div className="af-ring-inner">
              {phase === "idle" && <Mic size={26} />}
              {phase === "review" && <Check size={26} />}
              {(phase === "prep" || phase === "talk") && (
                <>
                  <div className="af-ring-num">{tp}</div>
                  <div className="af-ring-lbl">{phase === "prep" ? t(lang, "pc.prep") : t(lang, "pc.talk")}</div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* survival kit */}
        {(phase === "prep" || phase === "talk") && (
          <div className="af-kit">
            <div className="af-kit-head"><Sparkles size={14} /> {t(lang, "pc.kit")}</div>
            <div className="af-kit-items">
              {item.kit.map((k, i) => <span key={i} className="af-kit-chip">{k}</span>)}
            </div>
          </div>
        )}

        {/* controls / review */}
        {phase === "idle" && (
          <div className="af-speak-controls">
            <button className="af-start-big" onClick={start}><Play size={18} /> {t(lang, "pc.start")}</button>
            <div className="af-speak-tip"><Lightbulb size={13} /> {item.tr}</div>
          </div>
        )}
        {(phase === "prep" || phase === "talk") && (
          <div className="af-speak-controls">
            <button className="af-next ghost" onClick={skip}>{phase === "prep" ? t(lang, "pc.skipPrep") : t(lang, "pc.endTalk")}</button>
          </div>
        )}
        {phase === "review" && (
          <div className="af-review">
            <div className="af-review-head">{t(lang, "pc.selfReview")}</div>
            <div className="af-review-items">
              {item.kit.map((k, i) => (
                <button key={i} className={"af-rev-chip " + (used[i] ? "on" : "")}
                  disabled={scored}
                  onClick={() => setUsed((u) => u.map((v, j) => (j === i ? !v : v)))}>
                  {used[i] ? <Check size={14} /> : <X size={14} />} {k}
                </button>
              ))}
            </div>
            {!scored ? (
              <button className="af-start-big" onClick={confirmReview}><Award size={16} /> {t(lang, "pc.score")}</button>
            ) : (
              <div className="af-verdict af-v-ok" style={{ marginTop: 14 }}>
                <div className="af-verdict-head">
                  <Check size={15} /> +{used.filter(Boolean).length * 10 + 20} XP · {used.filter(Boolean).length}/3 {t(lang, "pc.phrases")}
                </div>
                <div className="af-verdict-body">{item.tr}</div>
                <button className="af-next" onClick={nextPrompt}>{t(lang, "pc.nextPrompt")} <ArrowRight size={15} /></button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   ROOT
============================================================ */

/* ============================================================
   shared : MCQ runner (used by grammar + listening)
============================================================ */
// statKey: verilirse her cevap Gelişim Raporu'na işlenir. onAnswer(doğruMu, soruSırası)
export function MCQRunner({ items, award, points = 15, onFinish, header, footer, store, onAnswer, statKey, miss }) {
  const lang = useLang();
  const pushToast = useToast();
  const [i, setI] = useState(0);
  const [sel, setSel] = useState(null);       // current pick — changeable until checked
  const [checked, setChecked] = useState(false);
  const [ok, setOk] = useState(0);
  const [hist, setHist] = useState([]);
  const it = items[i];
  function pickOpt(idx) { if (!checked) setSel(idx); }
  function check() {
    if (sel === null || checked) return;
    setChecked(true);
    const correct = sel === it.ans;
    if (correct) setOk((o) => o + 1);
    setHist((h) => [...h, correct]);
    award(points, correct);
    if (statKey && store) store.recordStat(statKey, correct);
    // miss(i): sorunun Yanlış Defteri kaydı. Yanlışta yazılır; defterdeki bir soru başka yerde doğru yapılırsa o da sayılır
    const m = miss && store ? miss(i) : null;
    if (m) { if (!correct) store.logMiss(m); else if ((store.state.yanlis || {})[m.k]) store.hitMiss(m.k, true); }
    if (onAnswer) onAnswer(correct, i);
  }
  function next() {
    if (i + 1 < items.length) { setI(i + 1); setSel(null); setChecked(false); }
    else {
      // gentle milestone: a flawless set (>=3 questions, no mistakes)
      if (store && items.length >= 3 && ok === items.length && !((store.state.achievements || []).includes("perfect"))) {
        store.unlockAchievements(["perfect"]);
        pushToast(t(lang, "achv.unlocked", { name: lang === "en" ? "Perfect Set" : "Kusursuz Set" }));
      }
      onFinish(ok);
    }
  }
  return (
    <div className="af-mcq">
      <div className="q-top"><Dots n={items.length} at={i} hist={hist} /><span className="af-q-prog">{t(lang, "common.question", { i: i + 1, n: items.length })}</span></div>
      {header ? header(i, checked) : null}
      <div className="af-q-text">{it.q}</div>
      <div className="af-mcq-opts">
        {it.opts.map((o, idx) => {
          let cls = "af-mcq-opt";
          if (checked) {
            if (idx === it.ans) cls += " is-correct";
            else if (idx === sel) cls += " is-wrong";
            else cls += " is-dim";
          } else if (idx === sel) cls += " is-sel";
          return (
            <button key={idx} className={cls} onClick={() => pickOpt(idx)} disabled={checked}>
              <span className="af-mcq-key">{String.fromCharCode(65 + idx)}</span>
              <span>{o}</span>
              {checked && idx === it.ans ? <Check size={15} className="af-mcq-ic" /> : null}
              {checked && idx === sel && idx !== it.ans ? <X size={15} className="af-mcq-ic" /> : null}
            </button>
          );
        })}
      </div>
      {checked && exTr(lang, it) ? <div className="af-q-exp"><Lightbulb size={13} /> {exTr(lang, it)}</div> : null}
      {!checked ? (
        <button className="af-q-next" disabled={sel === null} onClick={check}>
          {t(lang, "common.check")} <Check size={15} />
        </button>
      ) : (
        <button className="af-q-next" onClick={next}>
          {i + 1 < items.length ? <>{t(lang, "common.continue")} <ArrowRight size={15} /></> : <>{t(lang, "common.finish")} <Check size={15} /></>}
        </button>
      )}
      {footer}
    </div>
  );
}

/* ============================================================
   PLACEMENT TEST
============================================================ */
export function Placement({ onDone, onLang }) {
  const lang = useLang();
  const [i, setI] = useState(0);
  const [sel, setSel] = useState(null);
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [hist, setHist] = useState([]);
  const [finished, setFinished] = useState(false);
  const [picking, setPicking] = useState(false);
  const pItems = useMemo(() => [...PLACEMENT].sort((a, b) => lvIndex(a.lv) - lvIndex(b.lv)), []);
  const it = pItems[i];
  function pickOpt(idx) { if (!checked) setSel(idx); }       // changeable until you confirm
  function check() {
    if (sel === null || checked) return;
    setChecked(true);
    setHist((h) => [...h, sel === it.ans]);
    if (sel === it.ans) setCorrect((c) => c + 1);
  }
  function next() {
    setSel(null); setChecked(false);
    if (i + 1 < pItems.length) setI(i + 1);
    else setFinished(true);
  }
  // skip without answering: not counted as correct (so it lowers the placement ratio)
  function skip() {
    setHist((h) => [...h, null]);
    setSel(null); setChecked(false);
    if (i + 1 < pItems.length) setI(i + 1);
    else setFinished(true);
  }

  const langSel = onLang ? (
    <div className="place-lang">{[["tr", "TR"], ["en", "EN"]].map(([v, l]) => <button key={v} className={lang === v ? "is-on" : ""} aria-pressed={lang === v} onClick={() => onLang(v)}>{l}</button>)}</div>
  ) : null;
  const top = (body) => (
    <section className="hero place-hero"><div className="hero-in">
      <div className="place-bar"><span className="hud-brand"><Mark size={36} /> ApexFlow</span>{langSel}</div>
      {body}
    </div></section>
  );

  // "Seviyemi biliyorum" — testi atla, seviyeyi doğrudan seç
  if (picking) {
    return (
      <main className="place">
        {top(<><h1>{t(lang, "pl.pickTitle")}</h1><p>{t(lang, "pl.pickLede")}</p>
          <button className="hero-link" onClick={() => setPicking(false)}><ChevronLeft size={15} /> {t(lang, "pl.backToTest")}</button></>)}
        <div className="home-in"><RowList>
          {LV_ORDER.map((lv) => { const m = levelMeta(lv); return <Row key={lv} lv={lv} name={pick(lang, m.label, m.label_en)} sub={pick(lang, m.blurb, m.blurb_en)} onClick={() => onDone(lv)} />; })}
        </RowList></div>
      </main>
    );
  }
  if (finished) {
    const lv = placementLevel(correct, pItems.length);
    const meta = levelMeta(lv);
    return (
      <main className="place">
        {top(<div className="place-res">
          <p>{t(lang, "pl.resultCap")}</p>
          <h1><b>{lv}</b> {pick(lang, meta.label, meta.label_en)}</h1>
          <p>{pick(lang, meta.blurb, meta.blurb_en)} {t(lang, "pl.resultScore", { c: correct, n: pItems.length })}</p>
          <button className="hero-cta" onClick={() => onDone(lv, { d: correct, n: pItems.length })}><span><b>{t(lang, "pl.toCatalog")}</b></span><ArrowRight size={22} /></button>
        </div>)}
        <div className="home-in"><p className="lead">{t(lang, "pl.resultNote")}</p></div>
      </main>
    );
  }
  return (
    <main className="place">
      {top(i === 0 ? <><h1>{t(lang, "pl.title")}</h1><p>{t(lang, "pl.lede")}</p>
        <button className="hero-link" onClick={() => setPicking(true)}>{t(lang, "pl.knowLevel")} <ArrowRight size={15} /></button></> : null)}
      <div className="home-in">
      <div className="af-mcq">
        <div className="q-top"><Dots n={pItems.length} at={i} hist={hist} /><span className="af-q-prog">{t(lang, "common.question", { i: i + 1, n: pItems.length })}</span></div>
        <div className="af-q-tag">{tagLabel(lang, it.tag || "boşluk doldurma")}</div>
        <div className="af-q-text">{it.q}</div>
        <div className="af-mcq-opts">
          {it.opts.map((o, idx) => {
            let cls = "af-mcq-opt";
            if (checked) {
              if (idx === it.ans) cls += " is-correct";
              else if (idx === sel) cls += " is-wrong";
              else cls += " is-dim";
            } else if (idx === sel) cls += " is-sel";
            return (
              <button key={idx} className={cls} onClick={() => pickOpt(idx)} disabled={checked}>
                <span className="af-mcq-key">{String.fromCharCode(65 + idx)}</span><span>{o}</span>
                {checked && idx === it.ans ? <Check size={15} className="af-mcq-ic" /> : null}
                {checked && idx === sel && idx !== it.ans ? <X size={15} className="af-mcq-ic" /> : null}
              </button>
            );
          })}
        </div>
        {!checked ? (
          <div className="af-place-actions">
            <button className="af-q-next" disabled={sel === null} onClick={check}>{t(lang, "common.check")} <Check size={15} /></button>
            <button className="af-place-skip" onClick={skip}>{t(lang, "common.skipBlank")}</button>
          </div>
        ) : (
          <button className="af-q-next" onClick={next}>
            {i + 1 < pItems.length ? <>{t(lang, "common.continue")} <ArrowRight size={15} /></> : <>{t(lang, "common.seeResult")} <Check size={15} /></>}
          </button>
        )}
      </div>
      </div>
    </main>
  );
}

/* ============================================================
   CATALOG  (v2 home — Learn track + Exam track)
============================================================ */
export const MODULE_ICON = {
  sesler: <Ear size={20} />, tur: <Target size={20} />,
  vocab: <Repeat size={20} />, wordlist: <ListChecks size={20} />, grammar: <GraduationCap size={20} />,
  topics: <Brain size={20} />,
  listening: <Headphones size={20} />, articles: <BookMarked size={20} />, reading: <BookOpen size={20} />,
  lexical: <Crosshair size={20} />, syntax: <Hammer size={20} />,
  speaking: <Mic size={20} />, writing: <PenLine size={20} />, cloze: <FileText size={20} />,
  restate: <Replace size={20} />, oddout: <Filter size={20} />,
  dialogue: <MessageSquare size={20} />, paracomp: <AlignLeft size={20} />, translate: <LanguagesIcon size={20} />,
  toeflint: <Layers size={20} />, mock: <ClipboardList size={20} />,
  paraphrase: <RefreshCw size={20} />, errorhunt: <Scan size={20} />,
  kitaplik: <Library size={20} />, sozluk: <BookA size={20} />, cumle: <TextCursorInput size={20} />, deneme: <Timer size={20} />, defter: <NotebookPen size={20} />, program: <CalendarCheck size={20} />, linkler: <Compass size={20} />,
  speakexam: <AudioLines size={20} />, acloze: <Puzzle size={20} />, connector: <Swords size={20} />, oddxray: <ScanSearch size={20} />,
};
export function ModuleTile({ k, ctx, go, sub }) {
  const lang = useLang();
  const info = MODULE_INFO[k];
  if (!info) return null;
  return (
    <button className={"tile p-" + skillOf(k)} onClick={() => go(k, ctx)}>
      <span className="disc">{MODULE_ICON[k]}</span>
      <span className="tile-t"><b>{pick(lang, info.name, info.name_en)}</b><small>{sub || pick(lang, info.sub, info.sub_en)}</small></span>
    </button>
  );
}
/* A1–C2: altı top, kobalt koyulaştıkça seviye yükselir */
function LevelPick({ value, you, note, onChange }) {
  const lang = useLang();
  return (
    <div className="lvs">
      {LEVELS.map((l) => (
        <button key={l.id} className={"lvb " + lvCls(l.id) + (l.id === value ? " is-on" : "")} aria-pressed={l.id === value}
          aria-label={`${l.id}, ${pick(lang, l.label, l.label_en)}${l.id === you ? ", " + t(lang, "cat.yourLevel") : ""}`} onClick={() => onChange(l.id)}>
          <span>{l.id}</span>{note ? <small className={l.id === you ? "is-you" : ""}>{note(l.id)}</small> : null}
        </button>
      ))}
    </div>
  );
}

const doneCount = (s, pre) => Object.keys(s.done || {}).filter((k) => k.startsWith(pre)).length;
const srsStarted = (s) => Object.values(s.srs || {}).filter((c) => c && c.reps >= 1).length;
const srsMature = (s) => Object.values(s.srs || {}).filter((c) => c && c.interval >= 21).length;
const acc = (s) => (s.total > 0 ? s.correct / s.total : 0);
const spkRuns = (s) => (s.speaking && s.speaking.runs) || [];

const bolumSay = (s) => Object.values(s.kitap || {}).reduce((a, k) => a + ((k && k.ok) || []).length, 0);
const denemeler = (s) => (s.deneme && s.deneme.runs) || [];
const sesSay = (s, on) => Object.entries(s.stats || {}).reduce((a, [k, v]) => a + (k.startsWith(on) ? v.c : 0), 0);

// bir kez kazanılan rozet geri kilitlenmez (seri bozulsa, doğruluk düşse, gün dönse bile)
const isEarned = (b, s) => (s.achievements || []).includes(b.id) || b.test(s);

const BADGES = [
  // — Başlangıç —
  { id: "start",     cat: "Başlangıç", name: "İlk Adım", name_en: "First Step",         desc: "Seviye testini tamamla", desc_en: "Complete the placement test",     ic: <Sparkles size={18} />,      test: (s) => !!s.test },
  { id: "firstq",    cat: "Başlangıç", name: "Buz Kırıldı", name_en: "Ice Broken",      desc: "İlk soruyu yanıtla", desc_en: "Answer your first question",         ic: <Play size={18} />,          test: (s) => s.total >= 1 },
  { id: "firstvoc",  cat: "Başlangıç", name: "Merhaba Kelime", name_en: "Hello Word",   desc: "İlk kelimeyi çalış", desc_en: "Study your first word",         ic: <Repeat size={18} />,        test: (s) => srsStarted(s) >= 1 },

  // — XP / İlerleme —
  { id: "xp100",     cat: "XP / İlerleme", name: "Isınma Turu", name_en: "Warm-up Lap",  desc: "100 XP topla", desc_en: "Collect 100 XP",               ic: <Zap size={18} />,           test: (s) => s.xp >= 100 },
  { id: "xp500",     cat: "XP / İlerleme", name: "Çalışkan", name_en: "Hard Worker",     desc: "500 XP topla", desc_en: "Collect 500 XP",               ic: <TrendingUp size={18} />,    test: (s) => s.xp >= 500 },
  { id: "xp1500",    cat: "XP / İlerleme", name: "XP Canavarı", name_en: "XP Monster",  desc: "1.500 XP topla", desc_en: "Collect 1,500 XP",             ic: <Trophy size={18} />,        test: (s) => s.xp >= 1500 },
  { id: "xp4000",    cat: "XP / İlerleme", name: "Akademisyen", name_en: "Academic",  desc: "4.000 XP topla", desc_en: "Collect 4,000 XP",             ic: <GraduationCap size={18} />, test: (s) => s.xp >= 4000 },
  { id: "xp10000",   cat: "XP / İlerleme", name: "Efsane", name_en: "Legend",       desc: "10.000 XP topla", desc_en: "Collect 10,000 XP",            ic: <Gauge size={18} />,         test: (s) => s.xp >= 10000 },

  // — Seri —
  { id: "streak3",   cat: "Seri", name: "Seri Başlangıcı", name_en: "Streak Starter",       desc: "3 günlük seri", desc_en: "3-day streak",              ic: <Flame size={18} />,         test: (s) => s.streak.count >= 3 },
  { id: "streak7",   cat: "Seri", name: "Haftalık İstikrar", name_en: "Weekly Consistency",     desc: "7 günlük seri", desc_en: "7-day streak",              ic: <Flame size={18} />,         test: (s) => s.streak.count >= 7 },
  { id: "streak14",  cat: "Seri", name: "İki Hafta Dimdik", name_en: "Two Weeks Strong",      desc: "14 günlük seri", desc_en: "14-day streak",             ic: <Flame size={18} />,         test: (s) => s.streak.count >= 14 },
  { id: "streak30",  cat: "Seri", name: "Aylık Disiplin", name_en: "Monthly Discipline",        desc: "30 günlük seri", desc_en: "30-day streak",             ic: <Flame size={18} />,         test: (s) => s.streak.count >= 30 },
  { id: "streak100", cat: "Seri", name: "Yüz Gün", name_en: "Hundred Days",               desc: "100 günlük seri", desc_en: "100-day streak",            ic: <Trophy size={18} />,        test: (s) => s.streak.count >= 100 },

  // — Kombo / Akış —
  { id: "combo8",    cat: "Kombo / Akış", name: "Akış Ustası", name_en: "Flow Master",   desc: "8'lik kombo yakala", desc_en: "Hit an 8 combo",         ic: <Star size={18} />,          test: (s) => s.bestCombo >= 8 },
  { id: "combo15",   cat: "Kombo / Akış", name: "Kombo Kralı", name_en: "Combo King",   desc: "15'lik kombo yakala", desc_en: "Hit a 15 combo",        ic: <Star size={18} />,          test: (s) => s.bestCombo >= 15 },
  { id: "combo25",   cat: "Kombo / Akış", name: "Durdurulamaz", name_en: "Unstoppable",  desc: "25'lik kombo yakala", desc_en: "Hit a 25 combo",        ic: <Zap size={18} />,           test: (s) => s.bestCombo >= 25 },
  { id: "combo40",   cat: "Kombo / Akış", name: "Kusursuz Akış", name_en: "Flawless Flow", desc: "40'lık kombo yakala", desc_en: "Hit a 40 combo",        ic: <Crosshair size={18} />,     test: (s) => s.bestCombo >= 40 },

  // — Doğruluk —
  { id: "acc80",     cat: "Doğruluk", name: "Keskin Nişancı", name_en: "Sharpshooter",    desc: "%80 doğruluk (30+ soru)", desc_en: "80% accuracy (30+ questions)",    ic: <Target size={18} />,        test: (s) => s.total >= 30 && acc(s) >= 0.8 },
  { id: "acc90",     cat: "Doğruluk", name: "Cerrah Hassasiyeti", name_en: "Surgical Precision",desc: "%90 doğruluk (50+ soru)", desc_en: "90% accuracy (50+ questions)",    ic: <Crosshair size={18} />,     test: (s) => s.total >= 50 && acc(s) >= 0.9 },
  { id: "acc95",     cat: "Doğruluk", name: "Hatasız Kâtip", name_en: "Flawless Scribe",     desc: "%95 doğruluk (100+ soru)", desc_en: "95% accuracy (100+ questions)",   ic: <Gauge size={18} />,         test: (s) => s.total >= 100 && acc(s) >= 0.95 },

  // — Kelime —
  { id: "voc20",     cat: "Kelime", name: "Kelime Avcısı", name_en: "Word Hunter",       desc: "20 kelime çalış", desc_en: "Study 20 words",            ic: <Repeat size={18} />,        test: (s) => srsStarted(s) >= 20 },
  { id: "voc50",     cat: "Kelime", name: "Kelime Toplayıcısı", name_en: "Word Collector",  desc: "50 kelime çalış", desc_en: "Study 50 words",            ic: <Repeat size={18} />,        test: (s) => srsStarted(s) >= 50 },
  { id: "voc100",    cat: "Kelime", name: "Sözlük Kurdu", name_en: "Dictionary Worm",        desc: "100 kelime çalış", desc_en: "Study 100 words",           ic: <BookMarked size={18} />,    test: (s) => srsStarted(s) >= 100 },
  { id: "voc250",    cat: "Kelime", name: "Kelime Hazinesi", name_en: "Treasure of Words",     desc: "250 kelime çalış", desc_en: "Study 250 words",           ic: <Layers size={18} />,        test: (s) => srsStarted(s) >= 250 },
  { id: "voc500",    cat: "Kelime", name: "Yürüyen Sözlük", name_en: "Walking Dictionary",      desc: "500 kelime çalış", desc_en: "Study 500 words",           ic: <Brain size={18} />,         test: (s) => srsStarted(s) >= 500 },
  { id: "mat20",     cat: "Kelime", name: "Kalıcı Bellek", name_en: "Long-Term Memory",       desc: "20 kelimeyi uzun vadeye al", desc_en: "Take 20 words long-term", ic: <Brain size={18} />,         test: (s) => srsMature(s) >= 20 },
  { id: "mat50",     cat: "Kelime", name: "Hafıza Sarayı", name_en: "Memory Palace",       desc: "50 kelimeyi kalıcı ezberle", desc_en: "Memorise 50 words for good", ic: <Trophy size={18} />,        test: (s) => srsMature(s) >= 50 },

  // — Beceriler —
  { id: "gram1",     cat: "Beceriler", name: "Gramer Çaylağı", name_en: "Grammar Rookie",   desc: "İlk gramer dersini bitir", desc_en: "Finish your first grammar lesson",   ic: <GraduationCap size={18} />, test: (s) => doneCount(s, "grammar:") >= 1 },
  { id: "gram5",     cat: "Beceriler", name: "Gramer Mezunu", name_en: "Grammar Graduate",    desc: "5 gramer dersi bitir", desc_en: "Finish 5 grammar lessons",       ic: <GraduationCap size={18} />, test: (s) => doneCount(s, "grammar:") >= 5 },
  { id: "gram10",    cat: "Beceriler", name: "Gramer Profesörü", name_en: "Grammar Professor", desc: "10 gramer dersi bitir", desc_en: "Finish 10 grammar lessons",      ic: <Brain size={18} />,         test: (s) => doneCount(s, "grammar:") >= 10 },
  { id: "lis1",      cat: "Beceriler", name: "İlk Dinleti", name_en: "First Listen",      desc: "İlk dinlemeyi tamamla", desc_en: "Complete your first listening",      ic: <Headphones size={18} />,    test: (s) => doneCount(s, "listening:") >= 1 },
  { id: "lis3",      cat: "Beceriler", name: "Kulak Kabartan", name_en: "Keen Listener",   desc: "3 dinleme tamamla", desc_en: "Complete 3 listenings",          ic: <Headphones size={18} />,    test: (s) => doneCount(s, "listening:") >= 3 },
  { id: "lis10",     cat: "Beceriler", name: "Keskin Kulak", name_en: "Sharp Ear",     desc: "10 dinleme tamamla", desc_en: "Complete 10 listenings",         ic: <Volume2 size={18} />,       test: (s) => doneCount(s, "listening:") >= 10 },
  { id: "wri1",      cat: "Beceriler", name: "Kalem Erbabı", name_en: "Penman",     desc: "İlk yazma görevini bitir", desc_en: "Finish your first writing task",   ic: <PenLine size={18} />,       test: (s) => doneCount(s, "writing:") >= 1 },
  { id: "wri3",      cat: "Beceriler", name: "Üretken Yazar", name_en: "Prolific Writer",    desc: "3 yazma görevi bitir", desc_en: "Finish 3 writing tasks",       ic: <PenLine size={18} />,       test: (s) => doneCount(s, "writing:") >= 3 },
  { id: "art3",      cat: "Beceriler", name: "Sayfa Çeviren", name_en: "Page Turner",    desc: "3 okuma parçası bitir", desc_en: "Finish 3 reading passages",      ic: <BookOpen size={18} />,      test: (s) => doneCount(s, "article:") >= 3 },
  { id: "art10",     cat: "Beceriler", name: "Kitap Kurdu", name_en: "Bookworm",      desc: "10 okuma parçası bitir", desc_en: "Finish 10 reading passages",     ic: <BookOpen size={18} />,      test: (s) => doneCount(s, "article:") >= 10 },
  { id: "firstmod",  cat: "Beceriler", name: "İlk Modül", name_en: "First Module",   desc: "İlk modülünü bitir", desc_en: "Finish your first module",           ic: <Play size={18} />,          test: (s) => Object.keys(s.done || {}).length >= 1 },
  { id: "perfect",   cat: "Beceriler", name: "Kusursuz Set", name_en: "Perfect Set", desc: "Bir seti hatasız bitir", desc_en: "Finish a set with no mistakes",   ic: <Star size={18} />,          test: (s) => (s.achievements || []).includes("perfect") },
  { id: "allskill",  cat: "Beceriler", name: "Çok Yönlü", name_en: "All-Rounder",        desc: "Her beceriden en az 1", desc_en: "At least 1 in every skill",      ic: <Award size={18} />,         test: (s) => doneCount(s, "grammar:") >= 1 && doneCount(s, "listening:") >= 1 && doneCount(s, "writing:") >= 1 && doneCount(s, "article:") >= 1 },

  // — Konuşma —
  { id: "spk1",      cat: "Konuşma", name: "İlk Söz", name_en: "First Words",         desc: "İlk konuşma denemeni bitir", desc_en: "Finish your first speaking run", ic: <Mic size={18} />,           test: (s) => spkRuns(s).length >= 1 },
  { id: "spkfull",   cat: "Konuşma", name: "Tam Sınav", name_en: "Full Test",         desc: "IELTS Part 1-2-3'ü bir oturumda bitir", desc_en: "Finish IELTS Parts 1-2-3 in one sitting", ic: <Trophy size={18} />, test: (s) => spkRuns(s).some((r) => r.m === "full") },
  { id: "spkflow",   cat: "Konuşma", name: "Akıcı", name_en: "Fluent",               desc: "150+ kelimede 100 kelimeye 2 sn'den az duraklama", desc_en: "150+ words with under 2 s of pauses per 100", ic: <AudioLines size={18} />, test: (s) => spkRuns(s).some((r) => r.w >= 150 && !r.a && r.p != null && r.p < 2) },
  { id: "spkecho",   cat: "Konuşma", name: "Yankı", name_en: "Echo",                 desc: "Dinle & Tekrarla'da 30/35", desc_en: "Score 30/35 in Listen and Repeat", ic: <Repeat size={18} />, test: (s) => spkRuns(s).some((r) => r.m === "repeat" && r.sc >= 30) },
  { id: "spk10",     cat: "Konuşma", name: "Hatip", name_en: "Orator",               desc: "10 konuşma denemesi", desc_en: "10 speaking runs",              ic: <Award size={18} />,         test: (s) => spkRuns(s).length >= 10 },
  { id: "ear50",     cat: "Konuşma", name: "İnce Kulak", name_en: "Fine Ear",         desc: "Ses Laboratuvarı'nda 50 doğru duyma", desc_en: "50 correct answers in the ear test", ic: <Ear size={18} />, test: (s) => sesSay(s, "sk_") >= 50 },
  { id: "say25",     cat: "Konuşma", name: "Anlaşıldı", name_en: "Loud and Clear",    desc: "Söyleme testinde 25 kelime doğru anlaşılsın", desc_en: "Have 25 words understood in the speaking test", ic: <Mic size={18} />, test: (s) => sesSay(s, "sa_") >= 25 },

  // — Kitap ve cümle —
  { id: "read1",     cat: "Kitap ve cümle", name: "İlk Sayfa", name_en: "First Page",         desc: "Kitaplıkta ilk bölümünü bitir", desc_en: "Finish your first chapter in the Library", ic: <Library size={18} />, test: (s) => bolumSay(s) >= 1 },
  { id: "read10",    cat: "Kitap ve cümle", name: "Bölüm Avcısı", name_en: "Chapter Hunter",  desc: "10 kitap bölümü bitir", desc_en: "Finish 10 book chapters", ic: <BookOpen size={18} />, test: (s) => bolumSay(s) >= 10 },
  { id: "book1",     cat: "Kitap ve cümle", name: "Son Sayfa", name_en: "Last Page",          desc: "Bir kitabı baştan sona bitir", desc_en: "Finish a whole book", ic: <Trophy size={18} />, test: (s) => Object.values(s.kitap || {}).some((k) => k.son) },
  { id: "read50k",   cat: "Kitap ve cümle", name: "Elli Bin Kelime", name_en: "Fifty Thousand Words", desc: "Kitaplardan 50.000 kelime oku", desc_en: "Read 50,000 words in books", ic: <Gauge size={18} />, test: (s) => (s.okunan || 0) >= 50000 },
  { id: "own20",     cat: "Kitap ve cümle", name: "Kendi Sözlüğüm", name_en: "My Own Dictionary", desc: "Okurken ya da sözlükten 20 kelime ekle", desc_en: "Add 20 words while reading or from the dictionary", ic: <BookA size={18} />, test: (s) => Object.keys({ ...(s.kart || {}), ...(s.baglam || {}) }).length >= 20 },
  { id: "sent100",   cat: "Kitap ve cümle", name: "Yüz Cümle", name_en: "Hundred Sentences",  desc: "Cümle Antrenmanı'nda 100 cümle", desc_en: "100 sentences in Sentence Training", ic: <TextCursorInput size={18} />, test: (s) => ((s.cumle && s.cumle.n) || 0) >= 100 },
  { id: "sent1000",  cat: "Kitap ve cümle", name: "Bin Cümle", name_en: "Thousand Sentences", desc: "Cümle Antrenmanı'nda 1.000 cümle", desc_en: "1,000 sentences in Sentence Training", ic: <Trophy size={18} />, test: (s) => ((s.cumle && s.cumle.n) || 0) >= 1000 },

  // — Deneme —
  { id: "exam1",     cat: "Deneme", name: "Sınav Havası", name_en: "Exam Mood",               desc: "İlk tam denemeni bitir", desc_en: "Finish your first full mock", ic: <ClipboardList size={18} />, test: (s) => denemeler(s).length >= 1 },
  { id: "exam70",    cat: "Deneme", name: "Yetmiş Üstü", name_en: "Seventy Plus",             desc: "YDS ya da YÖKDİL denemesinde 70 puan", desc_en: "Score 70 in a YDS or YÖKDİL mock", ic: <Target size={18} />, test: (s) => denemeler(s).some((r) => r.p >= 70 && r.kip === "sinav") },
  { id: "exam30",    cat: "Deneme", name: "Band 7 Eşiği", name_en: "Band 7 Mark",             desc: "IELTS denemesinde 30 doğru", desc_en: "30 correct in an IELTS mock", ic: <Star size={18} />, test: (s) => denemeler(s).some((r) => /^ielts/.test(r.id) && r.d >= 30 && r.kip === "sinav") },
  { id: "miss25",    cat: "Deneme", name: "Yanlıştan Dönen", name_en: "Turned Around",        desc: "Yanlış Defteri'nden 25 soru sil", desc_en: "Clear 25 questions from the Mistake Notebook", ic: <NotebookPen size={18} />, test: (s) => (s.silinen || 0) >= 25 },

  // — Hacim —
  { id: "q100",      cat: "Hacim", name: "Yüz Soru", name_en: "Hundred Questions",             desc: "100 soru yanıtla", desc_en: "Answer 100 questions",           ic: <ListChecks size={18} />,    test: (s) => s.total >= 100 },
  { id: "q500",      cat: "Hacim", name: "Maratoncu", name_en: "Marathoner",            desc: "500 soru yanıtla", desc_en: "Answer 500 questions",           ic: <Gauge size={18} />,         test: (s) => s.total >= 500 },
  { id: "cor200",    cat: "Hacim", name: "İki Yüz İsabet", name_en: "Two Hundred Hits",       desc: "200 doğru yanıt ver", desc_en: "Give 200 correct answers",        ic: <Check size={18} />,         test: (s) => s.correct >= 200 },
  { id: "cor1000",   cat: "Hacim", name: "Bin İsabet", name_en: "Thousand Hits",           desc: "1.000 doğru yanıt ver", desc_en: "Give 1,000 correct answers",      ic: <Trophy size={18} />,        test: (s) => s.correct >= 1000 },
  { id: "day100",    cat: "Hacim", name: "Günün Hakkını Ver", name_en: "Seize the Day",    desc: "Bir günde 100 XP topla", desc_en: "Collect 100 XP in one day",     ic: <Flame size={18} />,         test: (s) => (s.daily && s.daily.xp >= 100) },

  // — Odak —
  { id: "focus60",   cat: "Hacim", name: "Derin Çalışma", name_en: "Deep Work",        desc: "Toplam 60 dk odak", desc_en: "60 min total focus",          ic: <Timer size={18} />,         test: (s) => (s.focusMinutes || 0) >= 60 },
  { id: "focus300",  cat: "Hacim", name: "Maraton Zihin", name_en: "Marathon Mind",        desc: "Toplam 300 dk odak", desc_en: "300 min total focus",         ic: <Flame size={18} />,         test: (s) => (s.focusMinutes || 0) >= 300 },
  { id: "focus1000", cat: "Hacim", name: "Çelik İrade", name_en: "Iron Will",          desc: "Toplam 1.000 dk odak", desc_en: "1,000 min total focus",       ic: <Trophy size={18} />,        test: (s) => (s.focusMinutes || 0) >= 1000 },
];

// Gelişim Raporu — per-question-type accuracy (state.stats) + focus minutes (defensive)
function ProgressReport({ state, onTopic, store }) {
  const lang = useLang();
  // ses farkı başına tutulan sayılar raporda iki satırda toplanır: kulak ve söyleme
  const stats = Object.entries(state.stats || {}).reduce((o, [k, v]) => { const g = /^s[ka]_/.test(k) ? k.slice(0, 2) : k, p = o[g] || { c: 0, t: 0 }; return { ...o, [g]: { c: p.c + ((v && v.c) || 0), t: p.t + ((v && v.t) || 0) } }; }, {});
  const rows = Object.entries(stats).filter(([, v]) => v && v.t > 0).sort((a, b) => b[1].t - a[1].t);
  const focusMin = state.focusMinutes || 0;
  // weak grammar topics: 6+ answers, accuracy below 60%
  const weak = Object.entries(state.topicStats || {})
    .map(([id, v]) => ({ id, seen: v.seen || 0, pct: v.seen ? Math.round((v.correct / v.seen) * 100) : 0, topic: GRAMMAR.find((g) => g.id === id) }))
    .filter((w) => w.topic && w.seen >= 6 && w.pct < 60)
    .sort((a, b) => a.pct - b.pct);
  const { next, pct: xpPct } = tierFor(state.xp);
  const num = (n) => n.toLocaleString(lang === "en" ? "en-GB" : "tr-TR");
  return (
    <section className="af-report">
      <h2>{t(lang, "rep.title")}</h2>
      {store && state.total > 0 ? <KarneDugmesi store={store} /> : null}
      <div className="xpbox">
        <p><b>{num(state.xp)} XP</b> <span>{next ? t(lang, "rep.toNext", { n: num(next - state.xp), b: rankFor(next, lang) }) : t(lang, "rep.top")}</span></p>
        <span className="bar is-gold"><i style={{ width: xpPct + "%" }} /></span>
        <small>{t(lang, "rep.bandNote")}</small>
      </div>
      {focusMin ? <div className="af-report-focus"><Timer size={13} /> {t(lang, "rep.focus")} <b>{t(lang, "common.minute", { n: focusMin })}</b></div> : null}
      {rows.length ? (
        <div className="af-report-list">
          {rows.map(([type, v]) => {
            const pct = Math.round((v.c / v.t) * 100);
            return (
              <div key={type} className="af-report-row">
                <span className="af-report-type">{qtypeLabel(lang, type)}</span>
                <span className="af-report-acc">{v.c}/{v.t} <b>{t(lang, "common.pct", { p: pct })}</b></span>
                <span className="bar"><i style={{ width: pct + "%" }} /></span>
              </div>
            );
          })}
        </div>
      ) : null}
      {weak.length ? (
        <div className="af-rep-weak">
          <div className="af-rep-weak-head">{t(lang, "tp.weakHead")}</div>
          <div className="af-rep-weak-note">{t(lang, "tp.weakNote")}</div>
          {weak.map((w) => (
            <button key={w.id} className="af-rep-weak-row" onClick={() => onTopic && onTopic(w.id)}>
              <span className="af-rep-weak-title">{w.topic.title}</span>
              <span className="af-rep-weak-acc">{t(lang, "tp.acc", { p: w.pct })}</span>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function Badges({ state }) {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const got = BADGES.filter((b) => isEarned(b, state));
  const cats = [...new Set(BADGES.map((b) => b.cat))];
  const one = (b, on) => (
    <li key={b.id} className={"af-badge" + (on ? " is-got" : "")}>
      <span className="af-badge-ic">{on ? b.ic : <Lock size={16} />}</span>
      <b>{pick(lang, b.name, b.name_en)}</b><small>{pick(lang, b.desc, b.desc_en)}</small>
    </li>
  );
  return (
    <section className="af-badges">
      <h2>{t(lang, "bd.title")} <span>{got.length}/{BADGES.length}</span></h2>
      <p className="lead">{t(lang, "bd.rank", { r: rankFor(state.xp, lang) })}</p>
      {!open ? (got.length ? <ul className="af-badges-grid">{got.slice(-6).reverse().map((b) => one(b, true))}</ul> : <p className="lead">{t(lang, "bd.none")}</p>)
        : cats.map((cat) => {
          const list = BADGES.filter((b) => b.cat === cat), n = list.filter((b) => isEarned(b, state)).length;
          return (
            <div key={cat} className="af-badge-cat">
              <h3>{badgeCatLabel(lang, cat)} <span>{n}/{list.length}</span></h3>
              <ul className="af-badges-grid">{list.map((b) => one(b, isEarned(b, state)))}</ul>
            </div>
          );
        })}
      <button className="af-ghost" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{t(lang, open ? "bd.less" : "bd.all")}</button>
    </section>
  );
}

function levelPct(level, state) {
  const g = GRAMMAR.filter((x) => x.lv === level);
  const li = LISTENING.filter((x) => x.lv === level);
  const w = WRITING.filter((x) => x.lv === level);
  const v = VOCAB.filter((x) => x.lv === level);
  const total = g.length + li.length + w.length + v.length;
  if (!total) return 0;
  let done = 0;
  for (const x of g) if (state.done["grammar:" + x.id]) done++;
  for (const x of li) if (state.done["listening:" + x.id]) done++;
  for (const x of w) if (state.done["writing:" + x.id]) done++;
  for (const x of v) { const c = cardOf(state.srs, x); if (c && c.reps >= 1) done++; }
  return Math.round((done / total) * 100);
}

export function Catalog({ store, go, content = {}, onFocus, home }) {
  const lang = useLang();
  const openSupport = useSupport();
  const { state, setLevel, setSetting } = store;
  const userLv = state.level || "A1";
  const [tab, setTab] = useState("learn");
  const [learnLv, setLearnLv] = useState(userLv);
  const [openExam, setOpenExam] = useState(null);
  const [examField, setExamField] = useState("genel"); // YÖKDİL alan seçimi

  // content.msg içerik yüklenince değişir: sayılar yeni gelen kelimeleri de görsün
  const dueInfo = useMemo(() => buildVocabSession(state.srs, VOCAB, userLv), [state.srs, userLv, content.msg]);
  const dueCount = dueInfo.dueTotal;
  const freshCount = dueInfo.freshCount;

  const learnModules = useMemo(
    () => Object.keys(MODULE_INFO).filter((k) => lvIndex(MODULE_INFO[k].minLv) <= lvIndex(learnLv)),
    [learnLv]
  );

  // ---- ethical retention: daily goal, freeze notice, achievement toasts ----
  const pushToast = useToast();
  const today = dayKey();
  const goal = state.dailyGoal || { target: 20, dateKey: "", progress: 0 };
  const goalTarget = goal.target || 20;
  const goalProgress = goal.dateKey === today ? (goal.progress || 0) : 0;
  const [ringPulse, setRingPulse] = useState(false);

  // weekly summary from weeklyLog (last 7 days)
  const week = useMemo(() => {
    const wl = state.weeklyLog || {};
    const days = Array.from({ length: 7 }, (_, i) => {
      const key = dayKey(Date.now() - (6 - i) * 86400000);
      return { n: wl[key] || 0, letter: new Date(key + "T12:00:00Z").toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { weekday: "narrow", timeZone: "UTC" }) };
    });
    return { days, q: days.reduce((a, x) => a + x.n, 0), d: days.filter((x) => x.n > 0).length };
  }, [state.weeklyLog, lang]);

  // seed achievements silently for existing users; toast newly-earned milestones
  useEffect(() => {
    const earnedIds = BADGES.filter((b) => b.test(state)).map((b) => b.id);
    if (!state.achievementsSeeded) { store.seedAchievements(earnedIds); return; }
    const have = new Set(state.achievements || []);
    const fresh = earnedIds.filter((id) => !have.has(id));
    if (fresh.length) {
      store.unlockAchievements(fresh);
      if (fresh.length > 2) pushToast(t(lang, "achv.many", { n: fresh.length }));   // üst üste rozet yağmasın
      else fresh.forEach((id) => {
        const b = BADGES.find((x) => x.id === id);
        if (b) pushToast(t(lang, "achv.unlocked", { name: pick(lang, b.name, b.name_en) }));
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.xp, state.total, state.correct, state.streak.count, state.done, state.srs, state.bestCombo, state.achievements, state.achievementsSeeded]);

  // gentle goal-completion celebration
  useEffect(() => {
    if (state.dailyGoal && state.dailyGoal.justCompleted) {
      pushToast(t(lang, "goal.done"));
      setRingPulse(true);
      store.clearGoalCelebration();
      const id = setTimeout(() => setRingPulse(false), 1400);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.dailyGoal && state.dailyGoal.justCompleted]);

  // forgiving-streak notice (no blame)
  useEffect(() => {
    if (state.streakFreeze && state.streakFreeze.justFroze) {
      pushToast(t(lang, "freeze.used"));
      store.clearFreezeNotice();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.streakFreeze && state.streakFreeze.justFroze]);

  const dd = state.daily && state.daily.date === today ? state.daily : { vocab: 0, xp: 0, grammar: 0, listening: 0 };
  const wall = (mods, ctx) => <div className="wall">{mods.map((k) => <ModuleTile key={k} k={k} ctx={ctx} go={go} />)}</div>;
  return (
    <main className="home">
      <section className={"hero" + (ringPulse ? " is-pulse" : "")}>
        <div className="hero-in">
          <div className="hero-lv">
            <h1><b>{userLv}</b><span>{pick(lang, levelMeta(userLv).label, levelMeta(userLv).label_en)}</span></h1>
            <button className="hero-link" onClick={() => setLevel(null)}><RotateCw size={14} /> {t(lang, "cat.retakeTitle")}</button>
            <div className="hero-goal" role="group" aria-label={t(lang, "goal.sub")}>
              <span>{t(lang, "goal.title")}</span>
              {[10, 20, 40].map((n) => <button key={n} className={goalTarget === n ? "is-on" : ""} aria-pressed={goalTarget === n} onClick={() => store.setDailyGoal(n)}>{n}</button>)}
            </div>
          </div>
          <Balls items={[
            { v: goalProgress, goal: goalTarget, label: t(lang, "home.q") },
            { v: dd.vocab || 0, goal: 15, label: t(lang, "home.w") },
            { v: dd.xp || 0, goal: 120, label: "XP" },
          ]} />
          <div className="hero-week">
            <WeekWave days={week.days} goal={goalTarget} label={t(lang, "week.title") + ": " + t(lang, "week.summary", { q: week.q, d: week.d })} />
            <p>{week.q > 0 ? t(lang, "week.title") + ": " + t(lang, "week.summary", { q: week.q, d: week.d }) : t(lang, "home.calm")}</p>
          </div>
          <button className="hero-cta" onClick={() => go("vocab", {})}>
            <span><b>{t(lang, "review.title")}</b>
              <small>{dueCount > 0 ? t(lang, "review.due", { n: dueCount }) : freshCount > 0 ? t(lang, "review.fresh", { n: freshCount }) : t(lang, "review.clear")}</small></span>
            <ArrowRight size={22} />
          </button>
        </div>
      </section>

      <div className="home-in">
        <button className="ara is-link" onClick={() => go("sozluk", { odak: 1 })}><Search size={19} /><span>{t(lang, "ev.search")}</span></button>
        {home}
        <div className="tabs" role="tablist">
          {[["learn", "cat.tabLearn"], ["exam", "cat.tabExam"]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "is-on" : ""} onClick={() => setTab(k)}>{t(lang, l)}</button>
          ))}
        </div>

        {tab === "learn" ? (
          <>
            <LevelPick value={learnLv} you={userLv} onChange={setLearnLv} note={(id) => { const p = levelPct(id, state); return p ? t(lang, "common.pct", { p }) : ""; }} />
            <p className="lead"><b>{learnLv}, {pick(lang, levelMeta(learnLv).label, levelMeta(learnLv).label_en)}.</b> {pick(lang, levelMeta(learnLv).blurb, levelMeta(learnLv).blurb_en)}</p>
            <div className="groups">
              {SKILLS.map((g) => {
                const mods = g.mods.filter((k) => learnModules.includes(k));
                return mods.length ? <section key={g.id} className="group"><h2>{pick(lang, g.tr, g.en)}</h2>{wall(mods, { level: learnLv })}</section> : null;
              })}
            </div>
          </>
        ) : (
          <div className="exams">
            {EXAMS.map((ex) => {
              const open = openExam === ex.id;
              const locked = ex.status !== "active";
              return (
                <section key={ex.id} className={"exam" + (locked ? " is-locked" : open ? " is-open" : "")}>
                  <button className="exam-top" aria-expanded={open} disabled={locked} onClick={() => setOpenExam(open ? null : ex.id)}>
                    <span className="exam-h"><b>{pick(lang, ex.name, ex.name_en)}</b><em>{locked ? t(lang, "cat.soon") : pick(lang, ex.scoring, ex.scoring_en)}</em></span>
                    <span className="exam-b">{pick(lang, ex.blurb, ex.blurb_en)}</span>
                    <small>{pick(lang, ex.skills, ex.skills_en).join(", ")}</small>
                    {!locked ? <ChevronRight size={20} className="exam-x" /> : null}
                  </button>
                  {open && !locked ? (
                    <>
                      {ex.fieldFilter ? (
                        <div className="exam-f"><span>{t(lang, "cat.field")}</span>
                          <div className="af-seg">{["genel", "fen", "saglik", "sosyal"].map((id) => <button key={id} className={"af-seg-btn" + (examField === id ? " is-on" : "")} onClick={() => setExamField(id)}>{fieldLabel(lang, id)}</button>)}</div>
                        </div>
                      ) : null}
                      {wall(ex.modules, { level: userLv, exam: ex.id, field: ex.fieldFilter ? examField : undefined })}
                    </>
                  ) : null}
                </section>
              );
            })}
          </div>
        )}

        {onFocus ? (
          <section className="focus">
            <div><h2>{t(lang, "cat.focusCap")}</h2><p className="lead">{t(lang, "cat.focusNote")}</p></div>
            <div className="focus-b">{[25, 60, 120].map((m) => <button key={m} className="af-ghost" onClick={() => onFocus(m)}>{t(lang, "common.minute", { n: m })}</button>)}</div>
          </section>
        ) : null}

        <ProgressReport store={store} state={state} onTopic={(id) => go("topics", { topicId: id })} />
        <Badges state={state} />

        <section className="settings">
          <h2>{t(lang, "set.title")}</h2>
          <div className="set-row">
            <span>{t(lang, "cat.theme")}</span>
            <div className="af-seg">{[["light", "cat.light"], ["dark", "cat.dark"], ["auto", "cat.auto"]].map(([v, l]) => <button key={v} className={"af-seg-btn" + ((state.settings.theme || "auto") === v ? " is-on" : "")} onClick={() => setSetting("theme", v)}>{t(lang, l)}</button>)}</div>
          </div>
          <div className="set-row">
            <span>{t(lang, "cat.lang")}</span>
            <div className="af-seg">{[["tr", "Türkçe"], ["en", "English"]].map(([v, l]) => <button key={v} className={"af-seg-btn" + (lang === v ? " is-on" : "")} onClick={() => setSetting("lang", v)}>{l}</button>)}</div>
          </div>
          <button type="button" role="switch" aria-checked={!!state.settings.sound} className={"sx-switch" + (state.settings.sound ? " is-on" : "")} onClick={() => setSetting("sound", !state.settings.sound)}>
            <span className="sx-switch-t"><b>{t(lang, "cat.soundLabel")}</b><small>{t(lang, "cat.soundNote")}</small></span><i />
          </button>
          <details className="set-more">
            <summary>{t(lang, "set.more")}</summary>
            <label>{t(lang, "cat.aiKeyLabel")}
              <input type="password" autoComplete="off" spellCheck={false} value={state.settings.apiKey} placeholder="sk-ant-…" onChange={(e) => setSetting("apiKey", e.target.value.trim())} />
            </label>
            <p className="fine">{t(lang, "cat.aiKeyNote")}</p>
            <label>{t(lang, "cat.contentLabel")}
              <input type="text" autoComplete="off" spellCheck={false} value={state.settings.contentUrl} placeholder="https://raw.githubusercontent.com/…/content.json" onChange={(e) => setSetting("contentUrl", e.target.value.trim())} />
            </label>
            <p className="fine">{t(lang, "cat.contentNote")}</p>
            {content.reload ? <button className="af-ghost" onClick={content.reload}><RotateCw size={15} /> {t(lang, "cat.reload")}</button> : null}
            {content.msg ? <p className="fine" role="status">{t(lang, content.msg.k, content.msg.vars)}</p> : null}
          </details>
          {SUPPORT_URL && openSupport ? (
            <div className="set-sup"><p>{t(lang, "sup.settingsDesc")}</p><button className="af-ghost" onClick={openSupport}><Heart size={15} /> {t(lang, "sup.title")}</button></div>
          ) : null}
        </section>
      </div>
    </main>
  );
}

/* ============================================================
   VOCAB REVIEW  (SRS flashcards)
============================================================ */
export function VocabReview({ store, onBack }) {
  const lang = useLang();
  // kartı bir kitaptan eklediysen hangi kitapta yakaladığını göster
  const [lib, setLib] = useState([]);
  useEffect(() => { if (Object.keys(store.state.baglam || {}).length) loadLibrary().then(setLib).catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const bookName = (src) => { const b = lib.find((x) => x.id === src); return b ? (lang === "en" ? b.ad : b.tr) : ""; };
  const { state, gradeCard, touchStreak, bumpDaily } = store;
  const session = useMemo(() => buildVocabSession(state.srs, VOCAB, state.level || "A1"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [queue, setQueue] = useState(session.ids);
  const [pos, setPos] = useState(0);
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);
  const id = queue[pos];
  const card = VOCAB.find((v) => v.id === id);
  const firstTry = queue.indexOf(id) === pos;
  function grade(g) {
    // serbest tekrarda bilinen kartın takvimi değişmez; oturum içinde geri gelen kart bilinirse yarına yazılır
    if (firstTry) { if (!session.practice || g === "again") gradeCard(id, g, card.aka); bumpDaily("vocab"); }
    else if (g !== "again") gradeCard(id, "good", card.aka);
    touchStreak();                                   // yarıda bıraksan da bugün sayılsın
    let q = queue;
    if (g === "again" && queue.filter((x) => x === id).length < 4) {   // bilemediğin kart birkaç kart sonra yeniden sorulur
      const at = Math.min(queue.length, pos + 5);
      q = [...queue.slice(0, at), id, ...queue.slice(at)];
      setQueue(q);
    }
    if (pos + 1 < q.length) { setPos(pos + 1); setShow(false); }
    else setDone(true);
  }
  if (done || !card) {
    return (
      <>
        <ModuleBar title={pick(lang, MODULE_INFO.vocab.name, MODULE_INFO.vocab.name_en)} sub={pick(lang, MODULE_INFO.vocab.sub, MODULE_INFO.vocab.sub_en)} onBack={onBack} />
        <div className="af-substage">
          <div className="af-result">
            <div className="af-result-cap">{t(lang, "vr.doneCap")}</div>
            <Trophy size={40} className="af-result-trophy" />
            <p className="af-result-blurb">{t(lang, "vr.doneBlurb", { n: session.ids.length })}</p>
            {session.dueTotal > session.ids.length ? <p className="af-result-note">{t(lang, "vr.left", { n: session.dueTotal - session.ids.length })}</p> : null}
            <SupportEndCard store={store} />
            <button className="af-q-next af-result-go" onClick={onBack}>{t(lang, "common.backCatalog")} <ArrowRight size={16} /></button>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.vocab.name, MODULE_INFO.vocab.name_en)} sub={pick(lang, MODULE_INFO.vocab.sub, MODULE_INFO.vocab.sub_en)} onBack={onBack}
        right={<span className="af-modbar-count">{pos + 1}/{queue.length}</span>} />
      <div className="af-substage">
        {session.practice ? <div className="af-srs-mode">{t(lang, "vr.practice")}</div> : !firstTry ? <div className="af-srs-mode is-back">{t(lang, "vr.back")}</div> : null}
        <div className="af-srs">
          <div className="af-srs-lv"><span className={"lvdot " + lvCls(card.lv)}>{card.lv}</span> {card.pos}</div>
          <div className="af-srs-word">{card.w}</div>
          {!show ? (
            <button className="af-srs-reveal" onClick={() => setShow(true)}><Eye size={15} /> {t(lang, "vr.reveal")}</button>
          ) : (
            <div className="af-srs-back">
              <div className="af-srs-tr">{card.tr}</div>
              <div className="af-srs-ex">“{((state.baglam || {})[id] || {}).ex || card.ex}”</div>
              {(state.baglam || {})[id] && bookName((state.baglam || {})[id].src) ? <div className="af-srs-src"><BookOpen size={14} /> {bookName(state.baglam[id].src)}</div> : null}
              <button className="af-srs-say" onClick={() => speak(card.w, { rate: 0.9 })}><Volume2 size={16} /> {t(lang, "sz.listen")}</button>
            </div>
          )}
          {show ? (
            <div className="af-srs-grades">
              <button className="af-srs-grade is-again" onClick={() => grade("again")}>{t(lang, "vr.again")}</button>
              <button className="af-srs-grade is-good" onClick={() => grade("good")}>{t(lang, "vr.good")}</button>
              <button className="af-srs-grade is-easy" onClick={() => grade("easy")}>{t(lang, "vr.easy")}</button>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}

/* ============================================================
   WORD LIST  (dictionary-style browse of the full VOCAB pool;
   reads VOCAB live so content.json additions appear too)
============================================================ */
export function WordListRoom({ store, onBack }) {
  const lang = useLang();
  const [lv, setLv] = useState(store.state.level || "A1");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(60);

  const counts = useMemo(() => {
    const c = {};
    for (const id of LV_ORDER) c[id] = 0;
    for (const v of VOCAB) if (c[v.lv] != null) c[v.lv] += 1;
    return c;
  }, []);

  const all = useMemo(
    () => VOCAB.filter((v) => v.lv === lv).sort((a, b) => (a.w || "").localeCompare(b.w || "")),
    [lv]
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((v) =>
      (v.w || "").toLowerCase().includes(q) || (v.tr || "").toLowerCase().includes(q));
  }, [all, query]);

  function selectLv(id) { setLv(id); setLimit(60); setQuery(""); }

  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.wordlist.name, MODULE_INFO.wordlist.name_en)} sub={pick(lang, MODULE_INFO.wordlist.sub, MODULE_INFO.wordlist.sub_en)} onBack={onBack} />
      <div className="af-substage">
        <div className="af-wl-progress">{t(lang, "wl.progress", { c: srsStarted(store.state), n: VOCAB.length })}</div>
        <LevelPick value={lv} you={store.state.level} onChange={selectLv} note={(id) => counts[id] || 0} />
        <input className="af-wl-search" type="text" value={query} spellCheck={false}
          onChange={(e) => { setQuery(e.target.value); setLimit(60); }}
          placeholder={t(lang, "wl.search", { lv })} />

        {filtered.length === 0 ? (
          <div className="af-empty"><AlertTriangle size={14} /> {all.length === 0
            ? t(lang, "wl.emptyLevel", { lv })
            : t(lang, "wl.noMatch")}</div>
        ) : (
          <>
            <div className="af-wl-count">{t(lang, "wl.count", { n: filtered.length })}{query ? " " + t(lang, "wl.filtered") : ""}</div>
            <div className="af-wl-list">
              {filtered.slice(0, limit).map((v) => (
                <div key={v.id} className="af-wl-row">
                  <div className="af-wl-top">
                    <span className="af-wl-w">{v.w}</span>
                    {v.pos ? <span className="af-wl-pos">{v.pos}</span> : null}
                    <span className="af-wl-tr">{v.tr}</span>
                  </div>
                  {v.ex ? <div className="af-wl-ex">“{v.ex}”</div> : null}
                </div>
              ))}
            </div>
            {filtered.length > limit ? (
              <button className="af-wl-more" onClick={() => setLimit((n) => n + 60)}>
                {t(lang, "wl.more", { n: filtered.length - limit })}
              </button>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}

/* ============================================================
   GRAMMAR
============================================================ */
export function GrammarHub({ level, store, award, onBack }) {
  const lang = useLang();
  const [open, setOpen] = useState(null);
  const lessons = useMemo(() => {
    const f = GRAMMAR.filter((l) => !level || lvIndex(l.lv) <= lvIndex(level));
    return f.length ? f : GRAMMAR;
  }, [level]);
  if (open) return <GrammarLesson lesson={open} store={store} award={award} onBack={() => setOpen(null)} />;
  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.grammar.name, MODULE_INFO.grammar.name_en)} sub={level ? t(lang, "gr.subLevel", { lv: level }) : t(lang, "gr.subAll")} onBack={onBack} />
      <div className="af-substage">
        <RowList>
          {lessons.map((l) => <Row key={l.id} lv={l.lv} name={l.title} sub={t(lang, "gr.nEx", { n: l.items.length })} done={!!store.state.done["grammar:" + l.id]} onClick={() => setOpen(l)} />)}
        </RowList>
      </div>
    </>
  );
}
function GrammarLesson({ lesson, store, award, onBack, startAt }) {
  const lang = useLang();
  const [stage, setStage] = useState(startAt || "read"); // read -> practice -> done
  const [score, setScore] = useState(0);
  return (
    <>
      <ModuleBar title={lesson.title} sub={t(lang, "gr.sub", { lv: lesson.lv })} onBack={onBack} />
      <div className="af-substage">
        {stage === "read" ? (
          <div className="af-lesson">
            <div className="af-lesson-exp">{pick(lang, lesson.exp, lesson.exp_en)}</div>
            <button className="af-q-next" onClick={() => setStage("practice")}>{t(lang, "gr.toPractice")} <ArrowRight size={15} /></button>
          </div>
        ) : stage === "practice" ? (
          <MCQRunner items={lesson.items} award={award} store={store} points={15} statKey="Gramer" miss={(i) => { const q = lesson.items[i]; return { k: "gr:" + lesson.id + ":" + i, q: q.q, o: q.opts, a: q.ans, e: q.tr || "", en: q.en || "", s: "grammar" }; }}
            onAnswer={(c) => store.recordTopic && store.recordTopic(lesson.id, c)}
            onFinish={(ok) => { setScore(ok); store.markDone("grammar:" + lesson.id); store.touchStreak(); store.bumpDaily("grammar"); setStage("done"); }} />
        ) : (
          <div className="af-result">
            <div className="af-result-cap">{t(lang, "gr.doneCap")}</div>
            <div className="af-result-lv">{score}/{lesson.items.length}</div>
            <p className="af-result-blurb">{t(lang, "gr.doneBlurb", { t: lesson.title })}</p>
            <SupportEndCard store={store} />
            <button className="af-q-next af-result-go" onClick={onBack}>{t(lang, "gr.others")} <ArrowRight size={16} /></button>
          </div>
        )}
      </div>
    </>
  );
}

/* ============================================================
   TOPIC LIBRARY  (grammar syllabus view + per-topic stats)
   Reuses GrammarLesson for detail + quiz; no new quiz engine.
============================================================ */
const firstSentence = (txt) => {
  const m = (txt || "").match(/^[^.!?]*[.!?]/);
  return m ? m[0] : (txt || "").slice(0, 90) + "…";
};
export function TopicLibrary({ store, award, onBack, initialTopic }) {
  const lang = useLang();
  const [open, setOpen] = useState(() => GRAMMAR.find((g) => g.id === initialTopic) || null);
  const [reading, setReading] = useState(!!initialTopic);  // detail view (full exp) before quiz
  const ts = store.state.topicStats || {};

  const groups = useMemo(() => LV_ORDER
    .map((lv) => ({ lv, items: GRAMMAR.filter((g) => g.lv === lv) }))
    .filter((g) => g.items.length), []);

  if (open && !reading) {
    return <GrammarLesson lesson={open} store={store} award={award} startAt="practice"
      onBack={() => { setOpen(null); }} />;
  }
  if (open && reading) {
    const st = ts[open.id];
    return (
      <>
        <ModuleBar title={open.title} sub={t(lang, "gr.sub", { lv: open.lv })} onBack={() => { setOpen(null); setReading(false); }} />
        <div className="af-substage">
          <div className="af-lesson">
            <div className="af-lesson-exp">{pick(lang, open.exp, open.exp_en)}</div>
            <div className="af-tp-meta">
              <span className={"lvdot " + lvCls(open.lv)}>{open.lv}</span>
              <span>{t(lang, "gr.nEx", { n: open.items.length })}</span>
              <span className={st && st.seen ? "af-tp-accv" : ""}>
                {st && st.seen ? t(lang, "tp.acc", { p: Math.round((st.correct / st.seen) * 100) }) : t(lang, "tp.noData")}
              </span>
            </div>
            <button className="af-q-next" onClick={() => setReading(false)}>{t(lang, "tp.solve")} <ArrowRight size={15} /></button>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.topics.name, MODULE_INFO.topics.name_en)}
        sub={pick(lang, MODULE_INFO.topics.sub, MODULE_INFO.topics.sub_en)} onBack={onBack} />
      <div className="af-substage">
        {groups.map((g) => (
          <div key={g.lv} className="af-tp-section">
            <div className="af-tp-head">
              <span className="af-tp-lv">{g.lv}</span>
              <span className="af-tp-label">{pick(lang, levelMeta(g.lv).label, levelMeta(g.lv).label_en)}</span>
            </div>
            <RowList>
              {g.items.map((l) => {
                const st = ts[l.id], pct = st && st.seen ? Math.round((st.correct / st.seen) * 100) : null;
                return <Row key={l.id} lv={l.lv} name={l.title} pct={pct}
                  sub={t(lang, "gr.nEx", { n: l.items.length }) + ", " + (pct != null ? t(lang, "tp.acc", { p: pct }) : t(lang, "tp.noData"))}
                  onClick={() => { setOpen(l); setReading(true); }} />;
              })}
            </RowList>
          </div>
        ))}
      </div>
    </>
  );
}

/* ============================================================
   LISTENING  (browser TTS)
============================================================ */
function renderScript(script) {
  const parts = script.split(" — ");
  // treat as a dialogue only with real back-and-forth (>=3 turns), so a monologue
  // that merely contains a dash stays a normal transcript
  if (parts.length >= 3) {
    return (
      <div className="af-dialogue">
        {parts.map((t, idx) => (
          <div key={idx} className={"af-dline " + (idx % 2 ? "af-dline-b" : "af-dline-a")}>{t.trim()}</div>
        ))}
      </div>
    );
  }
  return <div className="af-transcript">{script}</div>;
}

export function ListeningRoom({ level, store, award, onBack }) {
  const lang = useLang();
  const [open, setOpen] = useState(null);
  const items = useMemo(() => {
    const f = LISTENING.filter((l) => !level || lvIndex(l.lv) <= lvIndex(level));
    return f.length ? f : LISTENING;
  }, [level]);
  if (open) return <ListeningItem item={open} store={store} award={award} onBack={() => setOpen(null)} />;
  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.listening.name, MODULE_INFO.listening.name_en)} sub={pick(lang, MODULE_INFO.listening.sub, MODULE_INFO.listening.sub_en)} onBack={onBack} />
      <div className="af-substage">
        {!speechSupported() ? <div className="af-empty"><AlertTriangle size={14} /> {t(lang, "li.noTTS")}</div> : null}
        <RowList>
          {items.map((l) => <Row key={l.id} en lv={l.lv} name={l.title} sub={t(lang, "common.nQuestions", { n: l.items.length }) + ", " + (l.accent === "en-GB" ? t(lang, "li.accentUK") : t(lang, "li.accentUS"))} done={!!store.state.done["listening:" + l.id]} onClick={() => setOpen(l)} />)}
        </RowList>
      </div>
    </>
  );
}
function ListeningItem({ item, store, award, onBack }) {
  const lang = useLang();
  const [playing, setPlaying] = useState(false);
  const [showT, setShowT] = useState(false);
  const [phase, setPhase] = useState("listen"); // listen -> quiz -> done
  const [score, setScore] = useState(0);
  const [notes, setNotes] = useState("");
  const soundOn = store.state.settings.sound;
  useEffect(() => () => stopSpeak(), []);
  function play() {
    if (!soundOn) { setShowT(true); return; }
    setPlaying(true);
    speak(item.script, { lang: item.accent, rate: store.state.settings.rate, onend: () => setPlaying(false) });
  }
  return (
    <>
      <ModuleBar title={item.title} sub={t(lang, "li.sub", { lv: item.lv })} onBack={onBack} />
      <div className="af-substage">
        {phase !== "done" ? (
          <div className="af-play">
            <div className="af-play-row">
              <button className="af-play-btn" onClick={playing ? () => { stopSpeak(); setPlaying(false); } : play}>
                {playing ? <Pause size={22} /> : <Play size={22} />}
              </button>
              <div className="af-play-info">
                <div className="af-play-title"><Volume2 size={14} /> {playing ? t(lang, "li.playing") : t(lang, "li.play")}</div>
                <div className="af-play-sub">{t(lang, "li.replay")}</div>
              </div>
            </div>
            <button className="af-transcript-toggle" onClick={() => setShowT((v) => !v)}>
              {showT ? <><EyeOff size={13} /> {t(lang, "li.hideT")}</> : <><Eye size={13} /> {t(lang, "li.showT")}</>}
            </button>
            {showT ? renderScript(item.script) : null}
          </div>
        ) : null}

        {phase !== "done" ? (
          <textarea className="af-notes" value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder={t(lang, "li.notes")} />
        ) : null}

        {phase === "listen" ? (
          <button className="af-q-next af-listen-go" onClick={() => setPhase("quiz")}>{t(lang, "common.toQuestions")} <ArrowRight size={15} /></button>
        ) : phase === "quiz" ? (
          <MCQRunner items={item.items} award={award} store={store} points={18} statKey="Dinleme"
            onFinish={(ok) => { setScore(ok); store.markDone("listening:" + item.id); store.touchStreak(); store.bumpDaily("listening"); setPhase("done"); }} />
        ) : (
          <div className="af-result">
            <div className="af-result-cap">{t(lang, "li.doneCap")}</div>
            <div className="af-result-lv">{score}/{item.items.length}</div>
            <p className="af-result-blurb">{t(lang, "li.doneBlurb")}</p>
            <SupportEndCard store={store} />
            <button className="af-q-next af-result-go" onClick={onBack}>{t(lang, "li.others")} <ArrowRight size={16} /></button>
          </div>
        )}
      </div>
    </>
  );
}

/* ============================================================
   WRITING  (prompt + rubric + self-check; no AI scoring yet)
============================================================ */
export function WritingStudio({ level, store, award, onBack }) {
  const lang = useLang();
  const [open, setOpen] = useState(null);
  const items = useMemo(() => {
    const f = WRITING.filter((w) => !level || lvIndex(w.lv) <= lvIndex(level) + 1);
    return f.length ? f : WRITING;
  }, [level]);
  if (open) return <WritingItem item={open} store={store} award={award} onBack={() => setOpen(null)} />;
  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.writing.name, MODULE_INFO.writing.name_en)} sub={pick(lang, MODULE_INFO.writing.sub, MODULE_INFO.writing.sub_en)} onBack={onBack} />
      <div className="af-substage">
        <RowList>
          {items.map((w) => <Row key={w.id} lv={w.lv} name={pick(lang, w.type, w.type_en)} sub={w.exam.map((x) => (x === "GENEL" ? fieldLabel(lang, "genel") : x)).join(", ") + ", " + t(lang, "wr.minWords", { n: w.minWords })} done={!!store.state.done["writing:" + w.id]} onClick={() => setOpen(w)} />)}
        </RowList>
      </div>
    </>
  );
}
function WritingItem({ item, store, award, onBack }) {
  const lang = useLang();
  const [text, setText] = useState("");
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const enough = words >= item.minWords;
  const [submitted, setSubmitted] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [aiOut, setAiOut] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiErr, setAiErr] = useState(null);
  const apiKey = store.state.settings.apiKey;

  function submit() {
    if (!enough || submitted) return;
    setSubmitted(true);
    store.markDone("writing:" + item.id);
    store.touchStreak();
    store.bumpDaily("writing");
    award(40, true);
  }
  function runAnalysis() { setAnalysis(analyzeWriting(text, item, lang)); }
  async function runAI() {
    if (!apiKey || aiLoading || words < 5) return;
    setAiErr(null); setAiOut(null); setAiLoading(true);
    try {
      const out = await scoreWithAI({ text, item, apiKey, lang });
      setAiOut(out);
    } catch (e) {
      setAiErr(e.message || t(lang, "ti.evalFail"));
    } finally { setAiLoading(false); }
  }

  return (
    <>
      <ModuleBar title={pick(lang, item.type, item.type_en)} sub={t(lang, "wr.sub", { lv: item.lv })} onBack={onBack} />
      <div className="af-substage af-write">
        <div className="af-write-prompt"><span className="af-write-cap">{t(lang, "wr.task")}</span> {item.prompt}</div>
        <div className="af-write-tips"><Lightbulb size={13} /> {pick(lang, item.tips, item.tips_en)}</div>
        <div className="af-write-struct"><span className="af-write-cap">{t(lang, "wr.skeleton")}</span> {pick(lang, item.structure, item.structure_en)}</div>
        <textarea className="af-write-area" value={text} onChange={(e) => setText(e.target.value)}
          placeholder={t(lang, "wr.placeholder")} />
        <div className="af-write-meta">
          <span className={enough ? "is-ok" : ""}>{t(lang, "wr.wordCount", { w: words, n: item.minWords })}</span>
          {!submitted ? (
            <button className="af-q-next" disabled={!enough} onClick={submit}>
              {enough ? <>{t(lang, "wr.completed")} <Check size={15} /></> : t(lang, "wr.writeMore")}
            </button>
          ) : <span className="af-write-done"><Check size={15} /> {t(lang, "wr.done")}</span>}
        </div>

        <div className="af-score-row">
          <button className="af-score-btn" disabled={words < 5} onClick={runAnalysis}>
            <Gauge size={15} /> {t(lang, "wr.autoAnalysis")}
          </button>
          {apiKey ? (
            <button className="af-score-btn is-ai" disabled={words < 5 || aiLoading} onClick={runAI}>
              <Sparkles size={15} /> {aiLoading ? t(lang, "common.evaluating") : t(lang, "wr.aiEvaluate")}
            </button>
          ) : null}
        </div>

        {analysis ? (
          <div className="af-analysis">
            <div className="af-analysis-head">
              <span className="af-band">~{analysis.band}</span>
              <span className="af-band-cap">{t(lang, "wr.bandCap")}</span>
            </div>
            <div className="af-analysis-grid">
              <span>{t(lang, "wr.words", { n: analysis.wc })}</span>
              <span>{t(lang, "wr.sentences", { n: analysis.sc })}</span>
              <span>{t(lang, "wr.paras", { n: analysis.pc })}</span>
              <span>{t(lang, "wr.avg", { n: analysis.avgLen })}</span>
              <span>{t(lang, "wr.linkers", { n: analysis.linkersUsed.length })}</span>
            </div>
            <ul className="af-analysis-notes">
              {analysis.notes.map((n, i) => <li key={i}>{n}</li>)}
            </ul>
          </div>
        ) : null}

        {aiErr ? (
          <div className="af-ai-err"><AlertTriangle size={14} /> {aiErr}
            <div className="af-ai-err-hint">{t(lang, "wr.aiErrHint")}</div>
          </div>
        ) : null}
        {aiOut ? <div className="af-ai-out">{aiOut}</div> : null}

        {!apiKey ? (
          <div className="af-write-note">{t(lang, "wr.note")}</div>
        ) : null}
      </div>
    </>
  );
}


/* ============================================================
   ARTICLES  (simple reading: passage + MCQs)
============================================================ */
export function ArticleRoom({ level, store, award, onBack, exam, field }) {
  const lang = useLang();
  const [open, setOpen] = useState(null);
  const items = useMemo(() => {
    let f = ARTICLES.filter((a) => !level || lvIndex(a.lv) <= lvIndex(level));
    f = byField(f, exam, field);
    return f.length ? f : ARTICLES;
  }, [level, exam, field]);
  if (open) return <ArticleItem item={open} store={store} award={award} onBack={() => setOpen(null)} />;
  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.articles.name, MODULE_INFO.articles.name_en)} sub={pick(lang, MODULE_INFO.articles.sub, MODULE_INFO.articles.sub_en)} onBack={onBack} />
      <div className="af-substage">
        {ARTICLES.length === 0 ? (
          <div className="af-empty"><AlertTriangle size={14} /> {t(lang, "ar.empty")}</div>
        ) : null}
        <RowList>
          {items.map((a) => <Row key={a.id} en lv={a.lv} name={a.title} sub={t(lang, "common.nQuestions", { n: a.items.length })} done={!!store.state.done["article:" + a.id]} onClick={() => setOpen(a)} />)}
        </RowList>
      </div>
    </>
  );
}
function ArticleItem({ item, store, award, onBack }) {
  const lang = useLang();
  const [phase, setPhase] = useState("read"); // read -> quiz -> done
  const [score, setScore] = useState(0);
  const paras = item.body.split(/\n\s*\n/);
  return (
    <>
      <ModuleBar title={item.title} sub={t(lang, "ar.sub", { lv: item.lv })} onBack={onBack} />
      <div className="af-substage">
        {phase === "read" ? (
          <div className="af-article">
            {paras.map((para, idx) => <p key={idx} className="af-article-p">{para}</p>)}
            <button className="af-q-next" onClick={() => setPhase("quiz")}>{t(lang, "common.toQuestions")} <ArrowRight size={15} /></button>
          </div>
        ) : phase === "quiz" ? (
          <MCQRunner items={item.items} award={award} store={store} points={16} statKey="Okuma"
            onFinish={(ok) => { setScore(ok); store.markDone("article:" + item.id); store.touchStreak(); setPhase("done"); }} />
        ) : (
          <div className="af-result">
            <div className="af-result-cap">{t(lang, "ar.doneCap")}</div>
            <div className="af-result-lv">{score}/{item.items.length}</div>
            <p className="af-result-blurb">{t(lang, "ar.doneBlurb")}</p>
            <SupportEndCard store={store} />
            <button className="af-q-next af-result-go" onClick={onBack}>{t(lang, "ar.others")} <ArrowRight size={16} /></button>
          </div>
        )}
      </div>
    </>
  );
}


/* seviye + YÖKDİL alanı süzgeci (boş kalırsa tüm havuz) */
function poolFor(all, level, exam, field) {
  const f = byField(all.filter((x) => !level || lvIndex(x.lv) <= lvIndex(level)), exam, field);
  return f.length ? f : all;
}

/* ============================================================
   CLOZE + ACLOZE  (paragraf + numaralı boşluklar)
   kind="cloze" kelime boşlukları · kind="acloze" bütün gramer yapıları
============================================================ */
export const CLOZE_KIND = {
  cloze: { src: CLOZE, stat: "Boşluk Doldurma" },
  acloze: { src: ACLOZE, stat: "Yapı Boşlukları" },
};
// paragrafı çiz: çözülen boşluklar dolu, sıradaki boşluk vurgulu
export function ClozePassage({ item, at, reveal = true }) {
  const parts = item.text.split(/\((\d+)\)\s*_{2,}/);
  return (
    <div className="af-cloze-ref">
      <p className="af-cloze-p">
        {parts.map((seg, i) => {
          if (i % 2 === 0) return <span key={i}>{seg}</span>;
          const n = +seg, k = item.blanks.findIndex((b) => b.n === n), b = item.blanks[k];
          if (b && k < at && reveal) return <b key={i} className="af-cz-done">{b.opts[b.ans]}</b>;
          return <span key={i} className={"af-cz-gap" + (k === at ? " is-now" : "")}>({n}) ____</span>;
        })}
      </p>
    </div>
  );
}
export function ClozeRoom({ kind = "cloze", level, store, award, onBack, exam, field }) {
  const lang = useLang();
  const { src } = CLOZE_KIND[kind];
  const info = MODULE_INFO[kind];
  const [open, setOpen] = useState(null);
  const items = useMemo(() => poolFor(src, level, exam, field), [src, level, exam, field]);
  if (open) return <ClozeItem kind={kind} item={open} store={store} award={award} onBack={() => setOpen(null)} />;
  return (
    <>
      <ModuleBar title={pick(lang, info.name, info.name_en)} sub={pick(lang, info.sub, info.sub_en)} onBack={onBack} />
      <div className="af-substage">
        {src.length === 0 ? (
          <div className="af-empty"><AlertTriangle size={14} /> {t(lang, "cl.empty")}</div>
        ) : null}
        <RowList>
          {items.map((c) => <Row key={c.id} en lv={c.lv} name={c.title} sub={t(lang, "cl.nBlanks", { n: c.blanks.length })} done={!!store.state.done[kind + ":" + c.id]} onClick={() => setOpen(c)} />)}
        </RowList>
      </div>
    </>
  );
}
function ClozeItem({ kind, item, store, award, onBack }) {
  const lang = useLang();
  const [phase, setPhase] = useState("read"); // read -> quiz -> done
  const [score, setScore] = useState(0);
  const quizItems = useMemo(
    () => item.blanks.map((b) => ({
      q: t(lang, "cl.q", { n: b.n }),
      opts: b.opts, ans: b.ans, tr: b.tr, en: b.en,
    })),
    [item, lang]
  );
  return (
    <>
      <ModuleBar title={item.title} sub={t(lang, "cl.sub", { lv: item.lv })} onBack={onBack} />
      <div className="af-substage">
        {phase === "read" ? (
          <div className="af-cloze">
            <p className="af-cloze-hint">{t(lang, "cl.hint")}</p>
            <ClozePassage item={item} at={-1} />
            <button className="af-q-next" onClick={() => setPhase("quiz")}>{t(lang, "cl.toBlanks")} <ArrowRight size={15} /></button>
          </div>
        ) : phase === "quiz" ? (
          <MCQRunner items={quizItems} award={award} store={store} points={kind === "acloze" ? 20 : 16} statKey={CLOZE_KIND[kind].stat} miss={(i) => ({ k: kind + ":" + item.id + ":" + i, ref: [kind, item.id, i], s: kind })}
            header={(i, checked) => <ClozePassage item={item} at={checked ? i + 1 : i} />}
            onFinish={(ok) => { setScore(ok); store.markDone(kind + ":" + item.id); store.touchStreak(); setPhase("done"); }} />
        ) : (
          <div className="af-result">
            <div className="af-result-cap">{t(lang, "cl.doneCap")}</div>
            <div className="af-result-lv">{score}/{item.blanks.length}</div>
            <p className="af-result-blurb">{t(lang, "cl.doneBlurb")}</p>
            <SupportEndCard store={store} />
            <button className="af-q-next af-result-go" onClick={onBack}>{t(lang, "ar.others")} <ArrowRight size={16} /></button>
          </div>
        )}
      </div>
    </>
  );
}

/* ============================================================
   YDS DESTELERİ — her soru tek MCQ. Aynı "soru kartı" hem modülde
   hem Deneme Sınavı'nda kullanılır (QUIZ[tip].card).
============================================================ */
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
const sentenceCard = (o, lang) => ({
  q: (
    <div className="af-oddout">
      {o.sentences.map((s, i) => (
        <p key={i} className="af-oddout-s"><span className="af-oddout-n">{ROMAN[i]}</span>{s}</p>
      ))}
    </div>
  ),
  opts: o.sentences.map((_, i) => t(lang, "oo.sentence", { r: ROMAN[i] })), ans: o.ans, tr: o.tr, en: o.en,
});
export const QUIZ = {
  restate: { src: RESTATE, stat: "Anlamca En Yakın Cümle", icon: Replace, s: "rs", card: (r) => ({ q: r.stem, opts: r.opts, ans: r.ans, tr: r.tr, en: r.en }) },
  oddout: { src: ODDOUT, stat: "Akışı Bozan Cümle", icon: Filter, s: "oo", card: sentenceCard },
  oddxray: { src: ODDXRAY, stat: "Akışı Bozan X-Ray", icon: ScanSearch, s: "ox", card: sentenceCard },
  dialogue: { src: DIALOGUE, stat: "Diyalog Tamamlama", icon: MessageSquare, s: "dl", card: (d) => ({
    q: (
      <div className="af-dialogue">
        {d.lines.map((ln, i) => (
          <p key={i} className={"af-dlg-line" + (i === d.blankIndex ? " is-blank" : "")}>
            <span className="af-dlg-sp">{ln.sp}:</span>
            <span className="af-dlg-t">{i === d.blankIndex ? "____" : ln.t}</span>
          </p>
        ))}
      </div>
    ), opts: d.opts, ans: d.ans, tr: d.tr, en: d.en }) },
  paracomp: { src: PARACOMP, stat: "Paragraf Tamamlama", icon: AlignLeft, s: "pcm", card: (p) => ({
    q: (
      <p className="af-paracomp-p">
        {p.text.split("----").flatMap((seg, i) => i === 0
          ? [<span key={"s" + i}>{seg}</span>]
          : [<span key={"g" + i} className="af-paracomp-gap"> ____ </span>, <span key={"s" + i}>{seg}</span>])}
      </p>
    ), opts: p.opts, ans: p.ans, tr: p.tr, en: p.en }) },
  translate: { src: TRANSLATE, stat: "Çeviri", icon: LanguagesIcon, s: "tl", card: (x, lang) => ({
    q: (
      <div className="af-translate">
        <div className="af-tr-dir">{x.dir === "tr2en" ? t(lang, "tl.tr2en") : t(lang, "tl.en2tr")}</div>
        <div className="af-tr-source">{x.source}</div>
      </div>
    ), opts: x.opts, ans: x.ans, tr: x.tr, en: x.en }) },
};
const DECK_N = 10;
/* 10 soruluk oturumlar: önce çözülmemişler gelir, her doğru ANINDA kaydedilir,
   yanlış yapılan soru havuzda kalıp geri gelir. Yarıda çıkmak ilerlemeyi silmez. */
export function DeckRoom({ kind, level, store, award, onBack, exam, field }) {
  const lang = useLang();
  const { src, stat, icon: Icon, s: key, card } = QUIZ[kind];
  const info = MODULE_INFO[kind];
  const items = useMemo(() => poolFor(src, level, exam, field), [src, level, exam, field]);
  const isDone = (x) => !!store.state.done[kind + ":" + x.id];
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState("quiz"); // quiz -> done
  const [score, setScore] = useState(0);
  const set = useMemo(() => pickSession(items, isDone, DECK_N), [items, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const quizItems = useMemo(() => set.map((x) => card(x, lang)), [set, card, lang]);
  const solved = items.filter(isDone).length;
  return (
    <>
      <ModuleBar title={pick(lang, info.name, info.name_en)} sub={pick(lang, info.sub, info.sub_en)} onBack={onBack}
        right={items.length ? <span className="af-modbar-count" title={t(lang, "deck.poolTitle")}>{solved}/{items.length}</span> : null} />
      <div className="af-substage">
        {items.length === 0 ? (
          <div className="af-empty"><AlertTriangle size={14} /> {t(lang, "deck.empty")}</div>
        ) : phase === "quiz" ? (
          <MCQRunner key={round} items={quizItems} award={award} store={store} points={kind === "oddxray" ? 20 : 16} statKey={stat} miss={(i) => ({ k: kind + ":" + set[i].id, ref: [kind, set[i].id], s: kind })}
            footer={<div className="af-restate-hint"><Icon size={13} /> {t(lang, key + ".hint")}</div>}
            onAnswer={(ok, i) => { if (ok) store.markDone(kind + ":" + set[i].id); }}
            onFinish={(ok) => { setScore(ok); store.touchStreak(); setPhase("done"); }} />
        ) : (
          <div className="af-result">
            <div className="af-result-cap">{t(lang, key + ".doneCap")}</div>
            <div className="af-result-lv">{score}/{set.length}</div>
            <p className="af-result-blurb">{solved >= items.length ? t(lang, "deck.allDone", { n: items.length }) : t(lang, "deck.left", { n: items.length - solved })}</p>
            <SupportEndCard store={store} />
            <div className="af-result-row">
              <button className="af-q-next" onClick={() => { setRound((r) => r + 1); setPhase("quiz"); }}>{t(lang, "deck.more", { n: Math.min(DECK_N, items.length) })} <ArrowRight size={16} /></button>
              <button className="af-ghost" onClick={onBack}>{t(lang, "common.backCatalog")}</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/* ============================================================
   BAĞLAÇ SAVAŞLARI — 10 yarım cümle, 90 saniye, tek dokunuş.
============================================================ */
const WAR_N = 10, WAR_SEC = 90;
export function ConnectorRoom({ level, store, award, onBack }) {
  const lang = useLang();
  const info = MODULE_INFO.connector;
  const items = useMemo(() => poolFor(CONNECTOR, level), [level]);
  const isDone = (x) => !!store.state.done["connector:" + x.id];
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState("ready"); // ready -> play -> done
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [log, setLog] = useState([]);
  const [used, setUsed] = useState(0);
  const left = useTimer(WAR_SEC, phase === "play");
  const nextRef = useRef(null);
  // şıklar her turda yer değiştirir: ezberlenen harf değil, mantık olsun
  const set = useMemo(() => pickSession(items, isDone, WAR_N).map((x) => {
    const order = shuffle(x.opts.map((_, k) => k));
    return { ...x, opts: order.map((k) => x.opts[k]), ans: order.indexOf(x.ans) };
  }), [items, round]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(nextRef.current), []);
  function finish() { clearTimeout(nextRef.current); setUsed(WAR_SEC - left); store.touchStreak(); setPhase("done"); }
  useEffect(() => { if (phase === "play" && left === 0) finish(); }, [phase, left]); // eslint-disable-line react-hooks/exhaustive-deps
  function start() { setRound((r) => r + 1); setI(0); setPicked(null); setLog([]); setPhase("play"); }
  function choose(k) {
    if (picked !== null) return;
    const x = set[i], ok = k === x.ans;
    setPicked(k); setLog((l) => [...l, { id: x.id, k }]);
    award(12, ok); store.recordStat("Bağlaç", ok);
    if (ok) store.markDone("connector:" + x.id);
    nextRef.current = setTimeout(() => { if (i + 1 < set.length) { setI(i + 1); setPicked(null); } else finish(); }, ok ? 650 : 1700);
  }
  const bar = <ModuleBar title={pick(lang, info.name, info.name_en)} sub={pick(lang, info.sub, info.sub_en)} onBack={onBack}
    right={phase === "play" ? <span className={"af-ti-clock" + (left <= 15 ? " is-up" : "")}><Timer size={14} /> {mmss(left)}</span> : null} />;
  if (phase === "ready") return (
    <>{bar}
      <div className="af-substage"><div className="af-result">
        <Swords size={34} className="af-result-trophy" />
        <h2 className="af-war-title">{t(lang, "cw.title")}</h2>
        <p className="af-result-blurb">{t(lang, "cw.lede", { n: Math.min(WAR_N, items.length), s: WAR_SEC })}</p>
        <button className="af-q-next af-result-go" onClick={start}><Play size={16} /> {t(lang, "cw.start")}</button>
      </div></div>
    </>
  );
  if (phase === "play") {
    const x = set[i], shown = picked !== null ? x.opts[x.ans] : null;
    return (
      <>{bar}
        <div className="af-substage af-war">
          <div className="af-war-bar"><i style={{ width: (left / WAR_SEC) * 100 + "%" }} className={left <= 15 ? "is-low" : ""} /></div>
          <div className="af-q-prog">{t(lang, "common.question", { i: i + 1, n: set.length })}</div>
          <p className="af-war-s" aria-live="polite">
            {x.left} <span className={"af-war-gap" + (picked === null ? "" : picked === x.ans ? " is-ok" : " is-no")}>{shown || "\u2003\u2003\u2003\u2003"}</span>{x.right.startsWith(",") ? "" : " "}{x.right}
          </p>
          <div className="af-war-opts">
            {x.opts.map((o, k) => (
              <button key={k} disabled={picked !== null} onClick={() => choose(k)}
                className={"af-war-opt" + (picked === null ? "" : k === x.ans ? " is-ok" : k === picked ? " is-no" : " is-dim")}>{o}</button>
            ))}
          </div>
        </div>
      </>
    );
  }
  const right = log.filter((r) => set.find((x) => x.id === r.id).ans === r.k).length;
  return (
    <>{bar}
      <div className="af-substage">
        <div className="af-result">
          <div className="af-result-cap">{log.length < set.length ? t(lang, "cw.timeUp") : t(lang, "cw.doneCap", { s: used })}</div>
          <div className="af-result-lv">{right}/{set.length}</div>
          <SupportEndCard store={store} />
          <div className="af-result-row">
            <button className="af-q-next" onClick={start}>{t(lang, "cw.again")} <RotateCcw size={15} /></button>
            <button className="af-ghost" onClick={onBack}>{t(lang, "common.backCatalog")}</button>
          </div>
        </div>
        <div className="af-war-review">
          {set.map((x) => {
            const r = log.find((l) => l.id === x.id), ok = r && r.k === x.ans;
            return (
              <div key={x.id} className={"af-war-rev " + (ok ? "is-ok" : "is-no")}>
                <p className="af-war-rev-s">{x.left} <b>{x.opts[x.ans]}</b>{x.right.startsWith(",") ? "" : " "}{x.right}</p>
                <p className="af-war-rev-x">{!r ? t(lang, "mk.blank") + " · " : !ok ? <s>{x.opts[r.k]}</s> : null}{!ok && r ? " · " : ""}{exTr(lang, x)}</p>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

/* ============================================================
   TOEFL INTEGRATED  (multi-stage simulator)
   read (3:00) -> listen (lecture TTS) -> respond (write/speak)
   -> AI 0-30 score (reuses speak / scoreWithAI / analyzeWriting).
============================================================ */
// yumuşak geri sayım. Duvar saatine bakar: sekme arkaya atılsa ya da telefon kilitlense de süre akar.
export function useTimer(totalSec, running) {
  const [left, setLeft] = useState(totalSec);
  useEffect(() => {
    setLeft(totalSec);
    if (!running) return;
    const end = Date.now() + totalSec * 1000;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    const id = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [totalSec, running]);
  return left;
}
export const mmss = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
function extractScore(txt, scale = 30) {
  if (!txt) return null;
  let m = txt.match(new RegExp("(\\d{1,2})\\s*/\\s*" + scale));
  if (m) return Math.min(scale, parseInt(m[1], 10));
  m = txt.match(/puan[^0-9]{0,12}(\d{1,2})/i);
  if (m) return Math.min(scale, parseInt(m[1], 10));
  return null;
}

export function ToeflIntegratedRoom({ level, store, award, onBack }) {
  const lang = useLang();
  const [open, setOpen] = useState(null);
  const items = useMemo(() => {
    const f = TOEFL_INTEGRATED.filter((x) => !level || lvIndex(x.lv) <= lvIndex(level));
    return f.length ? f : TOEFL_INTEGRATED;
  }, [level]);
  if (open) return <ToeflIntegratedItem item={open} store={store} award={award} onBack={() => setOpen(null)} />;
  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.toeflint.name, MODULE_INFO.toeflint.name_en)} sub={pick(lang, MODULE_INFO.toeflint.sub, MODULE_INFO.toeflint.sub_en)} onBack={onBack} />
      <div className="af-substage">
        {TOEFL_INTEGRATED.length === 0 ? (
          <div className="af-empty"><AlertTriangle size={14} /> {t(lang, "ti.empty")}</div>
        ) : null}
        <RowList>
          {items.map((x) => <Row key={x.id} en lv={x.lv} name={x.reading.title} sub={x.type === "speaking" ? t(lang, "ti.speaking") : t(lang, "ti.writing")} done={!!store.state.done["toeflint:" + x.id]} onClick={() => setOpen(x)} />)}
        </RowList>
      </div>
    </>
  );
}

function ToeflIntegratedItem({ item, store, award, onBack }) {
  const lang = useLang();
  const isSpeaking = item.type === "speaking";
  const [phase, setPhase] = useState("read");      // read -> listen -> respond -> done
  const [spk, setSpk] = useState("idle");          // speaking sub-stage: idle -> prep -> speak -> transcript
  const [playing, setPlaying] = useState(false);
  const [showLec, setShowLec] = useState(false);   // fallback reveal of lecture text
  const [notes, setNotes] = useState("");
  const [text, setText] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [err, setErr] = useState(null);
  const [result, setResult] = useState(null);
  const soundOn = store.state.settings.sound;
  const apiKey = store.state.settings.apiKey;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  useEffect(() => () => stopSpeak(), []);

  // soft countdowns per stage
  const readLeft = useTimer(180, phase === "read");
  const writeLeft = useTimer(20 * 60, phase === "respond" && !isSpeaking);
  const prepLeft = useTimer(item.prep || 20, phase === "respond" && isSpeaking && spk === "prep");
  const speakLeft = useTimer(item.respond || 60, phase === "respond" && isSpeaking && spk === "speak");

  // auto-advance on zero (soft): reading rolls into listening; prep -> speak -> transcript
  useEffect(() => { if (phase === "read" && readLeft === 0) { stopSpeak(); setPhase("listen"); } }, [phase, readLeft]);
  useEffect(() => { if (phase === "respond" && isSpeaking && spk === "prep" && prepLeft === 0) setSpk("speak"); }, [phase, isSpeaking, spk, prepLeft]);
  useEffect(() => { if (phase === "respond" && isSpeaking && spk === "speak" && speakLeft === 0) setSpk("transcript"); }, [phase, isSpeaking, spk, speakLeft]);

  function playLecture() {
    if (playing) { stopSpeak(); setPlaying(false); return; }
    if (!speechSupported() || !soundOn) { setShowLec(true); return; }
    setPlaying(true);
    speak(item.lecture.body, { rate: store.state.settings.rate, onend: () => setPlaying(false) });
  }
  function goRespond() { stopSpeak(); setPlaying(false); setPhase("respond"); }

  async function evaluate() {
    if (evaluating) return;
    const answer = text.trim();
    if (answer.split(/\s+/).filter(Boolean).length < 5) { setErr(t(lang, "ti.needMore")); return; }
    setEvaluating(true); setErr(null);
    const aiItem = {
      type: isSpeaking ? "TOEFL Integrated Speaking" : "TOEFL Integrated Writing",
      exam: ["TOEFL"], brief: true,
      prompt:
        item.prompt +
        "\n\n[READING PASSAGE]\n" + item.reading.body +
        "\n\n[LECTURE TRANSCRIPT]\n" + item.lecture.body +
        "\n\n[Dersin okuma pasajına karşı çıktığı noktalar]\n- " + item.keyPoints.join("\n- ") +
        (lang === "en"
          ? "\n\nEvaluation: does the response cover the lecture's three points; does it correctly relate them to the relevant claims in the reading; how are organisation and language? Write a score in the form 'Puan: X/30' at the VERY START of your reply, then give 2–3 lines of feedback in ENGLISH."
          : "\n\nDeğerlendirme: yanıt dersin üç noktasını kapsıyor mu; bunları okuma pasajındaki ilgili iddialarla doğru biçimde ilişkilendiriyor mu; organizasyon ve dil nasıl? Yanıtının EN BAŞINA 'Puan: X/30' biçiminde bir puan yaz, ardından 2–3 satır Türkçe geri bildirim ver."),
    };
    try {
      let raw, score, offline = false;
      if (apiKey) {
        raw = await scoreWithAI({ text: answer, item: aiItem, apiKey, lang });
        score = extractScore(raw);
      } else {
        offline = true;
        const a = analyzeWriting(answer, { minWords: item.minWords || 150 }, lang);
        score = Math.max(0, Math.min(30, Math.round((parseFloat(a.band) / 8) * 30)));
        raw = t(lang, "ti.offlineFeedback") + "\n• " + a.notes.join("\n• ") +
          "\n\n" + t(lang, "ti.addKey");
      }
      setResult({ score, raw, offline });
      store.markDone("toeflint:" + item.id);
      store.touchStreak();
      award(score && score > 0 ? Math.round(score) : 12, true);
      setPhase("done");
    } catch (e) {
      setErr(e.message || t(lang, "ti.evalFail"));
    } finally { setEvaluating(false); }
  }

  const readingParas = item.reading.body.split(/\n\s*\n/);
  const lectureParas = item.lecture.body.split(/\n\s*\n/);
  const stageSub = phase === "read" ? t(lang, "ti.stage1") : phase === "listen" ? t(lang, "ti.stage2") : phase === "respond" ? t(lang, "ti.stage3") : t(lang, "ti.stageDone");

  return (
    <>
      <ModuleBar title={item.reading.title} sub={stageSub} onBack={onBack} />
      <div className="af-substage af-ti">

        {phase === "read" ? (
          <>
            <div className="af-ti-bar">
              <span className="af-ti-step"><BookOpen size={14} /> {t(lang, "ti.readStep")}</span>
              <span className={"af-ti-clock" + (readLeft === 0 ? " is-up" : "")}><Timer size={14} /> {mmss(readLeft)}</span>
            </div>
            <div className="af-article">
              {readingParas.map((p, i) => <p key={i} className="af-article-p">{p}</p>)}
            </div>
            <button className="af-q-next" onClick={() => { stopSpeak(); setPhase("listen"); }}>
              {t(lang, "ti.toListening")} <ArrowRight size={15} />
            </button>
          </>
        ) : phase === "listen" ? (
          <>
            <div className="af-ti-bar">
              <span className="af-ti-step"><Headphones size={14} /> {t(lang, "ti.listenStep")}</span>
            </div>
            <div className="af-ti-note"><Lightbulb size={13} /> {t(lang, "ti.hiddenNote")}</div>
            <div className="af-play">
              <div className="af-play-row">
                <button className="af-play-btn" onClick={playLecture}>{playing ? <Pause size={22} /> : <Play size={22} />}</button>
                <div className="af-play-info">
                  <div className="af-play-title"><Volume2 size={14} /> {playing ? t(lang, "li.playing") : t(lang, "ti.play")}</div>
                  <div className="af-play-sub">{t(lang, "li.replay")}</div>
                </div>
              </div>
              {(!soundOn || !speechSupported()) ? (
                <button className="af-transcript-toggle" onClick={() => setShowLec((v) => !v)}>
                  {showLec ? <><EyeOff size={13} /> {t(lang, "ti.lecHide")}</> : <><Eye size={13} /> {t(lang, "ti.lecShow")}</>}
                </button>
              ) : null}
              {showLec ? <div className="af-ti-lecture">{lectureParas.map((p, i) => <p key={i} className="af-article-p">{p}</p>)}</div> : null}
            </div>
            <textarea className="af-notes" value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder={t(lang, "ti.notesPh")} />
            <button className="af-q-next af-listen-go" onClick={goRespond}>{t(lang, "ti.toResponse")} <ArrowRight size={15} /></button>
          </>
        ) : phase === "respond" ? (
          <>
            <div className="af-ti-bar">
              <span className="af-ti-step"><PenLine size={14} /> {t(lang, "ti.respStep")}</span>
              {!isSpeaking ? <span className={"af-ti-clock" + (writeLeft === 0 ? " is-up" : "")}><Timer size={14} /> {mmss(writeLeft)}</span> : null}
            </div>
            <div className="af-write-prompt"><span className="af-write-cap">{t(lang, "wr.task")}</span> {item.prompt}</div>

            {!isSpeaking ? (
              <>
                <div className="af-ti-readback">
                  <div className="af-ti-readback-cap"><BookOpen size={13} /> {t(lang, "ti.readback")}</div>
                  {readingParas.map((p, i) => <p key={i} className="af-ti-readback-p">{p}</p>)}
                </div>
                {writeLeft === 0 ? <div className="af-ti-note"><Timer size={13} /> {t(lang, "ti.timeUp")}</div> : null}
                <textarea className="af-write-area" value={text} onChange={(e) => setText(e.target.value)}
                  placeholder={t(lang, "ti.writePh")} />
                <div className="af-write-meta">
                  <span className={words >= (item.minWords || 150) ? "is-ok" : ""}>{t(lang, "wr.wordCount", { w: words, n: item.minWords || 150 })}</span>
                </div>
              </>
            ) : (
              <>
                {spk === "idle" ? (
                  <div className="af-ti-speak">
                    <p className="af-ti-note"><Mic size={13} /> {t(lang, "ti.speakIntro", { p: item.prep || 20, r: item.respond || 60 })}</p>
                    <button className="af-q-next" onClick={() => setSpk("prep")}>{t(lang, "ti.startPrep")} <ArrowRight size={15} /></button>
                  </div>
                ) : spk === "prep" ? (
                  <div className="af-ti-speak is-prep">
                    <div className="af-ti-bigclock"><Timer size={18} /> {t(lang, "ti.prepLabel", { t: mmss(prepLeft) })}</div>
                    <p className="af-ti-note">{t(lang, "ti.prepNote")}</p>
                    <button className="af-transcript-toggle" onClick={() => setSpk("speak")}>{t(lang, "ti.toSpeakNow")}</button>
                  </div>
                ) : spk === "speak" ? (
                  <div className="af-ti-speak is-live">
                    <div className="af-ti-bigclock is-live"><Mic size={18} /> {t(lang, "ti.speakNow", { t: mmss(speakLeft) })}</div>
                    <p className="af-ti-note">{t(lang, "ti.speakNote")}</p>
                    <button className="af-transcript-toggle" onClick={() => setSpk("transcript")}>{t(lang, "ti.endSpeak")}</button>
                  </div>
                ) : (
                  <>
                    <p className="af-ti-note"><PenLine size={13} /> {t(lang, "ti.transcriptNote")}</p>
                    <textarea className="af-write-area" value={text} onChange={(e) => setText(e.target.value)}
                      placeholder={t(lang, "ti.transcriptPh")} />
                    <div className="af-write-meta"><span className={words >= 40 ? "is-ok" : ""}>{t(lang, "common.words", { n: words })}</span></div>
                  </>
                )}
              </>
            )}

            {(!isSpeaking || spk === "transcript") ? (
              <div className="af-score-row">
                <button className="af-score-btn is-ai" disabled={evaluating || words < 5} onClick={evaluate}>
                  <Sparkles size={15} /> {evaluating ? t(lang, "common.evaluating") : t(lang, "common.evaluate")}
                </button>
                <span className="af-ti-aimode">{apiKey ? t(lang, "common.aiMode") : t(lang, "common.offlineMode")}</span>
              </div>
            ) : null}
            {err ? <div className="af-ai-err"><AlertTriangle size={14} /> {err}</div> : null}
          </>
        ) : (
          <div className="af-result">
            <div className="af-result-cap">{isSpeaking ? t(lang, "ti.speaking") : t(lang, "ti.writing")}</div>
            <div className="af-result-lv">{result && result.score != null ? result.score + "/30" : "—"}</div>
            {result && result.offline ? <div className="af-band-cap">{t(lang, "ti.offlineCap")}</div> : <div className="af-band-cap">{t(lang, "ti.aiCap")}</div>}
            <div className="af-ai-out af-ti-feedback">{result ? result.raw : ""}</div>
            <SupportEndCard store={store} />
            <button className="af-q-next af-result-go" onClick={onBack}>{t(lang, "ti.others")} <ArrowRight size={16} /></button>
          </div>
        )}
      </div>
    </>
  );
}


/* ============================================================
   MOCK EXAM  (full-screen, timed, mixed MCQ — no live feedback)
   Pulls from the existing MCQ pools; reuses af-mcq rendering.
============================================================ */
const lvOk = (lv, level) => !level || lvIndex(lv) <= lvIndex(level);
function buildMockPool(level, lang) {
  const pool = [];
  for (const { src, stat } of Object.values(CLOZE_KIND))
    src.filter((c) => lvOk(c.lv, level)).forEach((c) => c.blanks.forEach((b, k) => pool.push({
      type: stat, opts: b.opts, ans: b.ans, tr: b.tr, en: b.en,
      q: (<div className="af-mock-q"><ClozePassage item={c} at={k} reveal={false} /><p className="af-mock-ask">{t(lang, "cl.q", { n: b.n })}</p></div>),
    })));
  for (const { src, stat, card } of Object.values(QUIZ))
    src.filter((x) => lvOk(x.lv, level)).forEach((x) => pool.push({ type: stat, ...card(x, lang) }));
  GRAMMAR.filter((g) => lvOk(g.lv, level)).forEach((g) =>
    g.items.forEach((it) => pool.push({ type: "Gramer", q: it.q, opts: it.opts, ans: it.ans, tr: it.tr, en: it.en })));
  return pool;
}

export function MockRoom({ level, store, onBack }) {
  const lang = useLang();
  const [stage, setStage] = useState("setup");   // setup -> run -> done
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [i, setI] = useState(0);
  const [totalSec, setTotalSec] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const startedRef = useRef(0);
  const answersRef = useRef(answers); answersRef.current = answers;
  const finishedRef = useRef(false);
  const sessionId = useRef("m_" + Date.now());
  const left = useTimer(totalSec, stage === "run");

  const poolSize = useMemo(() => buildMockPool(level, lang).length, [level, lang]);
  const options = [10, 20, 30].filter((n) => n <= poolSize);
  if (!options.length && poolSize > 0) options.push(poolSize);

  function tryFullscreen(on) {
    try {
      if (on) { const el = document.documentElement; el.requestFullscreen && el.requestFullscreen(); }
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    } catch (e) { /* not supported — in-app full-screen container is enough */ }
  }

  function start(n) {
    const pool = shuffle(buildMockPool(level, lang)).slice(0, n);
    if (!pool.length) return;
    finishedRef.current = false;
    setQuestions(pool);
    setAnswers(new Array(pool.length).fill(null));
    setI(0);
    setTotalSec(pool.length * 75);
    startedRef.current = Date.now();
    tryFullscreen(true);
    setStage("run");
  }

  function finish() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const ans = answersRef.current;
    questions.forEach((q, idx) => {
      const isC = ans[idx] === q.ans;
      store.recordStat(q.type, isC);   // count once into Gelişim Raporu
      store.award(8, isC, 0);          // grant XP via persistence layer (no combo flash)
    });
    store.touchStreak();
    store.markDone("mock:" + sessionId.current);
    setElapsed(Math.round((Date.now() - startedRef.current) / 1000));
    tryFullscreen(false);
    setStage("done");
  }
  // soft auto-finish when the clock runs out (wall-clock guard avoids the
  // stale left===0 on the setup->run transition render)
  useEffect(() => {
    if (stage === "run" && totalSec > 0 && left === 0 &&
        Date.now() - startedRef.current >= (totalSec - 1) * 1000) finish();
  }, [stage, left, totalSec]);
  useEffect(() => () => tryFullscreen(false), []);

  function choose(idx) {
    setAnswers((a) => { const n = a.slice(); n[i] = idx; return n; });
  }
  function next() { if (i + 1 < questions.length) setI(i + 1); else finish(); }
  function quit() { tryFullscreen(false); onBack(); }

  if (stage === "setup") {
    return (
      <div className="af-mock af-mock-setup">
        <div className="af-mock-card">
          <div className="af-mock-cap"><ClipboardList size={16} /> {t(lang, "mk.cap")}</div>
          <h2 className="af-mock-title">{t(lang, "mk.title")}</h2>
          <p className="af-mock-lede">{t(lang, "mk.lede", { lv: level })}</p>
          <div className="af-mock-pick">
            <span className="af-mock-pick-cap">{t(lang, "mk.pickCap")}</span>
            <div className="af-mock-pickrow">
              {options.length ? options.map((n) => (
                <button key={n} className="af-mock-pickbtn" onClick={() => start(n)}>
                  {t(lang, "mk.pickBtn", { n, m: Math.round(n * 75 / 60) })}
                </button>
              )) : <span className="af-empty"><AlertTriangle size={14} /> {t(lang, "mk.noPool")}</span>}
            </div>
          </div>
          <button className="af-mock-exit" onClick={onBack}>{t(lang, "common.cancel")}</button>
        </div>
      </div>
    );
  }

  if (stage === "run") {
    const q = questions[i];
    const sel = answers[i];
    const last = i + 1 >= questions.length;
    return (
      <div className="af-mock af-mock-run">
        <div className="af-mock-topbar">
          <span className="af-mock-prog">{i + 1} / {questions.length}</span>
          <span className="af-mock-bar"><i style={{ width: ((i) / questions.length) * 100 + "%" }} /></span>
          <span className={"af-mock-clock" + (left <= 30 ? " is-low" : "")}><Timer size={14} /> {mmss(left)}</span>
          <button className="af-mock-quit" onClick={quit} title="çıkış"><X size={16} /></button>
        </div>
        <div className="af-mock-stage">
          <div className="af-mock-type">{qtypeLabel(lang, q.type)}</div>
          <div className="af-q-text">{q.q}</div>
          <div className="af-mcq-opts">
            {q.opts.map((o, idx) => (
              <button key={idx} className={"af-mcq-opt" + (idx === sel ? " is-sel" : "")} onClick={() => choose(idx)}>
                <span className="af-mcq-key">{String.fromCharCode(65 + idx)}</span><span>{o}</span>
              </button>
            ))}
          </div>
          <button className="af-q-next af-mock-next" disabled={sel == null} onClick={next}>
            {last ? <>{t(lang, "common.finish")} <Check size={15} /></> : <>{t(lang, "common.next")} <ArrowRight size={15} /></>}
          </button>
          {left === 0 ? <div className="af-ti-note"><Timer size={13} /> {t(lang, "mk.timeUp")}</div> : null}
        </div>
      </div>
    );
  }

  // done
  const correct = questions.reduce((acc, q, idx) => acc + (answers[idx] === q.ans ? 1 : 0), 0);
  const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0;
  const breakdown = {};
  questions.forEach((q, idx) => {
    const b = breakdown[q.type] || { c: 0, t: 0 };
    b.t += 1; if (answers[idx] === q.ans) b.c += 1;
    breakdown[q.type] = b;
  });
  return (
    <div className="af-mock af-mock-done">
      <div className="af-result">
        <div className="af-result-cap">{t(lang, "mk.doneCap")}</div>
        <div className="af-result-lv">{correct}/{questions.length}</div>
        <div className="af-band-cap">{t(lang, "mk.summary", { p: pct, e: mmss(elapsed), t: mmss(totalSec) })}</div>
      </div>
      <SupportEndCard store={store} />
      <div className="af-mock-breakdown">
        <div className="af-mock-bd-cap">{t(lang, "mk.byType")}</div>
        {Object.entries(breakdown).map(([ty, b]) => (
          <div key={ty} className="af-mock-bd-row">
            <span className="af-mock-bd-type">{qtypeLabel(lang, ty)}</span>
            <span className="af-mock-bd-score">{b.c}/{b.t}</span>
            <span className="af-task-bar"><i style={{ width: (b.t ? (b.c / b.t) * 100 : 0) + "%" }} /></span>
          </div>
        ))}
      </div>
      <div className="af-mock-review">
        <div className="af-mock-bd-cap">{t(lang, "mk.review")}</div>
        {questions.map((q, idx) => {
          const ok = answers[idx] === q.ans;
          return (
            <div key={idx} className={"af-mock-rev " + (ok ? "is-ok" : "is-no")}>
              <div className="af-mock-rev-head">
                <span className="af-mock-rev-n">{idx + 1}</span>
                <span className="af-mock-rev-type">{qtypeLabel(lang, q.type)}</span>
                {ok ? <Check size={14} className="af-mock-rev-ic is-ok" /> : <X size={14} className="af-mock-rev-ic is-no" />}
              </div>
              <div className="af-mock-rev-ans"><b>{t(lang, "mk.correctLabel")}</b> {q.opts[q.ans]}</div>
              {!ok && answers[idx] != null ? <div className="af-mock-rev-yours">{t(lang, "mk.yours", { a: q.opts[answers[idx]] })}</div> : null}
              {answers[idx] == null ? <div className="af-mock-rev-yours">{t(lang, "mk.blank")}</div> : null}
              {exTr(lang, q) ? <div className="af-q-exp"><Lightbulb size={13} /> {exTr(lang, q)}</div> : null}
            </div>
          );
        })}
      </div>
      <button className="af-q-next af-result-go" onClick={onBack}>{t(lang, "common.backCatalog")} <ArrowRight size={16} /></button>
    </div>
  );
}

/* ============================================================
   PARAPHRASE  (rewrite with a required structural transform)
   AI-scored (scoreWithAI) / offline (analyzeWriting). 0–10.
============================================================ */
export function ParaphraseRoom({ level, store, award, onBack }) {
  const lang = useLang();
  const [open, setOpen] = useState(null);
  const items = useMemo(() => {
    const f = PARAPHRASE.filter((p) => !level || lvIndex(p.lv) <= lvIndex(level));
    return f.length ? f : PARAPHRASE;
  }, [level]);
  if (open) return <ParaphraseItem item={open} store={store} award={award} onBack={() => setOpen(null)} />;
  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.paraphrase.name, MODULE_INFO.paraphrase.name_en)} sub={pick(lang, MODULE_INFO.paraphrase.sub, MODULE_INFO.paraphrase.sub_en)} onBack={onBack} />
      <div className="af-substage">
        {PARAPHRASE.length === 0 ? (
          <div className="af-empty"><AlertTriangle size={14} /> {t(lang, "pr.empty")}</div>
        ) : null}
        <RowList>
          {items.map((p) => <Row key={p.id} en lv={p.lv} name={p.source} sub={pick(lang, p.instruction, p.instruction_en)} done={!!store.state.done["paraphrase:" + p.id]} onClick={() => setOpen(p)} />)}
        </RowList>
      </div>
    </>
  );
}
function ParaphraseItem({ item, store, award, onBack }) {
  const lang = useLang();
  const [text, setText] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [err, setErr] = useState(null);
  const [result, setResult] = useState(null);
  const apiKey = store.state.settings.apiKey;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  async function evaluate() {
    if (evaluating) return;
    const answer = text.trim();
    if (answer.split(/\s+/).filter(Boolean).length < 3) { setErr(t(lang, "pr.needMore")); return; }
    setEvaluating(true); setErr(null);
    const aiItem = {
      type: "Paraphrase", exam: ["TOEFL"], brief: true,
      prompt:
        "SOURCE SENTENCE:\n" + item.source +
        "\n\nREQUIRED TRANSFORMATION:\n" + pick(lang, item.instruction, item.instruction_en) +
        (lang === "en"
          ? "\n\nEvaluate the student's rewrite on three criteria: (a) does it preserve the meaning, (b) did it perform the required structural transformation, (c) is it grammatically correct. Write 'Puan: X/10' at the VERY START, then 2–3 lines of feedback in ENGLISH, and on the last line suggest a correct rewrite after 'Sample: '."
          : "\n\nÖğrencinin yeniden yazımını şu üç ölçüte göre değerlendir: (a) anlamı koruyor mu, (b) istenen yapısal dönüşümü doğru yaptı mı, (c) dilbilgisel olarak doğru mu. Yanıtının EN BAŞINA 'Puan: X/10' yaz, ardından 2–3 satır Türkçe geri bildirim ver ve son satırda 'Örnek: ' ile doğru bir yeniden yazım öner."),
    };
    try {
      let raw, score, offline = false;
      if (apiKey) {
        raw = await scoreWithAI({ text: answer, item: aiItem, apiKey, lang });
        score = extractScore(raw, 10);
      } else {
        offline = true;
        const a = analyzeWriting(answer, { minWords: 0 }, lang);
        score = Math.max(0, Math.min(10, Math.round((parseFloat(a.band) / 8) * 10)));
        raw = t(lang, "ti.offlineFeedback") + "\n• " + a.notes.join("\n• ") +
          "\n\n" + t(lang, "ti.addKey");
      }
      setResult({ score, raw, offline });
      store.markDone("paraphrase:" + item.id);
      store.touchStreak();
      award(score && score > 0 ? Math.round(score) : 5, true);
    } catch (e) {
      setErr(e.message || t(lang, "ti.evalFail"));
    } finally { setEvaluating(false); }
  }

  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.paraphrase.name, MODULE_INFO.paraphrase.name_en)} sub={t(lang, "pr.sub", { lv: item.lv })} onBack={onBack} />
      <div className="af-substage af-write">
        <div className="af-write-prompt"><span className="af-write-cap">{t(lang, "pr.source")}</span> {item.source}</div>
        <div className="af-write-struct"><span className="af-write-cap">{t(lang, "pr.instruction")}</span> {pick(lang, item.instruction, item.instruction_en)}</div>
        {!result ? (
          <>
            <textarea className="af-write-area" value={text} onChange={(e) => setText(e.target.value)}
              placeholder={t(lang, "pr.ph")} />
            <div className="af-write-meta"><span>{t(lang, "common.words", { n: words })}</span></div>
            <div className="af-score-row">
              <button className="af-score-btn is-ai" disabled={evaluating || words < 3} onClick={evaluate}>
                <Sparkles size={15} /> {evaluating ? t(lang, "common.evaluating") : t(lang, "common.evaluate")}
              </button>
              <span className="af-ti-aimode">{apiKey ? t(lang, "common.aiMode") : t(lang, "common.offlineMode")}</span>
            </div>
            {err ? <div className="af-ai-err"><AlertTriangle size={14} /> {err}</div> : null}
          </>
        ) : (
          <div className="af-result">
            <div className="af-result-cap">{t(lang, "pr.doneCap")}</div>
            <div className="af-result-lv">{result.score != null ? result.score + "/10" : "—"}</div>
            <div className="af-band-cap">{result.offline ? t(lang, "ti.offlineCap") : t(lang, "ti.aiCap")}</div>
            <div className="af-ai-out af-ti-feedback">{result.raw}</div>
            <div className="af-pp-sample"><span className="af-write-cap">{t(lang, "pr.sample")}</span> {item.sample}</div>
            <SupportEndCard store={store} />
            <button className="af-q-next af-result-go" onClick={onBack}>{t(lang, "pr.others")} <ArrowRight size={16} /></button>
          </div>
        )}
      </div>
    </>
  );
}

/* ============================================================
   ERROR HUNT  (click-to-find hidden grammar errors)
============================================================ */
function buildEH(item) {
  const words = item.text.split(/\s+/);
  const norm = (s) => (s || "").toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, "");
  const errorOf = {};                         // wordIndex -> errorIndex
  const used = new Array(words.length).fill(false);
  (item.errors || []).forEach((err, ei) => {
    const fw = err.find.split(/\s+/).map(norm);
    for (let i = 0; i + fw.length <= words.length; i++) {
      if (used[i]) continue;
      let ok = true;
      for (let k = 0; k < fw.length; k++) {
        if (used[i + k] || norm(words[i + k]) !== fw[k]) { ok = false; break; }
      }
      if (ok) { for (let k = 0; k < fw.length; k++) { errorOf[i + k] = ei; used[i + k] = true; } break; }
    }
  });
  return { words, errorOf };
}
export function ErrorHuntRoom({ level, store, award, onBack }) {
  const lang = useLang();
  const [open, setOpen] = useState(null);
  const items = useMemo(() => {
    const f = ERRORHUNT.filter((e) => !level || lvIndex(e.lv) <= lvIndex(level));
    return f.length ? f : ERRORHUNT;
  }, [level]);
  if (open) return <ErrorHuntItem item={open} store={store} award={award} onBack={() => setOpen(null)} />;
  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.errorhunt.name, MODULE_INFO.errorhunt.name_en)} sub={pick(lang, MODULE_INFO.errorhunt.sub, MODULE_INFO.errorhunt.sub_en)} onBack={onBack} />
      <div className="af-substage">
        {ERRORHUNT.length === 0 ? (
          <div className="af-empty"><AlertTriangle size={14} /> {t(lang, "eh.empty")}</div>
        ) : null}
        <RowList>
          {items.map((e) => <Row key={e.id} en lv={e.lv} name={e.text.split(/\s+/).slice(0, 9).join(" ") + "…"} sub={t(lang, "eh.nHidden", { n: e.errors.length })} done={!!store.state.done["errorhunt:" + e.id]} onClick={() => setOpen(e)} />)}
        </RowList>
      </div>
    </>
  );
}
function ErrorHuntItem({ item, store, award, onBack }) {
  const lang = useLang();
  const { words, errorOf } = useMemo(() => buildEH(item), [item]);
  const [selected, setSelected] = useState([]);   // word indices clicked
  const [checked, setChecked] = useState(false);
  const left = useTimer(90, !checked);

  const found = new Set();
  selected.forEach((idx) => { if (errorOf[idx] != null) found.add(errorOf[idx]); });
  const score = found.size;

  useEffect(() => { if (!checked && left === 0) setChecked(true); }, [checked, left]);
  useEffect(() => {
    if (!checked) return;
    store.markDone("errorhunt:" + item.id);
    store.touchStreak();
    award(score > 0 ? score * 6 : 4, score > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked]);

  function toggle(idx) {
    if (checked) return;
    setSelected((s) => s.includes(idx) ? s.filter((x) => x !== idx) : [...s, idx]);
  }
  function check() { if (!checked) setChecked(true); }

  return (
    <>
      <ModuleBar title={pick(lang, MODULE_INFO.errorhunt.name, MODULE_INFO.errorhunt.name_en)} sub={t(lang, "eh.sub", { lv: item.lv })} onBack={onBack}
        right={!checked ? <span className="af-modbar-count">{mmss(left)}</span> : null} />
      <div className="af-substage">
        <div className="af-eh-note"><Scan size={13} /> {t(lang, "eh.note", { n: item.errors.length })}</div>
        <p className="af-eh-text">
          {words.map((w, idx) => {
            let cls = "af-eh-w";
            const isErr = errorOf[idx] != null;
            if (checked) {
              if (isErr && selected.includes(idx)) cls += " is-found";
              else if (isErr) cls += " is-missed";
              else if (selected.includes(idx)) cls += " is-wrong";
            } else if (selected.includes(idx)) cls += " is-sel";
            return <React.Fragment key={idx}><span className={cls} onClick={() => toggle(idx)}>{w}</span>{" "}</React.Fragment>;
          })}
        </p>

        {!checked ? (
          <button className="af-q-next" onClick={check}>{t(lang, "common.check")} <Check size={15} /></button>
        ) : (
          <div className="af-eh-result">
            <div className="af-result-cap">{t(lang, "eh.foundCap", { s: score, n: item.errors.length })}</div>
            <div className="af-eh-explain">
              {item.errors.map((e, ei) => (
                <div key={ei} className={"af-eh-exrow " + (found.has(ei) ? "is-ok" : "is-no")}>
                  {found.has(ei) ? <Check size={14} className="af-eh-exic is-ok" /> : <X size={14} className="af-eh-exic is-no" />}
                  <span><b>{e.find}</b> → <b className="af-eh-fix">{e.fix}</b> · {exTr(lang, e)}</span>
                </div>
              ))}
            </div>
            <SupportEndCard store={store} />
            <button className="af-q-next af-result-go" onClick={onBack}>{t(lang, "eh.others")} <ArrowRight size={16} /></button>
          </div>
        )}
      </div>
    </>
  );
}

/* ============================================================
   FOCUS MODE  (timed deep-work session; state lives in the root)
============================================================ */
export function FocusBar({ remainingMs, distractions, durationMin, onEnd }) {
  const lang = useLang();
  const done = remainingMs <= 0;
  const m = Math.max(0, Math.floor(remainingMs / 60000));
  const sec = Math.max(0, Math.floor((remainingMs % 60000) / 1000));
  return (
    <div className={"af-focusbar " + (done ? "is-done" : "")}>
      <span className="af-focus-ic"><Target size={16} /></span>
      {done ? (
        <span className="af-focus-time">{t(lang, "fb.done", { n: durationMin })} <Trophy size={14} /></span>
      ) : (
        <span className="af-focus-time">{String(m).padStart(2, "0")}:{String(sec).padStart(2, "0")} <em>{t(lang, "fb.focus")}</em></span>
      )}
      <span className={"af-focus-dist " + (distractions > 0 ? "is-warn" : "")} title={t(lang, "fb.distractTitle")}>
        {t(lang, "fb.distract", { n: distractions })}
      </span>
      <button className="af-focus-end" onClick={onEnd}>{done ? t(lang, "fb.close") : t(lang, "fb.end")}</button>
    </div>
  );
}
