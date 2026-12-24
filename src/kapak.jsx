/* ============================================================
   APEXFLOW :: KAPAK — her kitaba bir çini pano
   30 birimlik karolar aynalanarak dizilir. Desenler İznik dağarcığından:
   yaprak, halka, dalga, çintemani topu, lale, karanfil, yıldız, balık pulu.
============================================================ */
import React from "react";
import { COVER } from "./theme.js";

const yildiz = (c, r, r2) => "M" + Array.from({ length: 16 }, (_, i) => { const a = (Math.PI / 8) * i - Math.PI / 2, q = i % 2 ? r2 : r; return `${(c + q * Math.cos(a)).toFixed(1)} ${(c + q * Math.sin(a)).toFixed(1)}`; }).join("L") + "Z";
/* p = [zemin, ana, ikinci, vurgu]; her karo 0..30 kare içinde çizilir, köşesi (0,0) motifin göbeği sayılır */
const K = {
  yaprak: (p) => [<path key="a" d="M0 0Q28 2 30 30Q2 28 0 0Z" fill={p[1]} />, <path key="b" d="M5 5Q17 8 25 25" stroke={p[0]} strokeWidth="1.6" fill="none" />, <circle key="c" r="5.5" fill={p[3]} />],
  halka: (p) => [28, 21, 14, 7].map((r, i) => <circle key={r} r={r} fill={i % 2 ? p[0] : i ? p[2] : p[1]} />),
  yay: (p) => [27, 20, 13].map((r, i) => <circle key={r} r={r} fill="none" stroke={i === 1 ? p[2] : p[1]} strokeWidth="3.4" />).concat(<circle key="o" r="5" fill={p[3]} />),
  dalga: (p) => [4, 14, 24].map((y, i) => <path key={y} d={`M-1 ${y}C5 ${y - 7} 10 ${y - 7} 15 ${y}S25 ${y + 7} 31 ${y}`} fill="none" stroke={i === 1 ? p[2] : p[1]} strokeWidth="3" />),
  top: (p) => [<circle key="a" cx="15" cy="15" r="11.5" fill={p[1]} />, <circle key="b" cx="15" cy="18.2" r="7.4" fill={p[0]} />, <circle key="c" cx="15" cy="20.4" r="3.4" fill={p[3]} />],
  yildiz: (p) => [<path key="a" d={yildiz(15, 14.5, 9.6)} fill={p[1]} />, <path key="b" d={yildiz(15, 8.4, 5.2)} fill={p[2]} />, <circle key="c" cx="15" cy="15" r="2.4" fill={p[3]} />],
  lale: (p) => [<path key="s" d="M15 30C15 24 14 21 15 17" stroke={p[2]} strokeWidth="2.2" fill="none" />, <path key="y" d="M15 29C9 28 5 23 4 17C10 19 14 23 15 29ZM15 29C21 28 25 23 26 17C20 19 16 23 15 29Z" fill={p[2]} />,
    <path key="l" d="M15 1C18 6 19 9 18.4 12L24 4C25 11 21.5 18 15 18.6C8.5 18 5 11 6 4L11.6 12C11 9 12 6 15 1Z" fill={p[1]} />, <circle key="n" cx="15" cy="13.4" r="1.9" fill={p[3]} />],
  karanfil: (p) => [<path key="f" d="M15 27L3 12L6.5 11L5 6L10 7.5L11 2.5L15 6L19 2.5L20 7.5L25 6L23.5 11L27 12Z" fill={p[1]} />, <path key="i" d="M15 24L8.5 13.5L12 14L12 10.5L15 12.5L18 10.5L18 14L21.5 13.5Z" fill={p[3]} />, <path key="s" d="M15 26V30" stroke={p[2]} strokeWidth="2.4" />],
  pul: (p) => [<circle key="a" cx="15" cy="0" r="15" fill={p[2]} />, <circle key="b" cx="15" cy="0" r="11" fill={p[0]} />, <circle key="c" cx="15" cy="0" r="7" fill={p[1]} />, <circle key="d" cx="0" cy="15" r="15" fill={p[1]} opacity="0" />, <path key="e" d="M0 15A15 15 0 0 0 15 30A15 15 0 0 0 30 15" fill="none" stroke={p[1]} strokeWidth="2.4" />],
  baklava: (p) => [<path key="a" d="M15 0L30 15L15 30L0 15Z" fill={p[1]} />, <path key="b" d="M15 7L23 15L15 23L7 15Z" fill={p[2]} />, <circle key="c" cx="15" cy="15" r="2.6" fill={p[0]} />],
  ucgen: (p) => [<path key="a" d="M0 30L15 4L30 30Z" fill={p[1]} />, <path key="b" d="M8.6 15L15 4L21.4 15L18 18.5L15 15L12 18.5Z" fill={p[3]} />],
  yelpaze: (p) => [<path key="a" d="M0 0H30A30 30 0 0 1 0 30Z" fill={p[1]} />, ...[1, 2, 3, 4].map((i) => <path key={i} d={`M0 0L${(30 * Math.cos((Math.PI / 10) * i)).toFixed(1)} ${(30 * Math.sin((Math.PI / 10) * i)).toFixed(1)}`} stroke={p[0]} strokeWidth="1.7" />), <circle key="c" r="9" fill={p[3]} />],
  goz: (p) => [<path key="a" d="M1 15Q15 1 29 15Q15 29 1 15Z" fill={p[1]} />, <circle key="b" cx="15" cy="15" r="6.4" fill={p[2]} />, <circle key="c" cx="15" cy="15" r="2.8" fill={p[0]} />],
  bos: () => [],
};
const KOSE = new Set(["yaprak", "halka", "yay", "yelpaze"]);      // göbeği köşede olanlar 2x2 aynalanır

/* dizilişler: (satır, sütun) -> hangi motif */
const DIZ = {
  duz: () => 0, dama: (r, c) => (r + c) % 2, serit: (r) => r % 2, orta: (r, c) => (r === 1 || r === 2) && (c === 1 || c === 2) ? 1 : 0,
};
/* kitap -> [palet, motif 1, motif 2, diziliş] */
const DESEN = {
  hoca: ["turkuaz", "karanfil", "top", "dama"], kolay: ["yaldiz", "yaprak", "yaprak", "duz"],
  tavsan: ["zumrut", "lale", "bos", "dama"], ezop: ["yaldiz", "goz", "ucgen", "serit"], mutluprens: ["beyaz", "yelpaze", "yelpaze", "duz"], oz: ["zumrut", "baklava", "baklava", "duz"],
  andersen: ["beyaz", "yildiz", "bos", "dama"], grimm: ["mercan", "ucgen", "lale", "serit"], binbirgece: ["kobalt", "yildiz", "top", "dama"], kelt: ["zumrut", "halka", "halka", "duz"], alice: ["leylak", "baklava", "goz", "dama"], orman: ["yaldiz", "yaprak", "yaprak", "duz"],
  magi: ["mercan", "yildiz", "yildiz", "duz"], maymunpencesi: ["gece", "karanfil", "bos", "dama"], sariduvar: ["yaldiz", "karanfil", "lale", "dama"], baykus: ["beyaz", "goz", "dalga", "serit"], rip: ["turkuaz", "ucgen", "dalga", "serit"], canterville: ["leylak", "top", "bos", "dama"], ohenry: ["mercan", "baklava", "top", "dama"],
  sherlock: ["kobalt", "yay", "yay", "duz"], anilar: ["turkuaz", "yay", "yay", "duz"], baskerville: ["gece", "goz", "dalga", "serit"], brown: ["beyaz", "baklava", "top", "dama"],
  dracula: ["gece", "top", "top", "duz"], frankenstein: ["turkuaz", "yildiz", "goz", "orta"], jekyll: ["mercan", "halka", "halka", "duz"], poe: ["gece", "yaprak", "yaprak", "duz"], carmilla: ["mercan", "karanfil", "karanfil", "duz"], burgu: ["leylak", "yay", "yay", "duz"], operadaki: ["gece", "yelpaze", "yelpaze", "duz"],
  zaman: ["kobalt", "halka", "halka", "duz"], dunyalar: ["mercan", "yildiz", "top", "dama"], gorunmez: ["beyaz", "yay", "yay", "duz"], merkez: ["yaldiz", "halka", "halka", "duz"],
  hazine: ["turkuaz", "dalga", "top", "serit"], vahset: ["beyaz", "ucgen", "ucgen", "duz"], beyazdis: ["kobalt", "ucgen", "yildiz", "serit"], seksen: ["yaldiz", "dalga", "yildiz", "serit"], karaguzel: ["leylak", "pul", "pul", "duz"],
  gatsby: ["gece", "yelpaze", "top", "orta"], gurur: ["zumrut", "karanfil", "karanfil", "duz"], dorian: ["mercan", "yaprak", "yaprak", "duz"], umutlar: ["turkuaz", "pul", "pul", "duz"], yilbasi: ["kobalt", "yildiz", "yildiz", "duz"], kadinlar: ["mercan", "lale", "lale", "duz"], bahce: ["kobalt", "lale", "karanfil", "dama"],
  prenses: ["leylak", "yelpaze", "yelpaze", "duz"], anne: ["zumrut", "yaprak", "yaprak", "duz"], demiryolu: ["turkuaz", "baklava", "dalga", "serit"], sogutler: ["beyaz", "dalga", "lale", "serit"],
  dunyatarihi: ["yaldiz", "yildiz", "baklava", "dama"], bilim: ["gece", "halka", "halka", "duz"], ermis: ["leylak", "yaprak", "yaprak", "duz"],
};
export const desenler = () => Object.keys(DESEN);
const karma = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export function desenOf(id) {
  if (DESEN[id]) return DESEN[id];
  const h = karma(id), m = Object.keys(K).filter((k) => k !== "bos"), p = Object.keys(COVER);   // listede olmayan yeni kitap: adından türeyen sabit desen
  return [p[h % p.length], m[(h >> 3) % m.length], m[(h >> 7) % m.length], ["duz", "dama", "serit"][(h >> 11) % 3]];
}
export const paletOf = (id) => COVER[desenOf(id)[0]];

export const Panel = React.memo(function Panel({ id, rows = 4, cols = 4 }) {
  const [pal, a, b, d] = desenOf(id), p = COVER[pal], f = DIZ[d];
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const k = f(r, c) ? b : a, x = c * 30, y = r * 30;
    // göbeği köşede olan motifler dört yöne aynalanır: dört karo bir çiçek olur
    const tr = KOSE.has(k) ? `translate(${x + (c % 2 ? 0 : 30)} ${y + (r % 2 ? 0 : 30)}) scale(${c % 2 ? 1 : -1} ${r % 2 ? 1 : -1})` : `translate(${x} ${y})`;
    cells.push(<g key={r + "-" + c} clipPath={`url(#k-${id})`} transform={tr}>{K[k](p)}</g>);
  }
  return (
    <svg className="kap-p" viewBox={`0 0 ${cols * 30} ${rows * 30}`} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs><clipPath id={"k-" + id}><rect width="30" height="30" /></clipPath></defs>
      <rect width={cols * 30} height={rows * 30} fill={p[0]} />{cells}
      <path d={Array.from({ length: cols - 1 }, (_, i) => `M${(i + 1) * 30} 0V${rows * 30}`).join("") + Array.from({ length: rows - 1 }, (_, i) => `M0 ${(i + 1) * 30}H${cols * 30}`).join("")} stroke={p[0]} strokeWidth=".9" />
    </svg>
  );
});

/* Kapak: üstte pano, altta ad ve yazar. pct verilirse alt kenarda okuma çizgisi */
export function Cover({ b, pct = 0, className = "" }) {
  const p = paletOf(b.id);
  return (
    <span className={"kap " + className} style={{ background: p[0], color: p[1] }}>
      <Panel id={b.id} />
      <span className="kap-t"><b>{b.ad}</b><small>{(b.ye || b.yazar).split(",")[0]}</small></span>
      {pct > 0 ? <i className="kap-pct" style={{ width: Math.max(4, pct) + "%", background: p[3] }} /> : null}
    </span>
  );
}
