/* ============================================================
   APEXFLOW :: SPEAKING — "Konuşma Sınavı"
   Sınav görevlisi sesli sorar, mikrofon dinler, rapor ölçer.
   merkez → hazırlık → sınav → rapor   (hazırlıktan: örneklerle çalış)
   Mikrofonsuz da çalışılır: görevli sorar, süre işler, sonunda öğrenci
   kendini değerlendirir (ornek.jsx). O yolda hiçbir şey ölçülmez.
   Dalga: konuşurken kabarır, susunca düzleşir (canlı ve raporda aynı çizgi)
   Ölçüm: speech.js · mikrofon: mic.js · sorular: konusma.js (gömülü + içerik deposu)
============================================================ */
import React, { useState, useEffect, useMemo, useRef } from "react";
import { Mic, MicOff, Play, Pause, Square, Check, X, Plus, Copy, Eye, Sparkles, AlertTriangle, Volume2, SkipForward, RotateCcw, FileText, Repeat, MessageSquare, ClipboardList, ArrowRight, Drama, Lightbulb } from "lucide-react";
import { speak, stopSpeak, primeVoice, speechSupported, askClaude } from "./lib.js";
import { useLang, t, pick } from "./i18n.js";
import { VOCAB, MODULE_INFO } from "./catalog.js";
import { load } from "./kaynak.js";
import { GOMULU, DOSYASI, birlestir, adimlar, ornekVar, yeterli } from "./konusma.js";
import { openMic, micPlan, micYok } from "./mic.js";
import { summarise, coach, RESEARCH, buildLexicon, levelOf, usedPhrases, alignRepeat, speakingBrief, parseBrief, timing } from "./speech.js";
import { ModuleBar, SupportEndCard, mmss, useTimer } from "./modules.jsx";
import { useIzin } from "./izin.jsx";
import { useLoad } from "./kelime.jsx";
import { crescent } from "./cini.jsx";
import { Ipucu, KonuKarti, ObekCalis, ObekSatiri, OrnekAc, Ornekler, OzRapor, SetSonu, sureMetin } from "./ornek.jsx";

const MODES = {
  full: { icon: ClipboardList, exam: "IELTS", xp: 90 },
  part2: { icon: FileText, exam: "IELTS", xp: 40 },
  repeat: { icon: Repeat, exam: "TOEFL", xp: 35 },
  interview: { icon: MessageSquare, exam: "TOEFL", xp: 45 },
};
/* sınav türünün setleri: gömülü olanlar hemen, örnek cevaplar ve yeni setler içerik deposundan gelince */
function useSetler(mode) {
  const f = mode && DOSYASI[mode], y = useLoad(() => (f ? load("konusma/" + f + ".json") : null), [f]);
  return useMemo(() => ({ l: f ? birlestir(GOMULU[f], y.v && y.v.d) : [], bek: !!f && !y.v && !y.err, err: y.err, retry: y.retry }), [f, y.v, y.err]); // eslint-disable-line react-hooks/exhaustive-deps
}
const n1 = (x, lang) => (x == null ? "–" : (Math.round(x * 10) / 10).toLocaleString(lang === "en" ? "en-GB" : "tr-TR"));
const setName = (s, lang) => pick(lang, s.tr, s.en);

/* ============================================================  MERKEZ  */
export function SpeakExamRoom({ store, award, go, onBack, exam }) {
  const lang = useLang();
  const info = MODULE_INFO.speakexam;
  const [stage, setStage] = useState("hub");   // hub | ready | ornek | run | report
  const [cfg, setCfg] = useState(null);         // { mode, set, yok: mikrofonsuz }
  const [answers, setAnswers] = useState([]);
  const setler = useSetler(cfg && cfg.mode), son = cfg && cfg.set && (setler.l.find((s) => s.id === cfg.set.id) || cfg.set);   // örnekler sınav sürerken inmişse rapor onları görür
  const mic = useRef(null);
  const urls = useRef([]);
  const release = () => { if (mic.current) { mic.current.close(); mic.current = null; } };
  // ekrandan çıkınca mikrofon ışığı sönsün, bellekteki kayıtlar silinsin
  useEffect(() => () => { stopSpeak(); release(); urls.current.forEach((u) => URL.revokeObjectURL(u)); }, []);

  const runs = (store.state.speaking && store.state.speaking.runs) || [];
  const order = Object.keys(MODES).sort((a, b) => (MODES[b].exam === exam) - (MODES[a].exam === exam));
  function back() { if (stage === "hub") onBack(); else { stopSpeak(); release(); setStage(stage === "ornek" ? "ready" : "hub"); window.scrollTo(0, 0); } }
  function finish(list) { release(); list.forEach((a) => a.url && urls.current.push(a.url)); setAnswers(list); setStage("report"); }

  function basla(m, set) { mic.current = m; setCfg({ ...cfg, set, yok: !!m.yok }); setStage("run"); }
  const yeni = () => { setCfg({ ...cfg, set: null }); setStage("ready"); }, P = { cfg, store, award, answers, onBack, onAgain: yeni };

  if (stage === "run") {
    const Run = cfg.mode === "repeat" ? (cfg.yok ? TekrarYok : RepeatRun) : InterviewRun;
    return <Run key={cfg.kez || 0} cfg={cfg} mic={mic.current} store={store} onQuit={back} onDone={finish} />;
  }
  return (
    <>
      <ModuleBar title={pick(lang, info.name, info.name_en)} sub={stage === "hub" ? pick(lang, info.sub, info.sub_en) : t(lang, "sx.m." + cfg.mode) + (stage === "ornek" ? ", " + setName(son, lang) : "")} onBack={back} />
      <div className="af-substage sx">
        {stage === "hub" ? (
          <>
            <div className="sx-hero">
              <Strip bars={HERO_BARS} segments={HERO_SEG} dur={9} label="" />
              <h2 className="sx-h">{t(lang, "sx.hero")}</h2>
              <p className="sx-lede">{t(lang, "sx.lede")}</p>
            </div>
            <div className="sx-modes">
              {order.map((m) => {
                const Icon = MODES[m].icon;
                return (
                  <button key={m} className="sx-mode" onClick={() => { setCfg({ mode: m, set: null }); setStage("ready"); }}>
                    <Icon size={20} />
                    <span className="sx-mode-t"><b>{t(lang, "sx.m." + m)}</b><small>{t(lang, "sx.d." + m)}</small></span>
                    <span className="sx-mode-x">{MODES[m].exam}</span>
                  </button>
                );
              })}
            </div>
            <button className="devam sx-sh" onClick={() => go("sahne", {})}><Drama size={20} /><span className="devam-t"><b>{pick(lang, MODULE_INFO.sahne.name, MODULE_INFO.sahne.name_en)}</b><small>{t(lang, "kn.toScene")}</small></span><ArrowRight size={20} /></button>
            <History runs={runs} />
          </>
        ) : stage === "ready" ? (
          <Ready cfg={cfg} setCfg={setCfg} setler={setler} store={store} onStart={basla} onOrnek={(set) => { setCfg({ ...cfg, set }); setStage("ornek"); window.scrollTo(0, 0); }} />
        ) : stage === "ornek" ? (
          cfg.mode === "repeat" ? <ObekCalis set={son} store={store} onKonus={back} /> : <Ornekler mode={cfg.mode} set={son} store={store} go={go} onKonus={back} />
        ) : cfg.mode === "repeat" ? (
          cfg.yok ? <TekrarSonu {...P} set={son} onYine={() => { setCfg({ ...cfg, kez: (cfg.kez || 0) + 1 }); mic.current = micYok(); setStage("run"); }} /> : <RepeatReport {...P} set={son} />
        ) : cfg.yok ? (
          <OzRapor {...P} set={son} go={go} xp={MODES[cfg.mode].xp} onYine={() => { setCfg({ ...cfg, kez: (cfg.kez || 0) + 1 }); mic.current = micYok(); setStage("run"); }} />
        ) : (
          <TalkReport {...P} set={son} go={go} />
        )}
      </div>
    </>
  );
}

/* ============================================================  HAZIRLIK  */
function Ready({ cfg, setCfg, setler, store, onStart, onOrnek }) {
  const lang = useLang();
  const { settings } = store.state;
  const text = settings.spkText === true, show = !!settings.spkShow, voice = settings.spkVoice || "en-GB";
  const plan = micPlan(text);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const sets = setler.l, seen = store.state.done || {};
  const sec = () => { const f = sets.filter((s) => !seen["speakexam:" + cfg.mode + ":" + s.id]), pool = f.length ? f : sets; return cfg.set || pool[Math.floor(Math.random() * pool.length)]; };
  const yoksuz = () => { primeVoice(); onStart(micYok(), sec()); }, ornek = cfg.set ? sets.find((s) => s.id === cfg.set.id) : null, soruN = (s) => (s.p1 ? s.p1.reduce((a, x) => a + x.qs.length, 0) + 2 + s.p3.length : (s.qs || []).length);
  const [iste, kutu] = useIzin(store, "ses");
  const start = () => (plan.canText ? iste(() => basla(true), () => basla(false)) : basla(false));
  async function basla(yaziya) {
    setErr(null); setBusy(true);
    try {
      primeVoice();                                     // ses motorunu kullanıcı dokunuşuyla uyandır (iOS şartı)
      const mic = await openMic({ transcribe: yaziya, lang: voice });
      onStart(mic, sec());
    } catch (e) {
      setErr(e && (e.name === "NotFoundError" || e.name === "OverconstrainedError") ? "sx.e.nomic" : "sx.e.denied"); setBusy(false);
    }
  }
  return (
    <div className="sx-ready">
      <p className="sx-lede">{t(lang, "sx.how." + cfg.mode)}</p>
      <div className="sx-field">
        <span className="sx-cap">{t(lang, "sx.topic")}</span>
        <div className="sx-chips">
          <button className={"sx-chip" + (!cfg.set ? " is-on" : "")} onClick={() => setCfg({ ...cfg, set: null })}>{t(lang, "sx.random")}</button>
          {sets.map((s) => (
            <button key={s.id} className={"sx-chip" + (cfg.set && cfg.set.id === s.id ? " is-on" : "")} onClick={() => setCfg({ ...cfg, set: s })}>
              {setName(s, lang)}{seen["speakexam:" + cfg.mode + ":" + s.id] ? <Check size={13} /> : null}
            </button>
          ))}
        </div>
        {setler.err ? <p className="sx-fine">{t(lang, "kn.offline")} <button className="lnk" onClick={setler.retry}>{t(lang, "ky.retry")}</button></p>
          : <button className="devam sx-or" disabled={setler.bek} onClick={() => onOrnek(ornek || sec())}><Lightbulb size={20} /><span className="devam-t"><b>{t(lang, cfg.mode === "repeat" ? "kn.chunks" : "kn.study")}</b><small>{setler.bek ? t(lang, "ky.loading") : t(lang, cfg.mode === "repeat" ? "kn.chunksP" : ornek ? "kn.studyP" : "kn.studyAny", ornek && ornek.w ? { n: soruN(ornek), k: ornek.w.length } : {})}</small></span><ArrowRight size={20} /></button>}
      </div>
      <Switch on={text && plan.canText} disabled={!plan.canText} onChange={(v) => store.setSetting("spkText", v)}
        title={t(lang, "sx.optText")} note={plan.canText ? t(lang, "sx.optTextNote") : t(lang, "sx.noText")} />
      {cfg.mode !== "repeat" ? <Switch on={show} onChange={(v) => store.setSetting("spkShow", v)} title={t(lang, "sx.optShow")} note={t(lang, "sx.optShowNote")} /> : null}
      <div className="sx-field sx-row">
        <span className="sx-cap">{t(lang, "sx.accent")}</span>
        <div className="af-seg">
          {[["en-GB", "sx.gb"], ["en-US", "sx.us"]].map(([v, k]) => (
            <button key={v} className={"af-seg-btn" + (voice === v ? " is-on" : "")} onClick={() => store.setSetting("spkVoice", v)}>{t(lang, k)}</button>
          ))}
        </div>
      </div>
      {!plan.any ? <p className="sx-warn"><AlertTriangle size={15} /> {t(lang, "sx.e.browser")}</p> : null}
      {err ? <p className="sx-warn"><AlertTriangle size={15} /> {t(lang, err)}</p> : null}{kutu}
      <div className="sx-iki">
        {plan.any ? <button className={(err ? "af-ghost" : "af-q-next") + " sx-go"} disabled={busy} onClick={start}><Mic size={17} /> {busy ? t(lang, "sx.opening") : t(lang, "sx.start")}</button> : null}
        <button className={(plan.any && !err ? "af-ghost" : "af-q-next") + " sx-go"} disabled={busy} onClick={yoksuz}><MicOff size={17} /> {t(lang, "kn.noMic")}</button>
        <p className="sx-fine">{t(lang, cfg.mode === "repeat" ? "kn.noMicR" : "kn.noMicP")}</p>
      </div>
    </div>
  );
}
function Switch({ on, disabled, onChange, title, note }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} className={"sx-switch" + (on ? " is-on" : "")} onClick={() => onChange(!on)}>
      <span className="sx-switch-t"><b>{title}</b><small>{note}</small></span><i />
    </button>
  );
}

/* ============================================================  SINAV: IELTS + TOEFL mülakatı  */
// sınav sürerken üst çubuk ve alt bilgi gizlenir
function useExamFocus() {
  useEffect(() => { document.body.classList.add("sx-on"); return () => document.body.classList.remove("sx-on"); }, []);
}
// görevlinin sesi: bitince çözülür; atlanabilir, ses kapalıysa beklemeden geçer
function useExaminer(store) {
  const { sound, rate, spkVoice } = store.state.settings;
  const skip = useRef(null);
  const say = (text) => new Promise((res) => {
    const end = () => { if (skip.current === end) skip.current = null; res(); };
    skip.current = end;
    if (!sound || !speechSupported()) { setTimeout(end, 500); return; }
    speak(text, { lang: spkVoice || "en-GB", rate, onend: () => setTimeout(end, 220) });
  });
  return { say, silent: !sound || !speechSupported(), skip: () => { const f = skip.current; if (f) { stopSpeak(); f(); } } };
}

function InterviewRun({ cfg, mic, store, onDone, onQuit }) {
  const lang = useLang();
  const steps = useMemo(() => adimlar(cfg.mode, cfg.set), [cfg]), yok = !!mic.yok;
  const ex = useExaminer(store);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState("ask");            // ask | prep | live | saving
  const [show, setShow] = useState(!!store.state.settings.spkShow || ex.silent);
  const [heard, setHeard] = useState(["", ""]);
  const [problem, setProblem] = useState(null);
  const [notes, setNotes] = useState("");
  const [cardOn, setCardOn] = useState(false);
  const list = useRef([]), alive = useRef(true);
  const step = steps[i];
  useExamFocus();
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const prepLeft = useTimer(step.prep || 60, phase === "prep");
  const left = useTimer(step.limit, phase === "live");
  const parts = [...new Set(steps.map((s) => s.part))];

  function begin() {
    setHeard(["", ""]);
    try { mic.start({ onText: (a, b) => setHeard([a, b]), onProblem: setProblem }); } catch { setProblem("start"); }
    setPhase("live");
  }
  useEffect(() => {                                     // soru sırası değişince görevli konuşur
    let on = true;
    setPhase("ask"); setCardOn(false); setShow(!!store.state.settings.spkShow || ex.silent);
    ex.say(step.say).then(() => { if (!on) return; if (step.prep) { setCardOn(true); setPhase("prep"); } else begin(); });
    return () => { on = false; stopSpeak(); };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  function toTalk() { if (phase !== "prep") return; setPhase("ask"); ex.say(step.go).then(() => { if (alive.current) begin(); }); }
  useEffect(() => { if (phase === "prep" && prepLeft === 0) toTalk(); }, [phase, prepLeft]); // eslint-disable-line react-hooks/exhaustive-deps

  async function stop() {
    if (phase !== "live") return;
    setPhase("saving");
    const r = await mic.stop();
    if (!alive.current) return;
    list.current.push({ part: step.part, follow: step.follow, q: step.q, ...(r || { text: "", segments: [], dur: 0 }) });
    if (i + 1 < steps.length) setI(i + 1); else onDone(list.current);
  }
  useEffect(() => { if (phase === "live" && left === 0) stop(); }, [phase, left]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = phase === "ask" ? "sx.st.ask" : phase === "prep" ? "sx.st.prep" : phase === "live" ? "sx.st.live" : "sx.st.saving";
  return (
    <div className="sx sx-run">
      <div className="sx-top">
        <button className="af-back" onClick={onQuit}><X size={16} /> {t(lang, "sx.quit")}</button>
        <span className="sx-where">
          {step.part ? parts.map((p) => <b key={p} className={p === step.part ? "is-on" : ""}>Part {p}</b>) : null}
          {steps.length > 1 ? <span>{i + 1}/{steps.length}</span> : null}
        </span>
        <span className={"sx-clock" + (phase === "live" && step.hard && left <= 10 ? " is-low" : "")}>
          {yok ? "" : phase === "prep" ? mmss(prepLeft) : phase === "live" ? (step.hard ? mmss(left) : mmss(step.limit - left)) : ""}
        </span>
      </div>
      {yok ? <SureTopu p={phase === "prep" ? 1 - prepLeft / step.prep : phase === "live" ? 1 - left / step.limit : 0} yazi={phase === "prep" ? mmss(prepLeft) : phase === "live" ? (step.hard ? mmss(left) : mmss(step.limit - left)) : ""} /> : <LivePulse mic={mic} phase={phase} />}
      <p className={"sx-status is-" + phase} role="status">{t(lang, yok && phase === "live" ? "kn.st.you" : status)}</p>

      {step.card ? (
        cardOn ? <KonuKarti card={step.card} /> : null
      ) : show ? <p className="sx-q">{step.q}</p> : (
        <button className="sx-reveal" onClick={() => setShow(true)}><Eye size={15} /> {t(lang, "sx.showQ")}</button>
      )}

      {phase === "prep" ? <textarea className="af-notes sx-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t(lang, "sx.notesPh")} /> : null}
      {phase === "live" && notes && step.card ? <p className="sx-mynotes">{notes}</p> : null}

      {phase === "live" ? (
        <>
          {yok ? <p className="sx-heard is-wait">{t(lang, "kn.off")}</p> : heard[0] || heard[1] ? <p className="sx-heard">{tail(heard[0], 150)} <i>{heard[1]}</i></p> : <p className="sx-heard is-wait">{mic.plan.text && !problem ? t(lang, "sx.listening") : t(lang, "sx.recording")}</p>}
          {problem ? <p className="sx-warn"><AlertTriangle size={15} /> {t(lang, problem === "network" ? "sx.e.network" : "sx.e.text")}</p> : null}
          <button className="af-q-next sx-go" onClick={stop}><Square size={15} /> {t(lang, i + 1 < steps.length ? "sx.doneAnswer" : yok ? "kn.doneLast" : "sx.doneLast")}</button>
        </>
      ) : phase === "prep" ? (
        <button className="af-q-next sx-go" onClick={toTalk}>{yok ? null : <Mic size={16} />} {t(lang, "sx.imReady")}</button>
      ) : phase === "ask" ? (
        <button className="af-ghost sx-go" onClick={ex.skip}><SkipForward size={15} /> {t(lang, "sx.skipVoice")}</button>
      ) : null}
    </div>
  );
}
const tail = (s, n) => (s.length > n ? "… " + s.slice(s.indexOf(" ", s.length - n) + 1) : s);
/* mikrofonsuz çalışırken dalga yok, çünkü duyulan bir ses yok: top yalnız süreyi gösterir */
function SureTopu({ p, yazi }) {
  return <svg className="sx-top-s" viewBox="-60 -60 120 120" aria-hidden="true"><path className="is-t" fillRule="evenodd" d={crescent(56, 43, 1)} />{p > 0.004 ? <path className="is-d" fillRule="evenodd" d={crescent(56, 43, Math.min(1, p))} /> : null}<text y="21">{yazi}</text></svg>;
}

/* ============================================================  SINAV: Dinle & Tekrarla  */
function RepeatRun({ cfg, mic, store, onDone, onQuit }) {
  const lang = useLang();
  const { lines, intro } = cfg.set;
  const ex = useExaminer(store);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState("ask");
  const [heard, setHeard] = useState(["", ""]);
  const [problem, setProblem] = useState(null);
  const list = useRef([]), alive = useRef(true);
  useExamFocus();
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const limit = Math.round(Math.max(8, Math.min(12, 6 + lines[i].split(" ").length * 0.35)));
  const left = useTimer(limit, phase === "live");
  useEffect(() => {
    let on = true;
    setPhase("ask"); setHeard(["", ""]);
    (async () => {
      if (i === 0) await ex.say(intro);
      if (!on) return;
      await ex.say(lines[i]);
      if (!on) return;
      try { mic.start({ onText: (a, b) => setHeard([a, b]), onProblem: setProblem }); } catch { setProblem("start"); }
      setPhase("live");
    })();
    return () => { on = false; stopSpeak(); };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  async function stop() {
    if (phase !== "live") return;
    setPhase("saving");
    const r = await mic.stop();
    if (!alive.current) return;
    list.current.push({ target: lines[i], ...(r || { text: "" }) });
    if (i + 1 < lines.length) setI(i + 1); else onDone(list.current);
  }
  const stopRef = useRef(stop); stopRef.current = stop;
  useEffect(() => { if (phase === "live" && left === 0) stop(); }, [phase, left]); // eslint-disable-line react-hooks/exhaustive-deps
  // cümle bitince kendiliğinden geç: önce ses duyulmalı, sonra 1,4 sn sessizlik
  useEffect(() => {
    if (phase !== "live") return;
    let spoke = false, last = Date.now();
    const id = setInterval(() => {
      if (mic.level() > 0.4) { spoke = true; last = Date.now(); }
      else if (spoke && Date.now() - last > 1400) stopRef.current();
    }, 80);
    return () => clearInterval(id);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="sx sx-run">
      <div className="sx-top">
        <button className="af-back" onClick={onQuit}><X size={16} /> {t(lang, "sx.quit")}</button>
        <span className="sx-where"><span>{i + 1}/{lines.length}</span></span>
        <span className="sx-clock">{phase === "live" ? mmss(left) : ""}</span>
      </div>
      <LivePulse mic={mic} phase={phase} />
      <p className={"sx-status is-" + phase} role="status">{t(lang, phase === "ask" ? "sx.st.hear" : phase === "live" ? "sx.st.repeat" : "sx.st.saving")}</p>
      {ex.silent ? <p className="sx-q">{lines[i]}</p> : null}
      <p className={"sx-heard" + (heard[0] || heard[1] ? "" : " is-wait")}>{heard[0]} <i>{heard[1]}</i></p>
      {problem ? <p className="sx-warn"><AlertTriangle size={15} /> {t(lang, problem === "network" ? "sx.e.network" : "sx.e.text")}</p> : null}
      {phase === "live" ? <button className="af-q-next sx-go" onClick={stop}><Square size={15} /> {t(lang, "sx.next")}</button> : null}
    </div>
  );
}

/* mikrofonsuz: duy, söyle, aslını gör, kendine puan ver. Her cümle hemen değerlendirilir; yedincide birincisi hatırlanmaz */
function TekrarYok({ cfg, mic, store, onDone, onQuit }) {
  const lang = useLang(), { lines, intro, b } = cfg.set, ex = useExaminer(store), [i, setI] = useState(0), [phase, setPhase] = useState("ask"), list = useRef([]), sn = useRef(0);
  const limit = Math.round(Math.max(8, Math.min(12, 6 + lines[i].split(" ").length * 0.35))), left = useTimer(limit, phase === "live");
  useExamFocus();
  useEffect(() => {
    let on = true; setPhase("ask");
    (async () => { if (i === 0) await ex.say(intro); if (on) await ex.say(lines[i]); if (on) { mic.start(); setPhase("live"); } })();
    return () => { on = false; stopSpeak(); };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  const gor = async () => { if (phase !== "live") return; setPhase("bak"); const r = await mic.stop(); sn.current += r.dur; };
  useEffect(() => { if (phase === "live" && left === 0) gor(); }, [phase, left]); // eslint-disable-line react-hooks/exhaustive-deps
  const puan = (n) => { stopSpeak(); list.current.push({ target: lines[i], n }); if (i + 1 < lines.length) setI(i + 1); else { list.current.sn = sn.current; onDone(list.current); } };
  return (
    <div className="sx sx-run">
      <div className="sx-top"><button className="af-back" onClick={onQuit}><X size={16} /> {t(lang, "sx.quit")}</button><span className="sx-where"><span>{i + 1}/{lines.length}</span></span><span className="sx-clock" /></div>
      {phase === "bak" ? null : <SureTopu p={phase === "live" ? 1 - left / limit : 0} yazi={phase === "live" ? mmss(left) : ""} />}
      <p className={"sx-status is-" + phase} role="status">{t(lang, phase === "ask" ? "sx.st.hear" : phase === "live" ? "sx.st.repeat" : "kn.rp.q")}</p>
      {phase !== "bak" ? <>{ex.silent && phase === "ask" ? <p className="sx-q">{lines[i]}</p> : null}{phase === "live" ? <button className="af-q-next sx-go" onClick={gor}><Eye size={16} /> {t(lang, "kn.rp.see")}</button> : null}</>
        : <><div className="sx-ob"><ObekSatiri key={i} b={b ? b[i] : [lines[i]]} ses={store.state.settings.spkVoice || "en-GB"} /></div>
          <div className="sx-pu">{[5, 4, 2, 0].map((n) => <button key={n} className="af-ghost" onClick={() => puan(n)}><b>{n}</b> {t(lang, "kn.rp.p" + n)}</button>)}</div></>}
    </div>
  );
}
function TekrarSonu({ cfg, set, answers, store, onAgain, onYine, onBack }) {
  const lang = useLang(), top = answers.reduce((a, x) => a + x.n, 0), zor = answers.map((x, i) => [x, i]).filter(([x]) => x.n < 4), yazildi = useRef(false), yeter = yeterli("repeat", answers.sn || 0);
  useEffect(() => {
    if (yazildi.current || !yeter) return; yazildi.current = true;
    store.recordSpeaking({ d: Date.now(), m: "repeat", s: set.id, y: 1, sc: top, sn: Math.round(answers.sn || 0) });
    store.markDone("speakexam:repeat:" + set.id); store.touchStreak(); store.addXp(Math.round(MODES.repeat.xp / 2), 4);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="sx-report">
      <p className="sx-verdict">{t(lang, "kn.rp.sum", { s: top, m: answers.length * 5 })}</p>
      <p className="sx-fine">{t(lang, "kn.rp.sumP")}{yeter ? null : <> {t(lang, "kn.r.short")}</>}</p>
      {zor.length ? <section><h3>{t(lang, "kn.rp.hard")}</h3><p className="sx-fine">{t(lang, "kn.c.lead")}</p><ol className="ob-l">{zor.map(([x, i]) => <li key={i}><ObekSatiri b={set.b ? set.b[i] : [x.target]} no={i + 1} ses={store.state.settings.spkVoice || "en-GB"} /></li>)}</ol></section> : <p className="sx-lede">{t(lang, "kn.rp.good")}</p>}
      <SetSonu set={set} l={[]} store={store} />
      <SupportEndCard store={store} />
      <div className="af-result-row"><button className={zor.length ? "af-q-next" : "af-ghost"} onClick={onYine}><RotateCcw size={15} /> {t(lang, "kn.rp.again")}</button><button className={zor.length ? "af-ghost" : "af-q-next"} onClick={onAgain}>{t(lang, "sx.again")}</button><button className="af-ghost" onClick={onBack}>{t(lang, "common.backCatalog")}</button></div>
    </div>
  );
}

/* ============================================================  DALGA  */
const LAMBDA = 38;                                        // dalga boyu (piksel)
// canlı dalga: genlik sesinden gelir; 0,9 saniyeden uzun susunca çizgi mercana döner
function LivePulse({ mic, phase }) {
  const ref = useRef(null);
  const ph = useRef(phase); ph.current = phase;
  useEffect(() => {
    const cv = ref.current, g = cv.getContext("2d"), css = getComputedStyle(cv);
    const v = (n) => css.getPropertyValue(n).trim(), col = { ask: v("--sx-wait"), live: v("--sx-talk"), flat: v("--sx-hush") }, echo = v("--sx-echo");
    const slow = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const every = slow ? 150 : 33, gap = 3;
    let data = [], raf = 0, last = 0, quiet = 0, n = 0, amp = 0;
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (now - last < every) return;
      last = now; n++;
      const w = cv.clientWidth, h = cv.clientHeight, dpr = window.devicePixelRatio || 1;
      if (!w || !h) return;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      let to = 0.03, kind = "ask";
      if (ph.current === "live") {
        const lv = mic.level(); quiet = lv < 0.3 ? quiet + every : 0;
        kind = quiet > 900 ? "flat" : "live"; to = lv < 0.3 ? 0 : 0.18 + 0.82 * ((lv - 0.3) / 0.7);
      } else { quiet = 0; if (ph.current === "ask") to = 0.14 + 0.16 * Math.abs(Math.sin(n / 9) * Math.sin(n / 4)); }
      amp += (to - amp) * (to > amp ? 0.45 : 0.16);           // hızlı kabar, yumuşak in
      data.push({ a: amp < 0.012 ? 0 : amp, k: kind, p: n * gap });
      const max = Math.ceil(w / gap) + 2; if (data.length > max) data = data.slice(-max);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = "round"; g.lineJoin = "round";
      const x0 = w - (data.length - 1) * gap, mid = h * 0.46, y = (d) => mid + Math.sin((d.p / LAMBDA) * Math.PI * 2) * d.a * h * 0.38;
      const line = (dy, width, color) => {
        g.lineWidth = width;
        for (let k = 1; k < data.length;) {
          const kd = data[k].k; g.strokeStyle = color || col[kd]; g.beginPath(); g.moveTo(x0 + (k - 1) * gap, y(data[k - 1]) + dy);
          for (; k < data.length && data[k].k === kd; k++) g.lineTo(x0 + k * gap, y(data[k]) + dy);
          g.stroke();
        }
      };
      line(13, 3, echo); line(0, 5);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mic]);
  return <canvas ref={ref} className="sx-live" aria-hidden="true" />;
}
// raporun dalgası: ses kaydı varsa gerçek genlikle, yoksa konuşma aralıklarından çizilir
function Strip({ bars, segments, dur, at, onSeek, label }) {
  const lang = useLang();
  const W = 600, H = 100;
  const line = useMemo(() => {
    const N = 400, has = bars && bars.length;
    const top = has ? Math.max(0.05, ...bars) : 1;
    const amp = (x) => {
      const s = x * dur, seg = segments.find((q) => s >= q.s - 0.04 && s <= q.e + 0.04);
      if (!seg) return 0;
      const edge = Math.min(1, Math.max(0, (s - seg.s + 0.04) / 0.12), Math.max(0, (seg.e - s + 0.04) / 0.12));
      if (!has) return edge * (0.45 + 0.4 * Math.abs(Math.sin(s * 2.1) * Math.cos(s * 0.7)));
      const f = x * (bars.length - 1), a = Math.floor(f), v = bars[a] + ((bars[a + 1] ?? bars[a]) - bars[a]) * (f - a);
      return edge * (0.16 + 0.84 * (v / top));
    };
    return Array.from({ length: N + 1 }, (_, k) => { const x = k / N; return `${k ? "L" : "M"}${(x * W).toFixed(1)} ${(H / 2 + Math.sin(k * 0.62) * amp(x) * H * 0.46).toFixed(1)}`; }).join("");
  }, [bars, segments, dur]);
  const { pauses } = timing(segments);
  return (
    <div className={"sx-strip" + (onSeek ? " is-play" : "")} role="img" aria-label={label || undefined}
      onClick={onSeek ? (e) => { const r = e.currentTarget.getBoundingClientRect(); onSeek(((e.clientX - r.left) / r.width) * dur); } : undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"><path d={line} /></svg>
      {pauses.map((p, k) => (
        <span key={k} className={"sx-hush" + (p.len >= 1.5 ? " is-long" : "")} style={{ left: (p.at / dur) * 100 + "%", width: (p.len / dur) * 100 + "%" }} title={n1(p.len, lang) + " " + t(lang, "sx.sec")}>
          {p.len >= 1.5 ? <em>{n1(p.len, lang)}</em> : null}
        </span>
      ))}
      {at != null ? <span className="sx-head" style={{ left: Math.min(100, (at / dur) * 100) + "%" }} /> : null}
    </div>
  );
}
const HERO_SEG = [{ s: 0.2, e: 2.3 }, { s: 3, e: 5 }, { s: 7.1, e: 8.8 }];
const HERO_BARS = Array.from({ length: 150 }, (_, k) => 0.3 + 0.7 * Math.abs(Math.sin(k * 0.21) * Math.sin(k * 0.083 + 0.6)));

// tek cevap: çal/duraklat + şerit + kısa ölçüm + düzeyi renklendirilmiş döküm
function Take({ row, lex, open, onType, ornek }) {
  const lang = useLang();
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(null);
  const [draft, setDraft] = useState("");
  const dur = Math.max(row.dur || 0, row.t.span ? row.segments[row.segments.length - 1].e : 0, 0.5);
  useEffect(() => { const a = audio.current; return () => { if (a) a.pause(); }; }, []);
  function toggle(from) {
    const a = audio.current; if (!a) return;
    if (from != null) { a.currentTime = Math.max(0, from); a.play(); return; }
    if (a.paused) a.play(); else a.pause();
  }
  return (
    <details className="sx-take" open={open}>
      <summary><span className="sx-take-q">{row.q}</span><span className="sx-take-n">{t(lang, "sx.takeN", { w: row.words, s: Math.round(row.t.span) })}</span></summary>
      <div className="sx-take-row">
        {row.url ? <button className="sx-playbtn" onClick={() => toggle()} aria-label={playing ? t(lang, "sx.pause") : t(lang, "sx.play")}>{playing ? <Pause size={17} /> : <Play size={17} />}</button> : null}
        <Strip bars={row.bars} segments={row.segments} dur={dur} at={at} onSeek={row.url ? toggle : null}
          label={t(lang, "sx.stripAria", { n: row.t.pauses.length, l: n1(row.t.longest, lang) })} />
      </div>
      {row.url ? <audio ref={audio} src={row.url} preload="metadata"
        onLoadedMetadata={(e) => { const a = e.currentTarget; if (a.duration === Infinity) { a.currentTime = 1e7; a.ontimeupdate = () => { a.ontimeupdate = null; a.currentTime = 0; }; } }}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setAt(null); }} onTimeUpdate={(e) => { if (!e.currentTarget.paused) setAt(e.currentTarget.currentTime); }} /> : null}
      {row.text ? <Transcript text={row.text} lex={lex} /> : (
        <div className="sx-type">
          <p>{t(lang, "sx.typeIt")}</p>
          <textarea className="af-notes" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button className="af-ghost" disabled={draft.trim().length < 2} onClick={() => onType(draft.trim())}><Check size={14} /> {t(lang, "sx.typeSave")}</button>
        </div>
      )}
      {ornek}
    </details>
  );
}
function Transcript({ text, lex }) {
  return (
    <p className="sx-text">
      {text.split(/(\s+)/).map((w, k) => {
        const hit = /[a-z]/i.test(w) ? levelOf(w.replace(/^[^a-z]+|[^a-z']+$/gi, ""), lex) : null;
        return hit && ["B2", "C1", "C2"].includes(hit.lv) ? <mark key={k} data-lv={hit.lv} title={hit.lv + (hit.tr ? " · " + hit.tr : "")}>{w}</mark> : w;
      })}
    </p>
  );
}

/* ============================================================  RAPOR: konuşma  */
function TalkReport({ cfg, set, answers, store, award, go, onAgain, onBack }) {
  const lang = useLang();
  const { mode } = cfg, adim = useMemo(() => adimlar(mode, set), [mode, set]);
  const [typed, setTyped] = useState({});
  const lex = useMemo(() => buildLexicon(VOCAB), []);
  const rows = useMemo(() => answers.map((a, k) => (typed[k] ? { ...a, text: typed[k] } : a)), [answers, typed]);
  const sum = useMemo(() => summarise(rows, lex), [rows, lex]);
  const tips = useMemo(() => coach(sum, mode), [sum, mode]);
  const kit = set.p2 ? usedPhrases(sum.rows.filter((r) => r.part === 2).map((r) => r.text).join(" "), set.p2.kit) : [];
  const saved = useRef(false);
  const spoke = sum.rows.reduce((a, r) => a + r.t.speech, 0), silentRun = !rows.some((r) => r.text);
  useEffect(() => {                                       // yeterli konuşma varsa bir kez kaydet
    if (saved.current || (sum.words < 25 && !(silentRun && spoke >= 15))) return;
    saved.current = true;
    store.recordSpeaking({ d: Date.now(), m: mode, s: set.id, w: sum.words, v: sum.words ? sum.wpm : null, p: sum.pause100, ...(sum.approx ? { a: 1 } : {}), l: Math.round(sum.longest * 10) / 10, b: Math.round(sum.profile.b2pct * 10) / 10 });
    store.markDone("speakexam:" + mode + ":" + set.id); store.touchStreak(); award(MODES[mode].xp, true);
  }, [sum]); // eslint-disable-line react-hooks/exhaustive-deps
  const main = sum.rows.reduce((b, r, k) => (r.words > sum.rows[b].words ? k : b), 0);
  const few = sum.words < 25;
  return (
    <div className="sx-report">
      <p className="sx-verdict">
        {few && silentRun && spoke >= 5 ? t(lang, "sx.v.notext", { s: Math.round(spoke), l: n1(sum.longest, lang) }) : few ? t(lang, "sx.v.few") : <>
          {t(lang, "sx.v.words", { w: sum.words })}{sum.wpm != null ? " " + t(lang, "sx.v.wpm", { n: sum.wpm }) : ""}
          {sum.pause100 != null ? " " + t(lang, sum.longest >= 0.5 ? "sx.v.pause" : "sx.v.nopause", { p: n1(sum.pause100, lang), l: n1(sum.longest, lang) }) : ""}
        </>}
      </p>
      {sum.approx ? <p className="sx-fine">{t(lang, micPlan(true).android ? "sx.approx" : "sx.approxFew")}</p> : null}

      <section>
        <h3>{t(lang, "sx.h.pulse")}</h3>
        <p className="sx-fine">{t(lang, "sx.h.pulseNote")}</p>
        {sum.rows.map((r, k) => <Take key={k} row={r} lex={lex} open={k === main || !r.text} onType={(v) => setTyped((x) => ({ ...x, [k]: v }))} ornek={<OrnekAc a={adim[k]} w={set.w} store={store} go={go} kaynak={"kn:" + set.id} />} />)}
      </section>

      {!few ? <>
        <section>
          <h3>{t(lang, "sx.h.next")}</h3>
          <ol className="sx-tips">{tips.map((x) => <li key={x.k}>{t(lang, x.k, { ...x.v, ...(x.v.p ? { p: n1(+x.v.p, lang) } : {}), ...(x.v.l ? { l: n1(+x.v.l, lang) } : {}) })}</li>)}</ol>
        </section>

        {mode === "full" || (mode === "part2" && sum.pause100 != null) ? (
          <section>
            <h3>{t(lang, "sx.h.bands")}</h3>
            {sum.pause100 != null ? <Ruler title={t(lang, "sx.r.pause")} unit={t(lang, "sx.sec")} value={sum.pause100} refs={RESEARCH.pause100} /> : null}
            {mode === "full" ? <Ruler title={t(lang, "sx.r.words")} value={sum.words} refs={RESEARCH.words} /> : null}
            <p className="sx-fine">{t(lang, "sx.r.note")} <a href={RESEARCH.url} target="_blank" rel="noopener noreferrer">{t(lang, "sx.r.src")}</a></p>
          </section>
        ) : null}

        <Examiner sum={sum} mode={mode} store={store} />

        <section>
          <h3>{t(lang, "sx.h.words")}</h3>
          <LevelBar profile={sum.profile} />
          {sum.profile.strong.length ? <><p className="sx-fine">{t(lang, "sx.strong")}</p><div className="sx-chips">{sum.profile.strong.slice(0, 24).map((x) => <span key={x.w} className="sx-word">{x.w} <small>{x.lv}</small></span>)}</div></> : null}
          {sum.upgrades.length ? <Upgrades list={sum.upgrades} store={store} /> : null}
          {sum.crutches.length ? <p className="sx-fine">{t(lang, "sx.crutch", { l: sum.crutches.map((x) => `“${x.w}” ×${x.n}`).join(", ") })}</p> : null}
        </section>

        <section>
          <h3>{t(lang, "sx.h.links")}</h3>
          <ul className="sx-links">
            {["contrast", "result", "example", "add", "opinion", "order"].map((k) => (
              <li key={k} className={sum.links[k] ? "is-on" : ""}>{sum.links[k] ? <Check size={14} /> : <X size={14} />}<span>{t(lang, "sx.l." + k)}</span><em>{(sum.links[k] || []).join(", ") || t(lang, "sx.l.none")}</em></li>
            ))}
          </ul>
          {set.p2 ? <><p className="sx-fine">{t(lang, "sx.kit")}</p><div className="sx-chips">{set.p2.kit.map((k) => <span key={k} className={"sx-word" + (kit.includes(k) ? " is-hit" : " is-miss")}>{kit.includes(k) ? <Check size={13} /> : null} {k}</span>)}</div></> : null}
        </section>
      </> : null}
      {ornekVar(set) ? <section><SetSonu set={set} l={adim} store={store} /></section> : null}
      <SupportEndCard store={store} />
      <div className="af-result-row">
        <button className="af-q-next" onClick={onAgain}><RotateCcw size={15} /> {t(lang, "sx.again")}</button>
        <button className="af-ghost" onClick={onBack}>{t(lang, "common.backCatalog")}</button>
      </div>
    </div>
  );
}

/* Bant cetveli: dört araştırma ortalaması eşit aralıkla dizilir, sağ = daha yüksek bant */
function placeOn(value, refs) {
  const b = RESEARCH.bands, v = b.map((k) => refs[k]), up = v[3] > v[0], at = [12.5, 37.5, 62.5, 87.5];
  const worse = (a, c) => (up ? a < c : a > c);
  if (worse(value, v[0])) return Math.max(2, at[0] - 10 * Math.min(1, Math.abs(value - v[0]) / Math.abs(v[0])));
  if (!worse(value, v[3])) return Math.min(98, at[3] + 10 * Math.min(1, Math.abs(value - v[3]) / Math.abs(v[3])));
  for (let i = 0; i < 3; i++) if (!worse(value, v[i]) && worse(value, v[i + 1])) return at[i] + 25 * (Math.abs(value - v[i]) / (Math.abs(v[i + 1] - v[i]) || 1));
  return 50;
}
function Ruler({ title, unit, value, refs }) {
  const lang = useLang();
  const x = placeOn(value, refs), f = (n) => (n > 100 ? Math.round(n).toLocaleString(lang === "en" ? "en-GB" : "tr-TR") : n1(n, lang));
  return (
    <figure className="sx-ruler">
      <figcaption>{title}</figcaption>
      <div className="sx-ruler-line">
        {RESEARCH.bands.map((b, i) => <span key={b} className="sx-tick" style={{ left: 12.5 + 25 * i + "%" }}><b>{t(lang, "sx.band", { b })}</b><small>{f(refs[b])}{unit ? " " + unit : ""}</small></span>)}
        <span className={"sx-you" + (x > 80 ? " is-r" : x < 20 ? " is-l" : "")} style={{ left: x + "%" }}><em>{t(lang, "sx.you", { v: f(value) })}</em></span>
      </div>
    </figure>
  );
}
function LevelBar({ profile }) {
  const lang = useLang();
  const LV = Object.entries(profile.count).filter(([, n]) => n > 0), total = profile.known || 1;
  return (
    <>
      <p className="sx-lead">{t(lang, "sx.b2", { p: n1(profile.b2pct, lang) })}</p>
      <div className="sx-lvbar" aria-hidden="true">{LV.map(([lv, n]) => <i key={lv} data-lv={lv} style={{ flexGrow: n }} title={`${lv} · ${n}`} />)}</div>
      <ul className="sx-lvkey">{LV.map(([lv, n]) => <li key={lv}><i data-lv={lv} /> {lv} <b>{t(lang, "common.pct", { p: Math.round((n / total) * 100) })}</b></li>)}</ul>
    </>
  );
}
function Upgrades({ list, store }) {
  const lang = useLang();
  const has = (id) => !!store.state.srs[id];
  return (
    <>
      <p className="sx-fine">{t(lang, "sx.up")}</p>
      <ul className="sx-ups">
        {list.map((u) => (
          <li key={u.w}><span><b>{u.w}</b> ×{u.n}</span>
            <div className="sx-chips">{u.to.map((x) => x.id
              ? <button key={x.w} className={"sx-chip" + (has(x.id) ? " is-on" : "")} disabled={has(x.id)} onClick={() => store.addWords([x.id])} title={t(lang, "sx.addDeck")}>{x.w} {has(x.id) ? <Check size={13} /> : <Plus size={13} />}</button>
              : <span key={x.w} className="sx-word">{x.w}</span>)}</div>
          </li>
        ))}
      </ul>
    </>
  );
}

/* Dil notu: anahtar varsa burada, yoksa hazır metni kopyalayıp Claude'a yapıştırarak */
function Examiner({ sum, mode, store }) {
  const lang = useLang();
  const { apiKey } = store.state.settings;
  const [state, setState] = useState({ k: "idle" });       // idle | busy | done | err
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(""), [iste, kutu] = useIzin(store);
  async function run() {
    setState({ k: "busy" });
    try {
      const raw = await askClaude({ ...speakingBrief(sum, mode, lang), apiKey, maxTokens: 1800 });
      setState({ k: "done", raw, j: parseBrief(raw) });
    } catch (e) { setState({ k: "err", m: e.message }); }
  }
  async function copy() {
    const b = speakingBrief(sum, mode, lang, { json: false }), text = b.system + "\n\n" + b.user;
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setManual(text); }
  }
  const j = state.j, e100 = j && j.errorCount != null && sum.words ? (j.errorCount / sum.words) * 100 : null;
  return (
    <section className="sx-exam">
      <h3>{t(lang, "sx.h.lang")}</h3>
      <p>{t(lang, mode === "interview" ? "sx.langNoteT" : "sx.langNote")}</p>
      {state.k === "done" ? (j ? (
        <div className="sx-ai">
          <p className="sx-verdict is-s">{mode === "interview" ? t(lang, "sx.aiScore", { n: n1(j.score, lang) }) : t(lang, "sx.aiBands", { fc: n1(j.fc, lang), lr: n1(j.lr, lang), gra: n1(j.gra, lang) })}</p>
          {j.why ? <p>{j.why}</p> : null}
          {e100 != null && mode !== "interview" ? <Ruler title={t(lang, "sx.r.errors")} value={Math.round(e100 * 10) / 10} refs={RESEARCH.errors100} /> : null}
          {j.errors.length ? <ul className="sx-fix">{j.errors.map((x, k) => <li key={k}><s>{x.wrong}</s> <b>{x.right}</b>{x.why ? <small>{x.why}</small> : null}</li>)}</ul> : null}
          {j.better.length ? <><p className="sx-fine">{t(lang, "sx.better")}</p><ul className="sx-fix">{j.better.map((x, k) => <li key={k}><span>{x.said}</span> <b>{x.try}</b></li>)}</ul></> : null}
          {j.next.length ? <ol className="sx-tips">{j.next.map((x, k) => <li key={k}>{x}</li>)}</ol> : null}
          <p className="sx-fine">{t(lang, "sx.aiFine")}</p>
        </div>
      ) : <div className="af-ai-out">{state.raw}</div>) : null}
      {state.k === "err" ? <p className="sx-warn"><AlertTriangle size={15} /> {state.m}</p> : null}
      <div className="af-result-row is-left">
        {apiKey && state.k !== "done" ? <button className="af-q-next" disabled={state.k === "busy"} onClick={() => iste(run)}><Sparkles size={15} /> {t(lang, state.k === "busy" ? "common.evaluating" : "sx.aiRun")}</button> : null}
        <button className={apiKey ? "af-ghost" : "af-q-next"} onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />} {t(lang, copied ? "sx.copied" : "sx.copy")}</button>
      </div>{kutu}
      {manual ? <textarea className="af-notes" readOnly value={manual} onFocus={(e) => e.target.select()} /> : null}
    </section>
  );
}

/* ============================================================  RAPOR: Dinle & Tekrarla  */
function RepeatReport({ cfg, set, answers, store, award, onAgain, onBack }) {
  const lang = useLang();
  const [self, setSelf] = useState({});
  const rows = useMemo(() => answers.map((a) => ({ ...a, r: a.text ? alignRepeat(a.target, a.text) : null })), [answers]);
  const auto = rows.some((x) => x.r);
  const score = rows.reduce((s, x, k) => s + (x.r ? x.r.score : self[k] || 0), 0);
  const ready = auto || Object.keys(self).length === rows.length;
  const saved = useRef(false);
  useEffect(() => {
    if (saved.current || !ready) return;
    saved.current = true;
    store.recordSpeaking({ d: Date.now(), m: "repeat", s: cfg.set.id, sc: score });
    store.markDone("speakexam:repeat:" + cfg.set.id); store.touchStreak(); award(Math.max(5, score), score > 0);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const model = (x) => speak(x, { lang: store.state.settings.spkVoice || "en-GB", rate: store.state.settings.rate });
  return (
    <div className="sx-report">
      <p className="sx-verdict">{ready ? t(lang, "sx.rp.score", { s: score }) : t(lang, "sx.rp.self")}</p>
      <p className="sx-fine">{t(lang, auto ? "sx.rp.note" : "sx.rp.selfNote")}</p>
      <ol className="sx-lines">
        {rows.map((x, k) => (
          <li key={k}>
            <div className="sx-line-top">
              <span className="sx-line-s">{x.r ? x.r.score : self[k] ?? "–"}<small>/5</small></span>
              <button className="af-ghost" onClick={() => model(x.target)}><Volume2 size={14} /> {t(lang, "sx.rp.model")}</button>
              {x.url ? <button className="af-ghost" onClick={() => { stopSpeak(); new Audio(x.url).play(); }}><Play size={14} /> {t(lang, "sx.rp.mine")}</button> : null}
            </div>
            <p className="sx-line-t">
              {x.r ? x.r.ops.map((o, i) => (o.t === "ok" ? <span key={i}>{o.w} </span> : o.t === "sub" ? <span key={i} className="is-sub"><s>{o.got}</s> <b>{o.w}</b> </span> : o.t === "del" ? <b key={i} className="is-del">{o.w} </b> : <s key={i} className="is-ins">{o.got} </s>)) : x.target}
            </p>
            {!x.r && auto ? <p className="sx-fine">{t(lang, "sx.rp.none")}</p> : null}
            {!auto ? <div className="sx-chips">{[0, 1, 2, 3, 4, 5].map((n) => <button key={n} className={"sx-chip" + (self[k] === n ? " is-on" : "")} onClick={() => setSelf((s) => ({ ...s, [k]: n }))}>{n}</button>)}</div> : null}
          </li>
        ))}
      </ol>
      {auto ? <p className="sx-legend"><b className="is-del">{t(lang, "sx.rp.lDel")}</b> <span className="is-sub"><s>{t(lang, "sx.rp.lSaid")}</s> <b>{t(lang, "sx.rp.lWant")}</b></span></p> : null}
      <Ipucu i={set.i} />
      <SupportEndCard store={store} />
      <div className="af-result-row">
        <button className="af-q-next" onClick={onAgain}><RotateCcw size={15} /> {t(lang, "sx.again")}</button>
        <button className="af-ghost" onClick={onBack}>{t(lang, "common.backCatalog")}</button>
      </div>
    </div>
  );
}

/* ============================================================  GEÇMİŞ  */
function History({ runs }) {
  const lang = useLang();
  // telefondaki yaklaşık ölçüm ile bilgisayardaki kesin ölçüm aynı çizgide birleşmez
  const all = runs.filter((r) => r.p != null), kind = all.length ? !!all[all.length - 1].a : false;
  const timed = all.filter((r) => !!r.a === kind);
  if (!runs.length) return null;
  const date = (d) => new Date(d).toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { day: "numeric", month: "short" });
  return (
    <section className="sx-hist">
      <h3>{t(lang, "sx.h.hist")}</h3>
      {timed.length >= 2 ? <Trend data={timed.slice(-14)} date={date} /> : null}
      <table>
        <thead><tr><th>{t(lang, "sx.t.date")}</th><th>{t(lang, "sx.t.mode")}</th><th>{t(lang, "sx.t.wpm")}</th><th>{t(lang, "sx.t.pause")}</th></tr></thead>
        <tbody>{[...runs].reverse().slice(0, 8).map((r) => (
          <tr key={r.d}><td>{date(r.d)}</td><td>{t(lang, "sx.m." + r.m)}</td>{r.y ? <td colSpan={2}>{r.m === "repeat" ? t(lang, "kn.h.rep", { s: r.sc }) : t(lang, "kn.h.self", { s: sureMetin(lang, r.sn || 0) })}</td> : r.m === "repeat" ? <td colSpan={2}>{r.sc}/35</td> : <><td>{r.v ?? "–"}</td><td>{r.p != null ? (r.a ? "~" : "") + n1(r.p, lang) : "–"}</td></>}</tr>
        ))}</tbody>
      </table>
    </section>
  );
}
// duraklamanın denemeler boyunca seyri: aşağı inmesi iyi; Bant 8 ortalaması referans çizgisi
function Trend({ data, date }) {
  const lang = useLang();
  const [on, setOn] = useState(null);
  const W = 320, H = 110, L = 8, R = 8, T = 16, B = 16;
  const top = Math.max(5, ...data.map((d) => d.p)) * 1.08;
  const x = (k) => L + (k / (data.length - 1)) * (W - L - R), y = (v) => T + (1 - v / top) * (H - T - B);
  const ref = y(RESEARCH.pause100[8]), cur = on == null ? data.length - 1 : on;
  return (
    <figure className="sx-trend">
      <figcaption>{t(lang, "sx.trend")}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(lang, "sx.trendAria", { a: n1(data[0].p, lang), b: n1(data[data.length - 1].p, lang) })} onMouseLeave={() => setOn(null)}>
        <line x1={L} x2={W - R} y1={ref} y2={ref} className="sx-ref" /><text x={W - R} y={ref + 12} textAnchor="end">{t(lang, "sx.band8avg")}</text>
        <polyline points={data.map((d, k) => `${x(k)},${y(d.p)}`).join(" ")} />
        {data.map((d, k) => <g key={d.d}><circle cx={x(k)} cy={y(d.p)} r={k === cur ? 5 : 3.5} /><rect x={x(k) - 14} y={0} width={28} height={H} onMouseEnter={() => setOn(k)} onClick={() => setOn(k)} /></g>)}
      </svg>
      <p className="sx-fine">{date(data[cur].d)}: {t(lang, "sx.trendPt", { p: n1(data[cur].p, lang), v: data[cur].v ?? "–" })}</p>
    </figure>
  );
}
