/* ============================================================
   APEXFLOW :: MIC — mikrofon katmanı (Konuşma Sınavı için).
   Bir "take" = tek bir cevap: ses kaydı (yalnız bellekte), canlı
   seviye ve tarayıcının konuşma tanımasıyla yazıya dökme.

   • Ses hiçbir yere kaydedilmez/gönderilmez; sayfa kapanınca silinir.
   • Yazıya dökme tarayıcının kendi servisidir: Chrome sesi Google'ın,
     Safari Apple'ın tanıma servisine iletir. Kullanıcı kapatabilir.
   • Android'de mikrofonu aynı anda hem kayıt hem tanıma kullanamaz:
     orada tanıma öncelikli, zamanlama kelime anlarından yaklaşık.
============================================================ */
import { countWords, vad, peaks, segmentsFromStamps } from "./speech.js";

const win = typeof window !== "undefined" ? window : {};
const SR = win.SpeechRecognition || win.webkitSpeechRecognition || null;
const ANDROID = typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent || "");
const canRecord = () => !!(typeof navigator !== "undefined" && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && win.MediaRecorder && (win.AudioContext || win.webkitAudioContext));

// bu cihazda ne mümkün? (transcribe: kullanıcı yazıya dökmeyi açık bıraktı mı)
export function micPlan(transcribe) {
  const text = !!SR && transcribe;
  const record = canRecord() && !(ANDROID && text);
  return { text, record, canText: !!SR, android: ANDROID, any: text || record };
}

/* ---------- yazıya dökme ---------- */
// Android her ara sonucu birikimli yeni bir "final" olarak verir: "the" · "the story" · "the story is"
function collapse(list) {
  const out = [];
  for (const x of list) {
    const last = out[out.length - 1];
    if (last && x.toLowerCase().startsWith(last.toLowerCase())) out[out.length - 1] = x; else out.push(x);
  }
  return out;
}
function recognizer({ lang, t0, onText, onFatal }) {
  const done = [];              // bitmiş oturumların metni
  let cur = [], interim = "", live = true, rec = null, seen = 0, settle = null, quick = 0;
  const stamps = [];
  const full = () => [...done, ...cur].join(" ").replace(/\s+/g, " ").trim();
  const all = () => (full() + " " + interim).trim();
  function spawn() {
    const born = Date.now();
    rec = new SR();
    rec.lang = lang; rec.continuous = !ANDROID; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const fin = []; let mid = "";
      for (let i = 0; i < e.results.length; i++) {
        const txt = (e.results[i][0].transcript || "").trim();
        if (!txt) continue;
        if (e.results[i].isFinal) fin.push(txt); else mid += " " + txt;
      }
      cur = ANDROID ? collapse(fin) : fin; interim = mid.trim();
      const n = countWords(all());
      if (n > seen) stamps.push((Date.now() - t0) / 1000);
      seen = n;
      onText(full(), interim);
    };
    rec.onerror = (e) => {
      if (["not-allowed", "service-not-allowed", "language-not-supported"].includes(e.error)) { live = false; onFatal(e.error); }
      else if (e.error === "network") { live = false; onFatal("network"); }
    };
    rec.onend = () => {
      if (interim) cur.push(interim);       // oturum "final" vermeden kapandıysa son parçayı kaybetme
      done.push(...cur); cur = []; interim = "";
      quick = Date.now() - born < 400 ? quick + 1 : 0;
      if (live && quick < 5) setTimeout(() => { if (live) { try { spawn(); } catch { live = false; } } else if (settle) settle(); }, 80);
      else if (settle) settle();
    };
    rec.start();
  }
  spawn();
  return {
    stamps,
    stop: () => new Promise((res) => {
      let over = false;
      const end = () => { if (over) return; over = true; res(all()); };
      settle = end; live = false;
      try { rec.stop(); } catch { end(); }
      setTimeout(end, 1800);                // servis cevap vermezse elimizdekiyle devam et
    }),
    kill: () => { live = false; try { rec.abort(); } catch { /* zaten kapalı */ } },
  };
}

/* ---------- mikrofon oturumu ---------- */
export async function openMic({ transcribe = true, lang = "en-US" } = {}) {
  const plan = micPlan(transcribe);
  let stream = null, ctx = null, analyser = null, buf = null, take = null, closed = false;
  if (plan.record) {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    ctx = new (win.AudioContext || win.webkitAudioContext)();
    if (ctx.state === "suspended") await ctx.resume();
    analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    buf = new Float32Array(analyser.fftSize);
  } else if (plan.android && canRecord()) {
    // Android'de yalnız tanıma çalışacak; izin penceresi yine de ilk sorudan önce çıksın
    (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((x) => x.stop());
  }
  // 0..1 arası anlık ses seviyesi; kayıt yoksa (Android) son kelimeden bu yana geçen süreye bakar
  function level() {
    if (analyser) {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const db = 10 * Math.log10(sum / buf.length + 1e-12);
      return Math.max(0, Math.min(1, (db + 58) / 42));
    }
    if (take && take.lastWord) { const age = (Date.now() - take.lastWord) / 1000; return age < 1 ? 0.35 + 0.4 * Math.abs(Math.sin(Date.now() / 90)) * (1 - age) : 0.03; }
    return 0.03;
  }
  function start({ onText, onProblem }) {
    const t0 = Date.now();
    take = { t0, lastWord: 0, chunks: [], recorder: null, reco: null, problem: null };
    const mine = take;
    if (stream) {
      const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((x) => win.MediaRecorder.isTypeSupported && win.MediaRecorder.isTypeSupported(x));
      mine.recorder = new win.MediaRecorder(stream, type ? { mimeType: type } : undefined);
      mine.recorder.ondataavailable = (e) => { if (e.data && e.data.size) mine.chunks.push(e.data); };
      mine.recorder.start(1000);
    }
    if (plan.text) {
      try {
        mine.reco = recognizer({
          lang, t0,
          onText: (full, mid) => { mine.lastWord = Date.now(); onText && onText(full, mid); },
          onFatal: (why) => { mine.problem = why; onProblem && onProblem(why); },
        });
      } catch { mine.problem = "start"; onProblem && onProblem("start"); }
    }
  }
  async function stop() {
    const mine = take; if (!mine) return null;
    take = null;
    const dur = (Date.now() - mine.t0) / 1000;
    // kaydı hemen kes, tanımanın son sözünü ondan sonra bekle
    const rec = mine.recorder;
    const cut = rec && rec.state !== "inactive"
      ? new Promise((res) => { rec.onstop = res; rec.stop(); setTimeout(res, 1500); }) : Promise.resolve();
    const text = mine.reco ? await mine.reco.stop() : "";
    await cut;
    let blob = null, segments = [], bars = null, approx = false;
    if (rec) {
      blob = new Blob(mine.chunks, { type: rec.mimeType || "audio/webm" });
      try {
        const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
        const pcm = audio.getChannelData(0);
        segments = vad(pcm, audio.sampleRate).segments;
        bars = peaks(pcm, Math.max(60, Math.min(240, Math.round(audio.duration * 6))));
      } catch { /* çözülemeyen kayıt: aşağıda kelime anlarına düş */ }
    }
    if (!segments.length && mine.reco) { segments = segmentsFromStamps(mine.reco.stamps); approx = segments.length > 0; }
    return { text, dur, segments, bars, approx, url: blob && blob.size ? URL.createObjectURL(blob) : null, problem: mine.problem };
  }
  function close() {
    if (closed) return; closed = true;
    if (take) { if (take.reco) take.reco.kill(); try { take.recorder && take.recorder.stop(); } catch { /* */ } take = null; }
    if (stream) stream.getTracks().forEach((x) => x.stop());
    if (ctx) ctx.close().catch(() => {});
  }
  return { plan, level, start, stop, close };
}

/* ---------- tek kelime ---------- */
/* mikrofonsuz çalışma: hiçbir şey dinlenmez ve ölçülmez, yalnız cevaba ayrılan süre tutulur */
export function micYok() {
  let t0 = 0;
  return { yok: true, plan: { text: false, record: false, canText: false, any: false }, level: () => 0, start: () => { t0 = Date.now(); }, stop: async () => ({ text: "", segments: [], dur: (Date.now() - t0) / 1000 }), close: () => {} };
}
export const tanimaVar = () => !!SR;
// Ses Laboratuvarı: kısa bir dinleme, tarayıcının en olası birkaç tahmini döner
export function dinleBir({ lang = "en-US", sure = 5500 } = {}) {
  let rec = null, bitir = () => {};
  const soz = new Promise((res) => {
    let over = false, tm = null;
    const son = (x) => { if (over) return; over = true; clearTimeout(tm); res(x); };
    bitir = () => { try { rec && rec.abort(); } catch { /* zaten kapalı */ } son({ alts: [], err: "abort" }); };
    tm = setTimeout(() => { try { rec.stop(); } catch { /* */ } setTimeout(() => son({ alts: [], err: "sessiz" }), 1200); }, sure);
    try {
      rec = new SR(); rec.lang = lang; rec.continuous = false; rec.interimResults = false; rec.maxAlternatives = 5;
      rec.onresult = (e) => { const r = e.results[e.results.length - 1]; son({ alts: Array.from(r, (a) => (a.transcript || "").trim()).filter(Boolean), err: null }); };
      rec.onerror = (e) => son({ alts: [], err: e.error }); rec.onend = () => setTimeout(() => son({ alts: [], err: "sessiz" }), 200);
      rec.start();
    } catch { son({ alts: [], err: "start" }); }
  });
  return { soz, dur: () => bitir() };
}
