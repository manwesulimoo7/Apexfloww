/* ============================================================
   APEXFLOW :: DENETLE — puan vermeden geri bildirim parçaları
   Uyarilar: yazi.js'in bulduğu "kontrol et" noktaları.
   OzDenetim: öğrencinin kendi cevabını tek tek ölçtüğü sorular.
============================================================ */
import React, { useState } from "react";
import { useLang, t, pick } from "./i18n.js";
import { Bicim } from "./calis.jsx";

export const CEVAP = [["1", "yz.yes"], ["2", "yz.partly"], ["3", "yz.no"]];
export function Soruluk({ x, v, sec }) {
  const lang = useLang(), ad = pick(lang, ...x);
  return <div className="yz-zs" role="radiogroup" aria-label={ad}><p>{ad}</p><div className="af-seg">{CEVAP.map(([k, y]) => <button key={k} role="radio" aria-checked={v === k} className={"af-seg-btn" + (v === k ? " is-on" : "")} onClick={() => sec(k)}>{t(lang, y)}</button>)}</div></div>;
}
export function OzDenetim({ l }) {
  const [z, setZ] = useState({});
  return <div className="yz-z">{l.map((x, i) => <Soruluk key={i} x={x} v={z[i]} sec={(k) => setZ({ ...z, [i]: k })} />)}</div>;
}
export function Uyarilar({ l, bos }) {
  const lang = useLang();
  if (!l.length) return <p className="lead">{t(lang, bos || "yz.checkNone")}</p>;
  return <ul className="yz-u">{l.map((x) => <li key={x.id}><p className="en" lang="en">{x.soz.slice(0, 3).map((s, i) => <mark key={i}>{s}</mark>)}{x.soz.length > 3 ? <small> +{x.soz.length - 3}</small> : null}</p><p><Bicim>{pick(lang, ...x.ne)}</Bicim></p></li>)}</ul>;
}
