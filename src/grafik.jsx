/* ============================================================
   APEXFLOW :: GRAFİK — yazma görevlerinin görselleri
   Çizim, tablo ve örnek cevap denetimi aynı veriden (kaynak/yazma.json) okur;
   böylece grafikteki sayı ile cevaptaki sayı ayrışamaz. Ölçü kutunun gerçek
   genişliğinden gelir: yazılar her ekranda en az 13 piksel kalır.
============================================================ */
import React, { useState, useRef, useLayoutEffect } from "react";
import { ArrowDown, LineChart, Disc3, Droplets, Factory, FlaskConical, Grid3x3, Layers, Navigation, Newspaper, Repeat, Table2, Truck } from "lucide-react";
import { useLang, t } from "./i18n.js";

const RENK = (i) => `var(--g${(i % 5) + 1})`, KESIK = [null, "8 5", "2 5"];   // renk + çizgi biçimi + işaret: üçü birden
const kip = (x, a, b) => Math.max(a, Math.min(b, x));
function useGen() {
  const r = useRef(null), [w, setW] = useState(0);
  useLayoutEffect(() => { const el = r.current; if (!el) return; setW(Math.floor(el.clientWidth)); const o = new ResizeObserver(() => setW(Math.floor(el.clientWidth))); o.observe(el); return () => o.disconnect(); }, []);
  return [r, w];
}
/* daire, kare, üçgen; çizginin üstünde ayrı dursun diye zemin renginde bir halka */
function Isaret({ i, x, y, r = 5 }) {
  const o = { fill: RENK(i), stroke: "var(--panel)", strokeWidth: 2 };
  if (i % 3 === 0) return <circle cx={x} cy={y} r={r} {...o} />;
  if (i % 3 === 1) return <rect x={x - r} y={y - r} width={2 * r} height={2 * r} rx="1" {...o} />;
  return <path d={`M${x} ${y - r - 1}L${x + r + 1} ${y + r}L${x - r - 1} ${y + r}Z`} {...o} />;
}
const Anahtar = ({ g, cizgi }) => (
  <ul className="gr-a">{g.s.map(([ad], i) => <li key={ad}><svg width={cizgi ? 34 : 14} height="14" aria-hidden="true">{cizgi ? <><line x1="1" x2="33" y1="7" y2="7" stroke={RENK(i)} strokeWidth="2.5" strokeDasharray={KESIK[i % 3] || undefined} /><Isaret i={i} x={17} y={7} r={4.5} /></> : <rect width="14" height="14" rx="3" fill={RENK(i)} />}</svg><span className="en">{ad}</span></li>)}</ul>
);
/* üstüne gelinen ya da dokunulan yerin değerleri; ok tuşlarıyla da gezilir */
function useYer(n, yerBul) {
  const [at, setAt] = useState(null), f = (e) => { const k = e.currentTarget.getBoundingClientRect(); setAt(kip(yerBul(e.clientX - k.left), 0, n - 1)); };
  return [at, { tabIndex: 0, onPointerMove: f, onPointerDown: f, onPointerLeave: (e) => { if (e.pointerType === "mouse") setAt(null); }, onBlur: () => setAt(null), onKeyDown: (e) => { const y = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (y) { e.preventDefault(); setAt((a) => kip(a == null ? 0 : a + y, 0, n - 1)); } else if (e.key === "Escape") setAt(null); } }];
}
const Kutucuk = ({ g, at, x, w, bicim }) => <div className="gr-k" role="status" style={{ left: kip(x, 82, w - 82) }}><b>{g.x[at]}</b>{g.s.map(([ad, v], i) => <span key={ad}><i style={{ background: RENK(i) }} /><em>{ad}</em><strong>{bicim(v[at])}</strong></span>)}</div>;
const adimlar = ([a, b, d]) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, i) => Math.round((a + i * d) * 100) / 100);

function Cizgi({ g, w }) {
  const H = w < 420 ? 250 : 300, L = 34, R = 8, T = 10, B = 30, bas = L + 12, son = w - R - 12, n = g.x.length, X = (i) => bas + ((son - bas) * i) / (n - 1), [y0, y1] = g.eksen, Y = (v) => T + (H - T - B) * (1 - (v - y0) / (y1 - y0)), ond = g.eksen[2] % 1 ? 1 : 0, bicim = (v) => v.toFixed(1);
  const [at, olay] = useYer(n, (x) => Math.round(((x - bas) / (son - bas)) * (n - 1)));
  return (
    <div className="gr-c"><Anahtar g={g} cizgi />
      <div className="gr-y">
        <svg width={w} height={H} role="img" aria-label={t(useLang(), "gr.aria", { ad: g.ad })} {...olay}>
          {adimlar(g.eksen).map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className={v === y0 ? "gr-t" : "gr-g"} /><text x={L - 7} y={Y(v) + 4.5} textAnchor="end">{v.toFixed(ond)}</text></g>)}
          {g.x.map((x, i) => <text key={x} x={X(i)} y={H - 9} textAnchor="middle">{x}</text>)}
          {at != null ? <line x1={X(at)} x2={X(at)} y1={T} y2={H - B} className="gr-i" /> : null}
          {g.s.map(([ad, v], i) => <g key={ad} className="gr-s"><path d={"M" + v.map((y, k) => `${X(k)} ${Y(y)}`).join("L")} fill="none" stroke={RENK(i)} strokeWidth="2.5" strokeLinejoin="round" strokeDasharray={KESIK[i % 3] || undefined} />{v.map((y, k) => <Isaret key={k} i={i} x={X(k)} y={Y(y)} r={at === k ? 6.5 : 5} />)}</g>)}
        </svg>
        {at != null ? <Kutucuk g={g} at={at} x={X(at)} w={w} bicim={bicim} /> : null}
      </div>
    </div>
  );
}
function Sutun({ g, w }) {
  const H = w < 420 ? 260 : 300, L = 34, R = 4, T = 18, B = 30, n = g.x.length, ad = (w - L - R) / n, k = g.s.length, en = Math.min(24, (ad - 12) / k - 2), [y0, y1] = g.eksen, Y = (v) => T + (H - T - B) * (1 - (v - y0) / (y1 - y0)), X = (i, j) => L + ad * i + (ad - k * (en + 2) + 2) / 2 + j * (en + 2);
  const [at, olay] = useYer(n, (x) => Math.floor((x - L) / ad)), cubuk = (x, y, h) => { const r = Math.min(4, h); return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + en - r}Q${x + en} ${y} ${x + en} ${y + r}V${y + h}Z`; };
  return (
    <div className="gr-c"><Anahtar g={g} />
      <div className="gr-y">
        <svg width={w} height={H} role="img" aria-label={t(useLang(), "gr.aria", { ad: g.ad })} {...olay}>
          {adimlar(g.eksen).map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} className={v === y0 ? "gr-t" : "gr-g"} /><text x={L - 7} y={Y(v) + 4.5} textAnchor="end">{v}</text></g>)}
          {at != null ? <rect x={L + ad * at + 2} y={T - 14} width={ad - 4} height={H - B - T + 14} className="gr-v" /> : null}
          {g.x.map((x, i) => <text key={x} x={L + ad * (i + 0.5)} y={H - 9} textAnchor="middle">{x}</text>)}
          {g.s.map(([a, v], j) => <g key={a} className="gr-s">{v.map((y, i) => <g key={i}><path d={cubuk(X(i, j), Y(y), Y(y0) - Y(y))} fill={RENK(j)} /><text x={X(i, j) + en / 2} y={Y(y) - 5} textAnchor="middle" className="gr-d">{y}</text></g>)}</g>)}
        </svg>
        {at != null ? <Kutucuk g={g} at={at} x={L + ad * (at + 0.5)} w={w} bicim={(v) => v + "%"} /> : null}
      </div>
    </div>
  );
}
function Pasta({ g, w }) {
  const yan = w >= 560, pw = yan ? Math.floor(w / 2) : w, r = kip((pw - 180) / 2, 58, 84), H = 2 * r + 66, cx = pw / 2, cy = H / 2, nokta = (a, q) => [cx + q * Math.sin(a), cy - q * Math.cos(a)];
  return (
    <div className={"gr-p" + (yan ? " is-yan" : "")}>{g.s.map(([ad, v]) => {
      const T = v.reduce((a, b) => a + b, 0); let a = 0;
      const d = v.map((x, i) => { const b = a, c = (a += (x / T) * 2 * Math.PI), m = (b + c) / 2, [x1, y1] = nokta(b, r), [x2, y2] = nokta(c, r), [tx, ty] = nokta(m, r + 12), s = Math.sin(m); return { i, x, yol: `M${cx} ${cy}L${x1} ${y1}A${r} ${r} 0 ${c - b > Math.PI ? 1 : 0} 1 ${x2} ${y2}Z`, tx, ty: ty + (Math.cos(m) > 0.75 ? -10 : Math.cos(m) < -0.75 ? 6 : -3), yer: s > 0.25 ? "start" : s < -0.25 ? "end" : "middle" }; });
      return <figure key={ad}><figcaption className="en">{ad}</figcaption><svg width={pw} height={H} role="img" aria-label={`${ad}: ${g.x.map((x, i) => x + " " + v[i] + "%").join(", ")}`}>{d.map((z) => <g key={z.i} className="gr-s"><path d={z.yol} fill={RENK(z.i)} stroke="var(--panel)" strokeWidth="2.5" /><text x={z.tx} y={z.ty} textAnchor={z.yer}><tspan>{g.x[z.i]}</tspan><tspan x={z.tx} dy="16" className="gr-d">{z.x}%</tspan></text></g>)}</svg></figure>;
    })}</div>
  );
}
/* dar ekrana sığsın diye çizgi grafikte yıllar sütun, ötekilerde diziler sütun olur */
export function Tablo({ g }) {
  const lang = useLang(), dik = g.tip === "sutun" || g.tip === "pasta", bas = dik ? g.s.map((x) => x[0]) : g.x, sat = dik ? g.x.map((x, i) => [x, g.s.map((s) => s[1][i])]) : g.s, bir = g.tip === "cizgi" ? (v) => v.toFixed(1) : (v) => v;
  return (
    <div className="ds-t gr-tab"><table><caption className="sr">{g.ad}, {g.birim}</caption>
      <thead><tr><th scope="col"><span className="sr">{t(lang, "gr.item")}</span></th>{bas.map((x) => <th key={x} scope="col" className="en">{x}</th>)}</tr></thead>
      <tbody>{sat.map(([ad, v]) => <tr key={ad}><th scope="row" className="en">{ad}</th>{v.map((x, i) => <td key={i}>{bir(x)}</td>)}</tr>)}{g.toplam ? <tr className="gr-top"><th scope="row" className="en">Total</th>{g.x.map((_, i) => <td key={i}>{g.s.reduce((a, s) => a + s[1][i], 0)}</td>)}</tr> : null}</tbody></table></div>
  );
}

const SIMGE = { toplama: Newspaper, ayirma: Layers, kamyon: Truck, tank: FlaskConical, temizleme: Droplets, elek: Grid3x3, merdane: Factory, rulo: Disc3 };
function Surec({ g }) {
  return (
    <div className="sc-k"><ol className="sc">{g.a.map(([s, ad, not], i) => { const I = SIMGE[s] || Layers; return <li key={i}><span className="sc-n">{i + 1}</span><I size={26} aria-hidden="true" /><p className="en"><b>{ad}</b><small>{not}</small></p>{i < g.a.length - 1 ? <ArrowDown size={20} className="sc-o" aria-hidden="true" /> : null}</li>; })}</ol>
      {g.dongu ? <p className="sc-d en"><Repeat size={20} aria-hidden="true" /> The paper is used and collected again: back to stage 1</p> : null}</div>
  );
}

/* harita: birim, kutunun yüzde biri. Yön, öğenin orta noktasından hesaplanır */
const yon = ([, x, y, w, h]) => { const a = x + w / 2, b = y + h / 2, d = b < 26 ? "north" : b > 58 ? "south" : "", k = a < 36 ? "west" : a > 64 ? "east" : ""; return w > 90 ? (d ? "along the " + d : "across the middle") : d && k ? `${d}-${k}` : d || k || "centre"; };
/* kay: yazıyı ortadan [sağa, aşağı] kaydırır (üstüne harf gelen yerlerde) */
function Yer({ o: [tip, x, y, w, h, ad], s, kay }) {
  const X = x * s, Y = y * s, W = w * s, Hh = h * s, cx = X + W / 2, cy = Y + Hh / 2, sig = Math.max(1, Math.floor((tip === "iskele" ? 200 : W - 6) / 7.1)), soz = !ad ? [] : ad.length <= sig ? [ad] : ad.split(" "), yazi = (tx, ty, an = "middle") => <text x={tx} y={ty - (soz.length - 1) * 8 + 4.5} textAnchor={an}>{soz.map((z, i) => <tspan key={i} x={tx} dy={i ? 16 : 0}>{z}</tspan>)}</text>;
  if (tip === "deniz") return <g><rect x={X} y={Y} width={W} height={Hh} className="hr-deniz" />{(ad && w >= 40 ? [0.28, 0.76] : []).map((q, i) => <path key={i} className="hr-dalga" d={Array.from({ length: 6 }, (_, k) => `M${X + W * (0.05 + k * 0.165 + i * 0.05)} ${Y + Hh * q}q${s * 1.6} ${-s * 1.6} ${s * 3.2} 0t${s * 3.2} 0`).join("")} />)}{ad ? w < 40 ? yazi(cx, cy) : <><rect x={X + W * 0.2 - 34} y={cy - 11} width="68" height="22" className="hr-deniz" />{yazi(X + W * 0.2, cy)}</> : null}</g>;
  if (tip === "yol") return <g><rect x={X} y={Y} width={W} height={Hh} className="hr-yol" />{yazi(cx, cy)}</g>;
  if (tip === "iskele") return <g><rect x={X + W} y={Y + Hh * 0.78 - 10} width="40" height="20" className="hr-deniz" /><rect x={X} y={Y} width={W} height={Hh} className="hr-iskele" />{yazi(X + W + 6, Y + Hh * 0.78, "start")}</g>;
  const agac = tip === "orman" ? Array.from({ length: Math.max(2, Math.round(w / 6)) * (h > 16 ? 2 : 1) }, (_, k) => { const n = Math.max(2, Math.round(w / 6)); return [X + (W * ((k % n) + 0.5)) / n, k < n ? Y + s * 2.6 : Y + Hh - s * 2.6]; }) : [];
  const cizgi = tip === "tarla" ? Array.from({ length: 7 }, (_, k) => X + (W * (k + 0.5)) / 7) : tip === "otopark" ? Array.from({ length: 6 }, (_, k) => X + (W * (k + 1)) / 7) : [];
  const ev = tip === "ev" ? Array.from({ length: Math.max(3, Math.round(w / 7)) * (h > 16 ? 2 : 1) }, (_, k) => { const n = Math.max(3, Math.round(w / 7)); return [X + (W * ((k % n) + 0.5)) / n, h > 16 ? (k < n ? Y + s * 4 : Y + Hh - s * 3) : Y - s * 0.2]; }) : [];
  return (
    <g><rect x={X} y={Y} width={W} height={Hh} rx="3" className={"hr-" + (tip === "otel" ? "bina" : tip)} />
      {cizgi.map((a, k) => <line key={k} x1={a} x2={a} y1={tip === "otopark" ? Y + Hh * 0.72 : Y + 5} y2={Y + Hh - (tip === "otopark" ? 0 : 5)} className="hr-serit" />)}
      {agac.map(([a, b], k) => <circle key={k} cx={a} cy={b} r={s * 1.7} className="hr-agac" />)}
      {ev.map(([a, b], k) => <path key={k} d={`M${a - s * 1.7} ${b + s}v${-s * 1.4}l${s * 1.7} ${-s * 1.5}l${s * 1.7} ${s * 1.5}v${s * 1.4}z`} className="hr-dam" />)}
      {tip === "tarla" ? <rect x={cx - 36} y={cy - 11} width="72" height="22" className="hr-tarla2" /> : null}{kay ? yazi(cx + kay[0], cy + kay[1]) : yazi(cx, tip === "ev" && h <= 16 ? cy + s * 1.2 : tip === "otopark" ? cy - s * 1.2 : tip === "orman" && h <= 16 ? cy + s * 2.3 : cy)}</g>
  );
}
function Harita({ g, w }) {
  const W = Math.min(w, 470), s = W / 100;
  return <div className="hr">{g.k.map(([ad, l]) => <figure key={ad} style={{ width: W }}><figcaption><b className="en">{ad}</b><span className="hr-k"><Navigation size={15} aria-hidden="true" /> N</span></figcaption><svg width={W} height={72 * s} role="img" aria-label={`${ad}: ${l.map((o) => o[5] + " (" + yon(o) + ")").join(", ")}`}><rect width={W} height={72 * s} className="hr-kara" />{l.map((o, i) => <Yer key={i} o={o} s={s} />)}</svg></figure>)}</div>;
}
/* dinleme planı: yerler çizilir, sorulan noktalar harfle durur. sec: seçilen harfler (dolu görünür) */
export function Plan({ g, sec = [] }) {
  const lang = useLang(), [r, w] = useGen(), W = Math.min(w, 470), s = W / 100, nokta = ([, x, y]) => yon(["", x, y, 0, 0]);
  const kaydir = ([tip, x, y, ow, oh, ad]) => {                            // harf yazının üstüne gelmesin: önce yerin içinde, olmazsa hemen dışında boş yer
    if (!ad || tip === "deniz" || tip === "iskele") return null; const g = ad.length * 7.1, cx = (x + ow / 2) * s, cy = (y + oh / 2) * s, ic = (oh * s) / 2, yan = Math.max(0, (ow * s - g) / 2 - 3);
    const bos = ([a, b]) => cx + a - g / 2 > 0 && cx + a + g / 2 < W && cy + b > 8 && cy + b < 72 * s - 6 && !harfler.some(([, nx, ny]) => Math.abs(nx * s - cx - a) < g / 2 + 15 && Math.abs(ny * s - cy - b) < 21);
    if (bos([0, 0])) return null; return [[-yan, 0], [yan, 0], [0, 9 - ic], [0, ic - 9], [-yan, 9 - ic], [yan, 9 - ic], [0, -ic - 10], [0, ic + 11]].find(bos) || null;
  }, harfler = g.n;
  return (
    <figure className="pl" ref={r}><figcaption><b className="en">{g.ad}</b>{/room/i.test(g.ad) ? null : <span className="hr-k"><Navigation size={15} aria-hidden="true" /> N</span>}</figcaption>
      {w ? <svg width={W} height={72 * s} role="img" aria-label={t(lang, "dy.plan", { a: g.o.filter((o) => o[5]).map((o) => `${o[5]} (${yon(o)})`).join(", "), b: g.n.map((n) => `${n[0]} (${nokta(n)})`).join(", ") })}>
        <rect width={W} height={72 * s} className="hr-kara" />{g.o.map((o, i) => <Yer key={i} o={o} s={s} kay={kaydir(o)} />)}
        {g.n.map(([h, x, y]) => <g key={h} className={"pl-h" + (sec.includes(h) ? " is-on" : "")}><circle cx={x * s} cy={y * s} r="13" /><text x={x * s} y={y * s + 5} textAnchor="middle">{h}</text></g>)}
      </svg> : null}</figure>
  );
}
const Liste = ({ g }) => <div className="hr-l">{g.k.map(([ad, l]) => <div key={ad}><b className="en">{ad}</b><ul className="en">{l.map((o, i) => <li key={i}>{o[5]} <small>({yon(o)})</small></li>)}</ul></div>)}</div>;

export function Gorsel({ g }) {
  const lang = useLang(), [r, w] = useGen(), [tab, setTab] = useState(false), cizim = { cizgi: Cizgi, sutun: Sutun, pasta: Pasta, harita: Harita }[g.tip];
  return (
    <div className="gr" data-gorsel={g.tip}>
      <p className="gr-b en">{g.ad}</p><p className="gr-u en">{g.birim}</p>
      <div ref={r}>{g.tip === "tablo" ? <Tablo g={g} /> : g.tip === "surec" ? <Surec g={g} /> : tab ? (g.tip === "harita" ? <Liste g={g} /> : <Tablo g={g} />) : w ? React.createElement(cizim, { g, w }) : null}</div>
      <div className="gr-f">{cizim ? <button className="af-ghost" aria-pressed={tab} onClick={() => setTab(!tab)}>{tab ? <LineChart size={16} /> : <Table2 size={16} />} {t(lang, tab ? "gr.chart" : g.tip === "harita" ? "gr.list" : "gr.table")}</button> : null}<span className="fine">{t(lang, "gr.kurgu")}</span></div>
    </div>
  );
}
