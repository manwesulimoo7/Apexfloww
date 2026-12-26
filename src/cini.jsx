/* ============================================================
   APEXFLOW :: ÇİNTEMANİ — üç top + dalga.
   Osmanlı sanatının ana motiflerinden biri; bizde "Apex" (üst üste
   duran üç top) ve "Flow" (dalga). Süs olarak değil, gösterge olarak
   kullanılır: toplar bugünü, dalga haftayı, sınavda da sesini gösterir.
============================================================ */
import { useEffect, useState } from "react";
import { useLang, t } from "./i18n.js";

export function Mark({ size = 32 }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {[[20, 10.5], [11, 24], [29, 24]].map(([x, y]) => (
        <path key={x} fillRule="evenodd" d={`M${x - 7.5} ${y}a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0 -15 0zM${x - 4.6} ${y + 2.1}a4.6 4.6 0 1 1 9.2 0a4.6 4.6 0 1 1 -9.2 0z`} />
      ))}
      <path className="mark-w" d="M2 36c4.5-4 7.5-4 12 0s7.5 4 12 0 7.5-4 12 0" />
    </svg>
  );
}

const TAU = Math.PI * 2;
// dış daire ile ona alttan teğet iç daire arasındaki hilal; ilerledikçe saat yönünde boyanır
export function crescent(r, ri, p) {
  const off = r - ri;
  if (p >= 0.999) return `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0zM${-ri} ${off}a${ri} ${ri} 0 1 1 ${2 * ri} 0a${ri} ${ri} 0 1 1 ${-2 * ri} 0z`;
  const a = Math.PI / 2 + TAU * p, big = p > 0.5 ? 1 : 0, f = (n) => n.toFixed(2);
  return `M0 ${r}A${r} ${r} 0 ${big} 1 ${f(r * Math.cos(a))} ${f(r * Math.sin(a))}L${f(ri * Math.cos(a))} ${f(off + ri * Math.sin(a))}A${ri} ${ri} 0 ${big} 0 0 ${r}Z`;
}
// ekrana gelişte sıfırdan yerine dolar (hareketi azalt açıksa doğrudan yerinde)
function useFill() {
  const still = typeof window === "undefined" || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [k, setK] = useState(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    let id, t0;
    const step = (now) => { t0 = t0 || now; const x = Math.min(1, (now - t0) / 700); setK(1 - (1 - x) ** 3); if (x < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return k;
}
const SPOT = [[110, 48], [54, 144], [166, 144]];
/* items: [{ v, goal, label }] — tam üç tane: tepe, sol, sağ */
export function Balls({ items }) {
  const lang = useLang();
  const k = useFill(), r = 47, ri = 35;
  return (
    <svg className="balls" viewBox="0 0 220 194" role="img" aria-label={t(lang, "home.today") + ": " + items.map((x) => `${x.label} ${x.v}/${x.goal}`).join(", ")}>
      {items.map((x, i) => {
        const done = x.v >= x.goal;
        return (
          <g key={x.label} transform={`translate(${SPOT[i]})`} className={"ball" + (done ? " is-done" : "")}>
            <path className="ball-track" fillRule="evenodd" d={crescent(r, ri, 1)} />
            {x.v > 0 ? <path className="ball-fill" fillRule="evenodd" d={crescent(r, ri, Math.min(1, x.v / x.goal) * k)} /> : null}
            <circle className="ball-rim" r={r} /><circle className="ball-rim" r={ri} cy={r - ri} />
            {done ? <path className="ball-ok" d="M-9 7l6 6 12-13" /> : <text className="ball-n" y="14">{x.v}</text>}
            <text className="ball-l" y="31">{x.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* üç kelimelik küme logonun kendisidir: her top bir kelime, dolan hilal üç görevden kaçının bilindiği; üçü de dolunca dalga da boyanır */
export function Uclu({ d, size = 32, ad }) {
  return (
    <svg className={"uclu" + (d.every((x) => x >= 3) ? " is-tam" : "")} width={size} height={size} viewBox="0 0 40 40" {...(ad ? { role: "img", "aria-label": ad } : { "aria-hidden": true })}>
      {[[20, 10.5], [11, 24], [29, 24]].map(([x, y], i) => <g key={x} transform={`translate(${x} ${y})`}><path className="uc-i" fillRule="evenodd" d={crescent(7.5, 4.3, 1)} />{d[i] ? <path className="uc-d" fillRule="evenodd" d={crescent(7.5, 4.3, Math.min(1, d[i] / 3))} /> : null}</g>)}
      <path className="uc-w" d="M2 36c4.5-4 7.5-4 12 0s7.5 4 12 0 7.5-4 12 0" />
    </svg>
  );
}

/* haftanın dalgası: her gün bir tepe, yüksekliği o günkü soru sayısı */
export function wavePath(days, goal) {
  const W = 358, y0 = 56, s = W / days.length;
  const pts = days.flatMap((d, i) => [[i * s, y0], [i * s + s / 2, y0 - 9 - 37 * Math.min(1, d.n / goal)]]).concat([[W, y0]]);
  const d = pts.reduce((p, [x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = pts[i - 1], m = ((a + x) / 2).toFixed(1); return `${p}C${m} ${b.toFixed(1)} ${m} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }, "");
  return { W, s, d, now: pts[pts.length - 2] };
}
/* days: 7 gün, eskiden yeniye [{ n, letter }] */
export function WeekWave({ days, goal, label }) {
  const { W, s, d, now } = wavePath(days, goal);
  return (
    <svg className="wave" viewBox={`0 0 ${W} 88`} role="img" aria-label={label}>
      <path className="wave-b" d={d} transform="translate(0 10)" /><path className="wave-a" d={d} />
      <circle className="wave-now" cx={now[0]} cy={now[1]} r="5.5" />
      {days.map((x, i) => <text key={i} className={i === days.length - 1 ? "is-now" : ""} x={(i + 0.5) * s} y="85">{x.letter}</text>)}
    </svg>
  );
}

/* Oturum ilerlemesi: optik form gibi, her soru bir top. hist: [doğru mu] (null: boş bırakıldı) */
export function Dots({ n, at, hist }) {
  if (n < 2) return null;
  if (n > 24) return <span className="bar" aria-hidden="true"><i style={{ width: (hist.length / n) * 100 + "%" }} /></span>;
  return (
    <div className="dots" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <i key={i} className={i < hist.length ? (hist[i] ? "is-ok" : hist[i] === null ? "is-skip" : "is-no") : i === at ? "is-now" : ""} />)}
    </div>
  );
}
