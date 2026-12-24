/* ============================================================
   APEXFLOW :: HATA SINIRI
   Bozuk bir içerik kaydı ya da beklenmedik bir hata yalnız o ekranı düşürür;
   uygulamanın geri kalanı ve ilerleme yerinde kalır.
============================================================ */
import React from "react";
import { t } from "./i18n.js";

export class HataSiniri extends React.Component {
  constructor(p) { super(p); this.state = { e: null }; }
  static getDerivedStateFromError(e) { return { e }; }
  componentDidUpdate(eski) { if (eski.yer !== this.props.yer && this.state.e) this.setState({ e: null }); }
  render() {
    if (!this.state.e) return this.props.children;
    const { lang, onHome } = this.props;
    return (
      <div className="af-stage kay-err" role="alert">
        <h1 className="af-modbar-name">{t(lang, "hata.title")}</h1>
        <p>{t(lang, "hata.text")}</p>
        <div className="af-result-row">
          {onHome ? <button className="af-q-next" onClick={onHome}>{t(lang, "common.backCatalog")}</button> : null}
          <button className="af-ghost" onClick={() => window.location.reload()}>{t(lang, "hata.reload")}</button>
        </div>
      </div>
    );
  }
}
