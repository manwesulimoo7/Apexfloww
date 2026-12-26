/* ============================================================
   APEXFLOW :: HAFTALIK KART — haftanın çini panosu, paylaşılacak bir görsel
   1080x1350 tuvale çizilir: düzey, üç top (soru, gün, seri), hafta dalgası
   ve her hafta değişen bir desen. Hiçbir şey sunucuya gitmez.
============================================================ */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Share2, Download, X } from "lucide-react";
import { dayKey, liveStreak } from "./lib.js";
import { levelMeta } from "./catalog.js";
import { useLang, t, pick, rankFor } from "./i18n.js";
import { LIGHT, STAGE } from "./theme.js";
import { crescent, wavePath } from "./cini.jsx";
import { Panel, desenler } from "./kapak.jsx";
import { useKapat, odakla } from "./kelime.jsx";

const W = 1080, H = 1350, KENAR = 72;
export function haftaVerisi(state, now = new Date()) {
  const gun = Array.from({ length: 7 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i); return { d, n: (state.weeklyLog || {})[dayKey(d.getTime())] || 0 }; });
  return { gun, soru: gun.reduce((a, x) => a + x.n, 0), aktif: gun.filter((x) => x.n > 0).length, seri: liveStreak(state, dayKey(now.getTime())) };
}
/* her hafta başka bir pano; aynı hafta herkeste aynı */
export const haftaDeseni = (now = new Date()) => { const l = desenler(); return l[Math.floor((now.getTime() / 86400000 + 3) / 7) % l.length]; };

function ciz(c, svg, { state, lang, v, goal }) {
  const g = c.getContext("2d"), S = '"Gabarito",system-ui,sans-serif', say = (n) => n.toLocaleString(lang === "en" ? "en-GB" : "tr-TR"), yaz = (s, x, y, f, renk, hiza = "left") => { g.font = f; g.fillStyle = renk; g.textAlign = hiza; g.fillText(s, x, y); };
  g.clearRect(0, 0, W, H); g.fillStyle = LIGHT.hero; g.fillRect(0, 0, W, H); g.textBaseline = "alphabetic";
  // üst satır: logo ve tarih aralığı
  g.save(); g.translate(KENAR, 62); g.scale(1.75, 1.75); g.fillStyle = STAGE["on-hero"];
  for (const [x, y] of [[20, 10.5], [11, 24], [29, 24]]) g.fill(new Path2D(`M${x - 7.5} ${y}a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0zM${x - 4.6} ${y + 2.1}a4.6 4.6 0 1 1 9.2 0a4.6 4.6 0 1 1 -9.2 0z`), "evenodd");
  g.strokeStyle = STAGE["hero-turq"]; g.lineWidth = 2.6; g.lineCap = "round"; g.stroke(new Path2D("M2 36c4.5-4 7.5-4 12 0s7.5 4 12 0 7.5-4 12 0")); g.restore();
  yaz("ApexFlow", KENAR + 92, 118, `700 46px ${S}`, STAGE["on-hero"]);
  const tarih = (d, o) => d.toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", o), a = v.gun[0].d, b = v.gun[6].d;
  yaz(`${tarih(a, a.getMonth() === b.getMonth() ? { day: "numeric" } : { day: "numeric", month: "long" })} - ${tarih(b, { day: "numeric", month: "long" })}`, W - KENAR, 116, `500 36px ${S}`, STAGE["on-hero-2"], "right");
  const sigan = (s, x, y, kalin, boy) => { g.font = `${kalin} ${boy}px ${S}`; yaz(s, x, y, `${kalin} ${Math.min(boy, Math.floor((boy * 405) / g.measureText(s).width))}px ${S}`, STAGE["on-hero"]); };   // soldaki topa değmeden sığdırır
  // düzey; seviyesini belirlememiş kullanıcıda uydurma düzey yerine unvan
  if (state.level) {
    const meta = levelMeta(state.level);
    yaz(state.level, KENAR - 14, 470, `800 330px ${S}`, STAGE["on-hero"]);
    sigan(pick(lang, meta.label, meta.label_en), KENAR, 548, 600, 50);
  } else {
    yaz(t(lang, "krn.rank"), KENAR, 400, `600 44px ${S}`, STAGE["on-hero-2"]); sigan(rankFor(state.xp, lang), KENAR - 3, 480, 800, 110);
  }
  // üç top
  const R = 122, ri = 91, top = [[754, 292, say(v.soru), t(lang, "krn.q"), v.soru / Math.max(1, goal * 7)], [622, 520, v.aktif + "/7", t(lang, "krn.d"), v.aktif / 7], [886, 520, say(v.seri), t(lang, "krn.s"), v.seri / 30]];
  for (const [x, y, n, ad, p] of top) {
    g.save(); g.translate(x, y); g.fillStyle = LIGHT["hero-2"]; g.fill(new Path2D(crescent(R, ri, 1)), "evenodd");
    if (p > 0) { g.fillStyle = STAGE["hero-turq"]; g.fill(new Path2D(crescent(R, ri, Math.min(1, Math.max(0.03, p)))), "evenodd"); }
    g.strokeStyle = STAGE["on-hero-2"]; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); g.beginPath(); g.arc(0, R - ri, ri, 0, 7); g.stroke();
    yaz(n, 0, 48, `800 ${n.length > 4 ? 54 : 68}px ${S}`, STAGE["on-hero"], "center"); yaz(ad, 0, 88, `500 ${ad.length > 7 ? 27 : 32}px ${S}`, STAGE["on-hero-2"], "center"); g.restore();
  }
  // hafta dalgası
  const en = W - KENAR * 2, k = en / 358, { d, now } = wavePath(v.gun, goal);
  g.save(); g.translate(KENAR, 672); g.scale(k, k * 1.08); g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 3; g.strokeStyle = STAGE["on-hero-2"]; g.globalAlpha = 0.55; g.save(); g.translate(0, 10); g.stroke(new Path2D(d)); g.restore();
  g.globalAlpha = 1; g.lineWidth = 5; g.strokeStyle = STAGE["hero-turq"]; g.stroke(new Path2D(d)); g.fillStyle = STAGE["hero-gold"]; g.beginPath(); g.arc(now[0], now[1], 6.5, 0, 7); g.fill(); g.restore();
  v.gun.forEach((x, i) => yaz(tarih(x.d, { weekday: "narrow" }), KENAR + ((i + 0.5) * en) / 7, 930, `${i === 6 ? 700 : 500} 34px ${S}`, i === 6 ? STAGE["on-hero"] : STAGE["on-hero-2"], "center"));
  // tek cümle
  const cumle = state.okunan > 0 ? t(lang, "krn.read", { n: say(state.okunan) }) : t(lang, "krn.xp", { n: say(state.xp) });
  yaz(cumle, KENAR, 1030, `700 46px ${S}`, STAGE["on-hero"]);
  yaz(typeof window !== "undefined" ? window.location.host || "ApexFlow" : "", KENAR, 1082, `500 32px ${S}`, STAGE["on-hero-2"]);
  if (svg) g.drawImage(svg, 0, 1130, W, 220);
}

export function KarneDugmesi({ store }) {
  const lang = useLang(), [acik, setAcik] = useState(false), kapa = useKapat(acik, () => setAcik(false));
  return (<><button className="af-ghost krn-b" onClick={() => setAcik(true)}><Share2 size={16} /> {t(lang, "krn.open")}</button>{acik ? <Karne store={store} lang={lang} kapa={kapa} /> : null}</>);
}
function Karne({ store, lang, kapa }) {
  const { state } = store, tuval = useRef(null), pano = useRef(null), [hazir, setHazir] = useState(false), [paylasir, setPaylasir] = useState(false);
  const v = useMemo(() => haftaVerisi(state), []), goal = (state.dailyGoal && state.dailyGoal.target) || 20, desen = useMemo(() => haftaDeseni(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let ok = true;
    (async () => {
      try { await Promise.all([document.fonts.load('800 100px "Gabarito"'), document.fonts.load('500 40px "Gabarito"', "ğşİı")]); } catch { /* sistem yazısıyla çizilir */ }
      const s = pano.current && pano.current.querySelector("svg"); let im = null;
      if (s) { const kop = s.cloneNode(true); kop.setAttribute("xmlns", "http://www.w3.org/2000/svg"); kop.setAttribute("width", W); kop.setAttribute("height", 220); im = await new Promise((res) => { const x = new Image(); x.onload = () => res(x); x.onerror = () => res(null); x.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(kop)); }); }
      if (!ok || !tuval.current) return;
      ciz(tuval.current, im, { state, lang, v, goal }); setHazir(true);
      try { setPaylasir(!!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"], { type: "image/png" })], "x.png", { type: "image/png" })] }))); } catch { /* indirme kalır */ }
    })();
    return () => { ok = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const resim = () => new Promise((res) => tuval.current.toBlob(res, "image/png"));
  const ad = "apexflow-" + dayKey() + ".png";
  const indir = async () => { const u = URL.createObjectURL(await resim()), a = document.createElement("a"); a.href = u; a.download = ad; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  const paylas = async () => { try { await navigator.share({ files: [new File([await resim()], ad, { type: "image/png" })] }); } catch (e) { if (e && e.name !== "AbortError") indir(); } };
  return (
    <div className="af-modal-overlay" onClick={kapa}><div className="af-modal krn" role="dialog" aria-modal="true" aria-label={t(lang, "krn.title")} tabIndex={-1} ref={odakla} onClick={(e) => e.stopPropagation()}>
      <button className="af-modal-x" onClick={kapa} aria-label={t(lang, "common.close")}><X size={18} /></button>
      <h2>{t(lang, "krn.title")}</h2>
      <canvas ref={tuval} width={W} height={H} role="img" aria-label={t(lang, "krn.alt", { q: v.soru, d: v.aktif, s: v.seri })} />
      <span ref={pano} hidden><Panel id={desen} rows={2} cols={10} /></span>
      <p className="fine">{t(lang, "krn.note")}</p>
      <div className="af-result-row">{paylasir ? <button className="af-q-next" disabled={!hazir} onClick={paylas}><Share2 size={17} /> {t(lang, "krn.share")}</button> : null}<button className={paylasir ? "af-ghost" : "af-q-next"} disabled={!hazir} onClick={indir}><Download size={17} /> {t(lang, "krn.save")}</button></div>
    </div></div>
  );
}
