/* ============================================================
   APEXFLOW :: STYLES — "Çini"
   Biçim dili üç parça: karo (kare, ince derz), top (daire), dalga.
   Renkler theme.js'ten gelir; burada hex yazma, değişken kullan.
   Yazı: Gabarito arayüz, Literata İngilizce metin (.en).
============================================================ */
import React from "react";
import { themeVars, stageVars, PAINT_INK } from "./theme.js";
import gab from "./fonts/gabarito.woff2";
import gabTr from "./fonts/gabarito-tr.woff2";
import lit from "./fonts/literata.woff2";
import litTr from "./fonts/literata-tr.woff2";

const TR = "U+011E-011F,U+0130,U+015E-015F";
const face = (name, w, a, b) => [[a, "U+0000-00FF,U+0131,U+0152-0153,U+2000-206F,U+20AC,U+2122,U+2212"], [b, TR]]
  .map(([u, r]) => `@font-face{font-family:"${name}";src:url(${u}) format("woff2");font-weight:${w};font-display:swap;unicode-range:${r};}`).join("");
const LV = [1, 2, 3, 4, 5, 6];
const LVN = ["A1", "A2", "B1", "B2", "C1", "C2"];

const CSS = `
${face("Gabarito", "400 800", gab, gabTr)}${face("Literata", "400 700", lit, litTr)}
.af-root{${stageVars}${themeVars("dark")}
  --ink:${PAINT_INK}; --r:7px; --rb:8px; --grout:3px;
  --sans:"Gabarito",ui-rounded,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  --serif:"Literata",Georgia,"Times New Roman",serif;
  color-scheme:dark; min-height:100vh; min-height:100dvh; display:flex; flex-direction:column;
  background:var(--bg); color:var(--txt); font:400 16px/1.5 var(--sans);
  overflow-x:clip; -webkit-text-size-adjust:100%; -webkit-font-smoothing:antialiased; overflow-wrap:break-word; accent-color:var(--act);}
.af-root.is-light{${themeVars("light")}color-scheme:light;}
.af-root *,.af-root *::before,.af-root *::after{box-sizing:border-box;}
:where(.af-root) :is(h1,h2,h3,p,ul,ol,figure){margin:0; padding:0;}
:where(.af-root) :is(ul,ol){list-style:none;}
:where(.af-root) :is(h1,h2,h3){font-weight:700; line-height:1.2; letter-spacing:-.012em; text-wrap:balance;}
:where(.af-root) h2{font-size:22px;} :where(.af-root) h3{font-size:18px;}
:where(.af-root) button{font:inherit; color:inherit; background:none; border:0; padding:0; text-align:inherit; cursor:pointer; -webkit-tap-highlight-color:transparent;}
:where(.af-root) button:disabled{cursor:default;}
:where(.af-root) :is(input,textarea,select){font:inherit; color:inherit;}
:where(.af-root) svg{flex:none;}
.af-root :is(button,a,input,textarea,select,summary):focus-visible{outline:3px solid var(--act); outline-offset:2px;}
.af-root :is(.hud,.hero,.sx-run) :is(button,textarea):focus-visible{outline-color:var(--on-hero);}
.af-root ::selection{background:var(--act); color:var(--act-ink);}
.sr{position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap;}
.en{font-family:var(--serif);}
.lead{color:var(--txt2); max-width:62ch; text-wrap:pretty;} .lead b{color:var(--txt); font-weight:600;}
.fine{color:var(--txt2); font-size:14.5px; line-height:1.45;}
${LV.map((i) => `.cv${i}{--c:var(--cv${i});--ci:var(--ci${i});}`).join("")}
${["kelime", "gramer", "okuma", "ses", "yazma", "sinav"].map((k) => `.p-${k}{--p:var(--p-${k});}`).join("")}
.disc{width:42px; height:42px; border-radius:50%; background:var(--p,var(--panel3)); color:var(--ink); display:grid; place-items:center; flex:none;}
.disc.is-rec{background:var(--bad); color:var(--on-state);}
.lvdot{width:38px; height:38px; border-radius:50%; background:var(--c); color:var(--ci); display:grid; place-items:center; font-weight:700; font-size:15px; line-height:1; flex:none;}
.bar,.af-task-bar{display:block; height:8px; border-radius:4px; background:var(--panel3); overflow:hidden;}
.bar i,.af-task-bar i{display:block; height:100%; border-radius:4px; background:var(--turq); transition:width .5s cubic-bezier(.2,.8,.2,1);}
.bar.is-gold i{background:var(--gold);}

/* ---------- düğmeler ---------- */
.af-q-next,.af-next,.af-start-big,.af-support-cta,.af-support-card-cta,.af-mock-pickbtn{
  display:inline-flex; align-items:center; justify-content:center; gap:9px; min-height:48px; padding:11px 22px; border-radius:var(--rb);
  background:var(--act); color:var(--act-ink); font-size:17px; font-weight:700; line-height:1.2; text-decoration:none; transition:background-color .15s,transform .12s;}

:is(.af-q-next,.af-next,.af-start-big,.af-mock-pickbtn,.hero-cta,.af-srs-grade):active:not(:disabled){transform:scale(.98);}
.af-q-next:disabled{background:var(--panel3); color:var(--txt2);}
.af-ghost,.af-next.ghost,.af-score-btn,.af-transcript-toggle,.af-place-skip,.af-wl-more,.af-focus-end,.af-xray,.af-pswbtn{
  display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:44px; padding:9px 16px; border-radius:var(--rb);
  background:var(--panel); color:var(--act-txt); box-shadow:inset 0 0 0 1.5px var(--edge); font-size:16px; font-weight:600; line-height:1.2;}

:is(.af-ghost,.af-score-btn):disabled{color:var(--txt3); box-shadow:inset 0 0 0 1.5px var(--line);}
.af-xray-on,.af-pswbtn-on,.af-score-btn.is-ai{background:var(--act-soft); box-shadow:inset 0 0 0 2px var(--act);}
.af-seg{display:inline-flex; flex-wrap:wrap; border-radius:var(--rb); box-shadow:inset 0 0 0 1.5px var(--edge); background:var(--panel); padding:3px;}
.af-seg-btn{padding:7px 13px; border-radius:5px; font-size:15px; font-weight:500; color:var(--txt2); min-height:34px;}
.af-seg-btn.is-on{background:var(--act); color:var(--act-ink); font-weight:600;}

/* ---------- üst şerit ---------- */
.hud{position:sticky; top:0; z-index:30; background:var(--hero); color:var(--on-hero);}
.hud-row{max-width:1080px; margin:0 auto; height:56px; padding:0 10px 0 16px; display:flex; align-items:center; gap:4px;}
.hud-brand{display:inline-flex; align-items:center; gap:9px; margin-right:auto; font-size:20px; font-weight:700; letter-spacing:-.015em;}
.mark{fill:var(--on-hero);} .mark-w{fill:none; stroke:var(--hero-turq); stroke-width:3; stroke-linecap:round;}
.hud-stat{position:relative; display:inline-flex; align-items:center; gap:5px; padding:0 7px; font-size:17px; font-weight:600; font-variant-numeric:tabular-nums;}
.hud-stat.is-gold svg{fill:var(--hero-gold); stroke:var(--hero-gold);}
.hud-ic{width:42px; height:42px; border-radius:50%; display:grid; place-items:center;}
.hud-combo{display:inline-flex; align-items:center; gap:6px; height:34px; padding:0 13px; border-radius:17px; background:var(--hero-2); font-size:17px; font-weight:700; font-variant-numeric:tabular-nums;}
.hud-combo em{font-style:normal; font-size:14px;} .hud-combo.is-idle{background:none; color:var(--on-hero-2);}
.hud-combo.is-flow{background:var(--hero-gold); color:var(--ink); animation:afPop .35s ease;}
.hud-gain{position:absolute; right:7px; top:-15px; font-size:15px; line-height:1.2; color:var(--hero-gold); font-weight:700; animation:afGain .9s ease forwards;}
.hud-xp{height:3px; background:var(--hero-2);} .hud-xp i{display:block; height:100%; background:var(--hero-gold); transition:width .5s cubic-bezier(.2,.8,.2,1);}
@keyframes afPop{40%{transform:scale(1.06);}}
@keyframes afGain{0%{opacity:0; transform:translateY(7px);}25%,75%{opacity:1; transform:none;}100%{opacity:0;}}

/* ---------- kobalt başlık: toplar bugünü, dalga haftayı gösterir ---------- */
.hero{background:var(--hero); color:var(--on-hero);}
.hero-in{max-width:1080px; margin:0 auto; padding:14px 16px 20px; display:grid; grid-template-columns:minmax(0,1fr) 206px; column-gap:6px;}
.hero-lv h1 b{display:block; font-size:92px; font-weight:800; line-height:.88; letter-spacing:-.045em; margin-left:-4px;}
.hero-lv h1 span{display:block; font-size:21px; font-weight:500; letter-spacing:0; margin:9px 0 4px;}
.hero-link{display:inline-flex; align-items:center; gap:6px; min-height:32px; color:var(--on-hero-2); font-size:15px; text-align:left; text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:3px;}

.hero-goal{display:flex; flex-wrap:wrap; gap:6px; margin-top:10px;} .hero-goal span{width:100%; color:var(--on-hero-2); font-size:15px;}
.hero-goal button{width:38px; height:38px; border-radius:50%; box-shadow:inset 0 0 0 1.5px var(--on-hero-2); display:grid; place-items:center; font-size:16px; font-weight:600;}
.hero-goal .is-on{background:var(--on-hero); color:var(--hero); box-shadow:none;}
.balls{width:100%; height:auto; align-self:end; overflow:visible;}
.ball-track{fill:var(--on-hero); fill-opacity:.16;} .ball-fill{fill:var(--hero-turq);} .is-done .ball-fill{fill:var(--hero-gold);}
.ball-rim{fill:none; stroke:var(--on-hero); stroke-opacity:.55; stroke-width:1.5;}
.ball-ok{fill:none; stroke:var(--on-hero); stroke-width:4; stroke-linecap:round; stroke-linejoin:round;}
.ball text{text-anchor:middle; fill:var(--on-hero);} .ball-n{font-size:25px; font-weight:700;} .ball .ball-l{font-size:14px; fill:var(--on-hero-2);}
.hero-week{grid-column:1/-1; margin-top:4px;} .hero-week p{color:var(--on-hero-2); font-size:15px; margin-top:4px;}
.wave{display:block; width:100%; height:auto; overflow:visible;}
.wave path{fill:none; stroke-linecap:round;} .wave-a{stroke:var(--hero-turq); stroke-width:5;} .wave-b{stroke:var(--on-hero); stroke-opacity:.36; stroke-width:3;}
.wave text{text-anchor:middle; font-size:13.5px; fill:var(--on-hero-2);} .wave .is-now{fill:var(--on-hero); font-weight:700;}
.wave-now{fill:var(--hero-gold); stroke:var(--hero); stroke-width:3;}
.hero-cta{grid-column:1/-1; margin-top:14px; min-height:64px; padding:11px 18px; border-radius:var(--rb); background:var(--on-hero); color:var(--ink); display:flex; align-items:center; justify-content:space-between; gap:14px; transition:transform .12s;}
.hero-cta b{display:block; font-size:19px; font-weight:700; line-height:1.25;} .hero-cta small{display:block; font-size:15px; line-height:1.3; color:var(--plate-2);} .hero-cta svg{color:var(--plate-act);}
.hero.is-pulse .balls{animation:afPop .5s ease 2;}

/* ---------- ana ekran ---------- */
.home,.place{flex:1;}
.home-in{max-width:1080px; margin:0 auto; padding:14px 16px 10px;}
.today{display:grid; grid-template-columns:1fr 1fr; gap:8px;}
.today button{display:flex; align-items:center; gap:10px; min-height:50px; padding:8px 12px; border-radius:var(--rb); background:var(--panel); font-weight:500; line-height:1.2;}
.today button>span{width:30px; height:30px; border-radius:50%; background:var(--panel2); display:grid; place-items:center; flex:none;}
.today .is-done{color:var(--txt2);} .today .is-done>span{background:var(--gold); color:var(--ink);}
.today-done{display:flex; align-items:center; gap:8px; margin-top:10px; color:var(--gold-txt); font-weight:600;}
.spk{width:100%; margin-top:8px; display:flex; align-items:center; gap:13px; padding:13px 14px 13px 12px; border-radius:var(--rb); background:var(--panel);}
.spk-t{flex:1; min-width:0;} .spk b{display:block; font-size:18px; font-weight:700; line-height:1.25;} .spk small{display:block; font-size:15px; line-height:1.35; color:var(--txt2);} .spk>svg{color:var(--act-txt);}

.tabs{display:grid; grid-template-columns:1fr 1fr; margin:24px 0 20px; border-bottom:2px solid var(--line);}
.tabs button{padding:9px 6px 11px; margin-bottom:-2px; border-bottom:4px solid transparent; text-align:center; font-size:18px; font-weight:600; color:var(--txt2);}
.tabs .is-on{color:var(--txt); border-color:var(--act);}
.lvs{display:flex; justify-content:space-between; gap:4px; max-width:520px; margin-bottom:14px;}
.lvb{display:flex; flex-direction:column; align-items:center; gap:8px; font-size:17px; font-weight:700; line-height:1;}
.lvb>span{width:48px; height:48px; border-radius:50%; background:var(--c); color:var(--ci); display:grid; place-items:center;}
.lvb.is-on>span{box-shadow:0 0 0 3px var(--bg),0 0 0 6px var(--act);}
.lvb small{font-size:13.5px; font-weight:500; color:var(--txt3); font-variant-numeric:tabular-nums;} .lvb small.is-you{color:var(--txt); font-weight:700;}
.group{margin-top:26px;} .group h2{margin-bottom:10px;}
.wall{display:flex; flex-wrap:wrap; gap:var(--grout); padding:var(--grout); border-radius:var(--r); background:var(--line);}
.tile{flex:1 1 calc(50% - var(--grout)); min-width:140px; display:flex; flex-direction:column; gap:12px; padding:14px; min-height:128px; border-radius:4px; background:var(--panel);}
.tile b{display:block; font-size:17px; font-weight:600; line-height:1.22;} .tile small{display:block; margin-top:3px; font-size:14.5px; line-height:1.35; color:var(--txt2);}
.tile:last-child:nth-child(odd){flex-direction:row; align-items:center; min-height:0;}
.exams{display:grid; gap:10px;}
.exam{border-radius:var(--r); background:var(--panel); overflow:hidden;}
.exam-top{position:relative; width:100%; display:grid; gap:4px; padding:16px 48px 16px 16px;}
.exam-h{display:flex; flex-wrap:wrap; align-items:baseline; gap:2px 12px;} .exam-h b{font-size:25px; font-weight:700; line-height:1.15; letter-spacing:-.02em;}
.exam-h em{font-style:normal; font-weight:600; color:var(--act-txt);} .exam-b{color:var(--txt2); line-height:1.45;} .exam-top small{font-size:14.5px; color:var(--txt3);}
.exam-x{position:absolute; right:16px; top:20px; color:var(--act-txt); transition:transform .2s;} .is-open .exam-x{transform:rotate(90deg);}
.exam .wall{border-radius:0;} .exam.is-locked{opacity:.7;}
.exam-f{display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; padding:0 16px 14px;}
.focus{margin-top:38px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px 24px;} .focus-b{display:flex; flex-wrap:wrap; gap:8px;}
.af-report,.af-badges,.settings{margin-top:38px;}
.xpbox{margin-top:12px; padding:14px 16px; border-radius:var(--r); background:var(--panel);}
.xpbox p{display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:0 12px; margin-bottom:9px; color:var(--txt2);} .xpbox b{font-size:21px; color:var(--txt);} .xpbox small{display:block; margin-top:9px; font-size:14.5px; line-height:1.4; color:var(--txt2);}
.af-report-focus{display:flex; align-items:center; gap:7px; margin-top:14px; color:var(--txt2);} .af-report-focus b{color:var(--txt);}
.af-report-list{display:grid; gap:14px; margin-top:18px;}
.af-report-row,.af-mock-bd-row{display:grid; grid-template-columns:1fr auto; gap:6px 12px; align-items:baseline;} .af-report-row .bar,.af-mock-bd-row .af-task-bar{grid-column:1/-1;}
.af-report-acc,.af-mock-bd-score{color:var(--txt2); font-size:15px; font-variant-numeric:tabular-nums;} .af-report-acc b{color:var(--txt); margin-left:6px;}
.af-rep-weak{margin-top:22px;} .af-rep-weak-head{font-size:18px; font-weight:700;} .af-rep-weak-note{color:var(--txt2); margin:2px 0 10px;}
.af-rep-weak-row{width:100%; display:flex; align-items:center; gap:10px; padding:12px 14px; margin-top:var(--grout); border-radius:4px; background:var(--panel);} .af-rep-weak-title{flex:1; font-weight:600;} .af-rep-weak-acc{color:var(--bad-txt); font-weight:600;}
.af-badges h2 span,.af-badges h3 span{color:var(--txt2); font-weight:500; font-variant-numeric:tabular-nums;}
.af-badge-cat{margin-top:24px;} .af-badges-grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(102px,1fr)); gap:18px 8px; margin:16px 0;}
.af-badge{text-align:center;} .af-badge-ic{width:52px; height:52px; margin:0 auto 9px; border-radius:50%; display:grid; place-items:center; background:var(--panel2); color:var(--txt3);}
.af-badge.is-got .af-badge-ic{background:var(--gold); color:var(--ink);}
.af-badge b{display:block; font-size:15px; font-weight:600; line-height:1.22;} .af-badge small{display:block; margin-top:3px; font-size:13.5px; line-height:1.3; color:var(--txt2);} .af-badge:not(.is-got) b{color:var(--txt2); font-weight:500;}
.set-row{display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px 16px; padding:12px 0; border-bottom:1.5px solid var(--line);}
.set-more{padding:14px 0;} .set-more summary{cursor:pointer; font-weight:600; color:var(--act-txt);} .set-more label{display:block; margin:16px 0 6px; font-weight:600;}
.set-more input,.af-wl-search{display:block; width:100%; margin-top:6px; padding:11px 13px; border:1.5px solid var(--edge); border-radius:var(--rb); background:var(--panel); font-size:16px; font-weight:400;} ::placeholder{color:var(--txt3); opacity:1;}
.set-more .af-ghost{margin-top:12px;} .set-sup{margin-top:18px; display:grid; gap:10px; justify-items:start; color:var(--txt2);}
.af-foot{width:100%; max-width:1080px; margin:26px auto 0; padding:0 16px 30px; color:var(--txt2); font-size:14px; line-height:1.45;}

/* ---------- seviye tespiti ---------- */
.place-hero .hero-in{display:block; padding-bottom:22px;} .place-bar{display:flex; align-items:center; justify-content:space-between;}
.place-hero h1{font-size:34px; line-height:1.08; letter-spacing:-.025em; margin:24px 0 10px;} .place-hero p{max-width:58ch; color:var(--on-hero-2); margin-bottom:8px;}
.place-lang{display:flex; gap:2px;} .place-lang button{min-width:42px; height:36px; border-radius:18px; text-align:center; font-weight:600; color:var(--on-hero-2);} .place-lang .is-on{background:var(--hero-2); color:var(--on-hero);}
.place-res h1 b{display:block; font-size:110px; font-weight:800; line-height:.92; letter-spacing:-.05em; margin-left:-5px;} .place-res h1{margin-top:6px;} .place-res>p:first-child{margin-top:26px;}
.place-res .hero-cta{width:100%; max-width:440px; margin-top:18px;}
.place .home-in{padding-top:20px;} .place .af-mcq,.place .rows{max-width:720px; margin-inline:auto;}
.af-place-actions{display:flex; flex-wrap:wrap; align-items:center; gap:10px;} .af-place-actions>*{margin-top:18px;}
.af-q-tag{color:var(--txt2); margin-bottom:4px;}

/* ---------- modül kabuğu ---------- */
.af-stage{flex:1; width:100%; max-width:1080px; margin:0 auto; padding:14px 16px 24px;}
.af-stage>.af-modbar,.af-substage{max-width:720px; margin-inline:auto;}
.af-modbar{display:flex; align-items:center; gap:12px; margin-bottom:20px;}
.af-back{width:42px; height:42px; border-radius:50%; background:var(--p,var(--panel3)); color:var(--ink); display:grid; place-items:center; flex:none;}
.af-modbar-title{min-width:0;} .af-modbar-name{font-size:20px; line-height:1.2;} .af-modbar-sub{display:block; margin-top:1px; color:var(--txt2); font-size:15px; line-height:1.3;}
.af-modbar-right{margin-left:auto; flex:none;} .af-modbar-count,.af-forge-count{color:var(--txt2); font-weight:600; font-variant-numeric:tabular-nums;}
.af-clock,.af-ti-clock,.af-mock-clock{display:inline-flex; align-items:center; gap:6px; font-size:18px; font-weight:700; font-variant-numeric:tabular-nums;}
.af-clock-warn,.af-ti-clock.is-up,.af-mock-clock.is-low{color:var(--bad-txt);}
.rows{display:grid; gap:var(--grout); padding:var(--grout); border-radius:var(--r); background:var(--line);}
.row{width:100%; display:flex; align-items:center; gap:13px; padding:12px 14px 12px 12px; border-radius:4px; background:var(--panel);}
.row-t{flex:1; min-width:0;} .row-t b{display:block; font-size:17px; font-weight:600; line-height:1.3;} .row-t b.en{font-size:16px; font-weight:600;} .row-t small{display:block; margin-top:2px; font-size:14.5px; line-height:1.35; color:var(--txt2);} .row-t .bar{margin-top:8px; height:6px;}
.row-go{color:var(--txt3);} .row-ok{width:26px; height:26px; border-radius:50%; background:var(--gold); color:var(--ink); display:grid; place-items:center; flex:none;}
.af-empty{display:flex; align-items:center; gap:10px; padding:14px 16px; margin-bottom:12px; border-radius:var(--r); background:var(--panel2);}
.af-tp-section{margin-bottom:28px;} .af-tp-head{display:flex; align-items:baseline; gap:10px; margin-bottom:10px; font-size:22px; font-weight:700;} .af-tp-label{font-size:17px; font-weight:500; color:var(--txt2);}
.af-tp-meta{display:flex; flex-wrap:wrap; align-items:center; gap:12px; margin-top:16px; color:var(--txt2);} .af-tp-accv{color:var(--txt); font-weight:600;}

/* ---------- soru: optik form topları ---------- */
.q-top{display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px 14px; margin-bottom:16px;}
.q-top .bar{flex:1 1 160px;} .dots{display:flex; flex-wrap:wrap; gap:7px;} .dots i{width:14px; height:14px; border-radius:50%; box-shadow:inset 0 0 0 1.5px var(--edge);}
.dots .is-now{box-shadow:inset 0 0 0 4px var(--act);} .dots .is-ok{background:var(--good); box-shadow:none;} .dots .is-skip{box-shadow:inset 0 0 0 1.5px var(--edge); background:var(--panel3);}
.dots .is-no{box-shadow:none; background:linear-gradient(45deg,transparent 42%,var(--bg) 42% 58%,transparent 58%),var(--bad);}
.af-q-prog,.af-mock-type{color:var(--txt2); font-size:15px; font-variant-numeric:tabular-nums;}
.af-q-text{font-family:var(--serif); font-size:20px; line-height:1.5; font-weight:500; margin-bottom:18px; text-wrap:pretty;}
.af-mcq-opts,.af-insert-slots{display:grid; gap:9px;}
.af-mcq-opt,.af-opt,.af-slot,.af-rev-chip,.af-war-opt{display:flex; align-items:center; gap:13px; width:100%; min-height:54px; padding:10px 14px 10px 11px; border-radius:var(--rb); background:var(--panel); box-shadow:inset 0 0 0 1.5px var(--edge); font-family:var(--serif); font-size:17px; line-height:1.4; transition:background-color .15s,box-shadow .15s;}
.af-mcq-key,.af-slot-n{width:32px; height:32px; border-radius:50%; box-shadow:inset 0 0 0 1.5px var(--edge); display:grid; place-items:center; flex:none; font:600 15px/1 var(--sans); color:var(--txt2); transition:background-color .15s;}
.af-mcq-ic{margin-left:auto;}

.af-mcq-opt.is-sel,.af-rev-chip.on{background:var(--act-soft); box-shadow:inset 0 0 0 2px var(--act);} .af-mcq-opt.is-sel .af-mcq-key{background:var(--act); color:var(--act-ink); box-shadow:none;}
.af-mcq-opt.is-correct,.af-opt-correct,.af-slot-ok,.af-tfbtn-correct,.af-war-opt.is-ok,.af-chip-ok{background:var(--good-soft); box-shadow:inset 0 0 0 2px var(--good);} .af-mcq-opt.is-correct .af-mcq-key,.af-slot-ok .af-slot-n{background:var(--good); color:var(--on-state); box-shadow:none;}
.af-mcq-opt.is-wrong,.af-opt-wrong,.af-slot-no,.af-tfbtn-wrong,.af-war-opt.is-no,.af-chip-no{background:var(--bad-soft); box-shadow:inset 0 0 0 2px var(--bad);} .af-mcq-opt.is-wrong .af-mcq-key,.af-slot-no .af-slot-n{background:var(--bad); color:var(--on-state); box-shadow:none;}
:is(.is-correct,.af-opt-correct)>svg{color:var(--good-txt);} :is(.is-wrong,.af-opt-wrong)>svg{color:var(--bad-txt);}
:is(.af-mcq-opt,.af-war-opt).is-dim,.af-opt-dim,.af-slot-dim,.af-tfbtn-dim{color:var(--txt3); box-shadow:inset 0 0 0 1.5px var(--line);}
.is-correct,.af-opt-correct{animation:afPop .3s ease;}
.af-q-exp,.af-ti-note,.af-eh-note,.af-write-tips,.af-speak-tip{display:flex; align-items:flex-start; gap:10px; margin-top:14px; padding:13px 15px; border-radius:var(--r); background:var(--panel2); line-height:1.5;} :is(.af-q-exp,.af-ti-note,.af-eh-note,.af-write-tips,.af-speak-tip) svg{margin-top:4px; color:var(--act-txt);}
.af-q-next,.af-listen-go{margin-top:18px;} .af-restate-hint{display:flex; align-items:center; gap:8px; margin-top:20px; color:var(--txt2); font-size:15px;}
.af-oddout,.af-dialogue{display:grid; gap:11px; font-size:18px;} .af-oddout-s,.af-dlg-line{display:flex; gap:12px; align-items:baseline; line-height:1.55;}
.af-oddout-n,.af-dlg-sp{flex:none; min-width:26px; font:700 15px/1 var(--sans); color:var(--act-txt);} .af-dlg-line.is-blank .af-dlg-t,.af-paracomp-gap{color:var(--act-txt); font-weight:700;}
.af-paracomp-p,.af-tr-source{font-size:18px; line-height:1.65;} .af-tr-dir{font:500 15px/1.4 var(--sans); color:var(--txt2); margin-bottom:6px;}
.af-cloze-hint{color:var(--txt2); margin-bottom:14px;} .af-cloze-ref{padding:16px; border-radius:var(--r); background:var(--panel); margin-bottom:18px;} .af-cloze-p{font-family:var(--serif); font-size:17px; line-height:1.75;}
.af-cz-gap{color:var(--txt3);} .af-cz-gap.is-now{padding:2px 5px; border-radius:4px; background:var(--act-soft); color:var(--act-txt); font-weight:700;} .af-cz-done{color:var(--good-txt); font-weight:700;}

/* ---------- sonuç ---------- */
.af-result{padding:26px 20px 24px; border-radius:var(--r); background:var(--panel); text-align:center;}
.af-result::before{content:""; display:block; width:74px; height:70px; margin:0 auto 14px; background:var(--gold);
  -webkit-mask:var(--cin) center/contain no-repeat; mask:var(--cin) center/contain no-repeat;
  --cin:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath fill-rule='evenodd' d='M12.5 10.5a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0zM15.4 12.6a4.6 4.6 0 1 1 9.2 0a4.6 4.6 0 1 1-9.2 0zM3.5 24a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0zM6.4 26.1a4.6 4.6 0 1 1 9.2 0a4.6 4.6 0 1 1-9.2 0zM21.5 24a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0zM24.4 26.1a4.6 4.6 0 1 1 9.2 0a4.6 4.6 0 1 1-9.2 0z'/%3E%3Cpath d='M2 36c4.5-4 7.5-4 12 0s7.5 4 12 0 7.5-4 12 0' fill='none' stroke='%23000' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E");}
.af-result-trophy{display:none;} .af-result-cap{color:var(--txt2); font-size:17px;}
.af-result-lv{font-size:64px; font-weight:800; line-height:1.05; letter-spacing:-.04em; font-variant-numeric:tabular-nums;} .af-result-blurb,.af-result-note{max-width:48ch; margin:10px auto 0; color:var(--txt2); text-wrap:pretty;} .af-band-cap{color:var(--txt2); font-size:15px;}
.af-result-row{display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:10px; margin-top:18px;} .af-result-row.is-left{justify-content:flex-start;} .af-result-row .af-q-next{margin:0;}
.af-support-card-x,.af-modal-x{width:36px; height:36px; display:grid; place-items:center; border-radius:50%; color:var(--txt2);}

/* ---------- kelime kartı ve liste ---------- */
.af-srs{min-height:330px; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:24px 18px; border-radius:var(--r); background:var(--panel); text-align:center;}
.af-srs-mode{margin-bottom:12px; padding:11px 15px; border-radius:var(--r); background:var(--panel2); color:var(--txt2);}
.af-srs-lv{display:flex; align-items:center; gap:10px; color:var(--txt2);} .af-srs-word{margin:18px 0 20px; font-family:var(--serif); font-size:clamp(34px,11vw,50px); font-weight:600; line-height:1.12; letter-spacing:-.02em;}
.af-srs-reveal{display:inline-flex; align-items:center; gap:9px; min-height:48px; padding:11px 22px; border-radius:var(--rb); background:var(--act); color:var(--act-ink); font-size:17px; font-weight:700;}
.af-srs-tr{font-size:24px; font-weight:600; line-height:1.3;} .af-srs-ex{margin-top:10px; font-family:var(--serif); font-size:17px; line-height:1.55; color:var(--txt2);}
.af-srs-grades{display:grid; grid-template-columns:repeat(3,1fr); gap:8px; width:100%; margin-top:26px;}
.af-srs-grade{min-height:54px; padding:8px 6px; border-radius:var(--rb); text-align:center; font-size:16px; font-weight:600; line-height:1.2; box-shadow:inset 0 0 0 1.5px var(--edge);}
.af-srs-grade.is-again{color:var(--bad-txt); box-shadow:inset 0 0 0 1.5px var(--bad);} .af-srs-grade.is-good{background:var(--act); color:var(--act-ink); box-shadow:none;}
.af-wl-progress,.af-wl-count{color:var(--txt2); margin-bottom:14px;} .af-wl-search{margin:18px 0 14px;}
.af-wl-row{padding:13px 0; border-bottom:1.5px solid var(--line);} .af-wl-top{display:flex; flex-wrap:wrap; align-items:baseline; gap:2px 10px;} .af-wl-w{font-family:var(--serif); font-size:19px; font-weight:600;} .af-wl-pos{color:var(--txt3); font-size:14px;} .af-wl-tr{font-weight:500; color:var(--act-txt);} .af-wl-ex{margin-top:3px; font-family:var(--serif); color:var(--txt2);} .af-wl-more{margin-top:18px;}

/* ---------- ders, okuma, dinleme, yazma ---------- */
.af-lesson-exp{padding:18px; border-radius:var(--r); background:var(--panel); font-size:17px; line-height:1.65; white-space:pre-line;}
.af-article-p,.af-transcript,.af-ti-readback-p{font-family:var(--serif); font-size:18px; line-height:1.7; margin-bottom:16px; text-wrap:pretty;}
.af-play{padding:16px; border-radius:var(--r); background:var(--panel);} .af-play-row{display:flex; align-items:center; gap:15px;} .af-play-btn{width:62px; height:62px; border-radius:50%; background:var(--act); color:var(--act-ink); display:grid; place-items:center; flex:none;}
.af-play-title{display:flex; align-items:center; gap:8px; font-size:18px; font-weight:600;} .af-play-sub{color:var(--txt2); font-size:15px;} .af-transcript-toggle{margin-top:14px;} .af-transcript,.af-play .af-dialogue,.af-ti-lecture{margin:16px 0 0; padding-top:14px; border-top:1.5px solid var(--line);}
.af-dline{max-width:86%; padding:9px 14px; border-radius:16px; font-family:var(--serif); font-size:17px; line-height:1.5; background:var(--panel2);} .af-dline-a{border-bottom-left-radius:4px;} .af-dline-b{justify-self:end; border-bottom-right-radius:4px; background:var(--act-soft);}
.af-notes,.af-write-area{display:block; width:100%; margin-top:14px; min-height:110px; padding:13px 15px; border:1.5px solid var(--edge); border-radius:var(--rb); background:var(--panel); font-size:16.5px; line-height:1.55; resize:vertical;} .af-write-area{min-height:260px; font-family:var(--serif); font-size:17.5px; line-height:1.65;} :is(.af-notes,.af-write-area,.af-wl-search,.af-select):focus{outline:none; border-color:var(--act); box-shadow:0 0 0 1px var(--act);}
.af-write-prompt{padding:16px; border-radius:var(--r); background:var(--panel); font-family:var(--serif); font-size:18px; line-height:1.55;} .af-write-cap{display:block; margin-bottom:4px; font:600 15px/1.3 var(--sans); color:var(--act-txt);} .af-write-struct,.af-pp-sample{margin-top:12px; padding:13px 15px; border-radius:var(--r); background:var(--panel2); line-height:1.55;} .af-pp-sample{font-family:var(--serif); text-align:left;}
.af-write-meta{display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-top:12px; color:var(--txt2);} .af-write-meta .af-q-next{margin:0;} .af-write-meta .is-ok{color:var(--good-txt); font-weight:600;} .af-write-done{display:inline-flex; align-items:center; gap:7px; color:var(--gold-txt); font-weight:600;} .af-write-note{margin-top:20px; color:var(--txt2); font-size:15px;}
.af-score-row{display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin-top:18px;} .af-ti-aimode{color:var(--txt2); font-size:15px;}
.af-analysis{margin-top:14px; padding:16px; border-radius:var(--r); background:var(--panel);} .af-analysis-head{display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 12px;} .af-band{font-size:34px; font-weight:800; letter-spacing:-.02em;} .af-analysis-grid{display:flex; flex-wrap:wrap; gap:4px 16px; margin:10px 0; color:var(--txt2);} .af-analysis-notes{display:grid; gap:8px; padding-left:20px; list-style:disc;}
.af-ai-out{margin-top:14px; padding:16px; border-radius:var(--r); background:var(--panel2); line-height:1.6; white-space:pre-wrap; text-align:left;} .af-ai-err{margin-top:14px; padding:13px 15px; border-radius:var(--r); background:var(--bad-soft); color:var(--bad-txt);} .af-ai-err svg{vertical-align:-2px;} .af-ai-err-hint{margin-top:6px; color:var(--txt);}
.af-ti-bar{display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:14px;} .af-ti-step{display:inline-flex; align-items:center; gap:8px; font-weight:600;} .af-ti-note{margin:0 0 14px;} .af-ti-readback{margin:14px 0; max-height:260px; overflow:auto; padding:14px 16px; border-radius:var(--r); background:var(--panel2);} .af-ti-readback-cap{display:flex; align-items:center; gap:7px; margin-bottom:8px; font-weight:600;} .af-ti-readback-p{font-size:16.5px; line-height:1.6;} .af-ti-speak{padding-top:16px;} .af-ti-bigclock{display:flex; align-items:center; gap:10px; margin-bottom:12px; font-size:28px; font-weight:700; font-variant-numeric:tabular-nums;} .af-ti-bigclock.is-live svg{color:var(--bad);}

/* ---------- lexical, reading, syntax, 120 sn ---------- */
.af-mod{max-width:720px; margin:0 auto;} .af-mod:has(.af-read-grid){max-width:none;}
.af-arena-q{padding:30px 16px; margin-bottom:14px; border-radius:var(--r); background:var(--panel); text-align:center;} .af-arena-prompt{color:var(--txt2);} .af-arena-word{margin-top:4px; font-family:var(--serif); font-size:clamp(32px,10vw,44px); font-weight:600; line-height:1.15; letter-spacing:-.02em;}
.af-arena-opts{display:grid; grid-template-columns:1fr 1fr; gap:9px;} .af-opt{justify-content:space-between; padding-left:15px;}
.af-verdict{margin-top:14px; padding:16px; border-radius:var(--r); background:var(--panel2);} .af-verdict-head{display:flex; align-items:center; gap:8px; font-size:18px; font-weight:700;} .af-v-ok .af-verdict-head{color:var(--good-txt);} .af-v-no .af-verdict-head{color:var(--bad-txt);} .af-verdict-body{margin-top:6px; line-height:1.55;} .af-verdict .af-next{margin-top:14px;} .af-forge-hint{margin-top:6px; color:var(--txt2);} .af-forge-actions{display:flex; flex-wrap:wrap; gap:10px;}
.af-passwitch{display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-bottom:16px;} .af-xray-legend{display:flex; flex-wrap:wrap; gap:8px; margin-left:auto;} .af-leg{padding:3px 9px; border-radius:4px; font-size:14.5px;} .af-leg.em,.af-mk-em{background:var(--turq-soft); color:var(--turq-txt);} .af-leg.sky,.af-mk-sky{background:var(--gold-soft); color:var(--gold-txt);} .af-mk-em,.af-mk-sky{padding:0 2px; border-radius:3px;}
.af-read-grid{display:grid; gap:18px; align-items:start;} .af-passage,.af-qblock{padding:18px; border-radius:var(--r); background:var(--panel);} .af-passage-title{margin-bottom:12px; font-family:var(--serif); font-size:22px; font-weight:600; line-height:1.25;} .af-para{font-family:var(--serif); font-size:17px; line-height:1.7; margin-bottom:14px;}
.af-para-tag,.af-tf-n{display:inline-grid; place-items:center; width:26px; height:26px; margin-right:9px; border-radius:50%; background:var(--panel2); font:700 14px/1 var(--sans); color:var(--txt2); flex:none;}
.af-questions{display:grid; gap:14px;} .af-qhead{display:flex; align-items:center; gap:8px; margin-bottom:14px; font-size:18px; font-weight:700;} .af-tf+.af-tf,.af-headrow+.af-headrow{margin-top:18px; padding-top:18px; border-top:1.5px solid var(--line);} .af-tf-stmt{display:flex; font-family:var(--serif); font-size:17px; line-height:1.5;} .af-tf-opts{display:flex; flex-wrap:wrap; gap:8px; margin-top:12px;} .af-tfbtn{min-height:42px; padding:8px 15px; border-radius:var(--rb); box-shadow:inset 0 0 0 1.5px var(--edge); font-weight:600;}
.af-mini{display:flex; align-items:flex-start; gap:8px; margin-top:12px; padding:11px 13px; border-radius:var(--r); line-height:1.5;} .af-mini svg{margin-top:5px;} .af-mini-ok{background:var(--good-soft);} .af-mini-ok svg{color:var(--good-txt);} .af-mini-no{background:var(--bad-soft);} .af-mini-no svg{color:var(--bad-txt);}
.af-headlist{display:grid; gap:6px; margin-bottom:16px; padding:13px 15px; border-radius:var(--r); background:var(--panel2); font-family:var(--serif);} .af-headopt b{margin-right:6px; font-family:var(--sans); color:var(--act-txt);} .af-headpara{font-weight:600;} .af-select{display:block; width:100%; margin-top:7px; padding:11px 12px; border:1.5px solid var(--edge); border-radius:var(--rb); background:var(--panel); font-size:16px;} .af-select-ok{border-color:var(--good);} .af-select-no{border-color:var(--bad);} .af-insert-sent{margin-bottom:12px; padding:13px 15px; border-radius:var(--r); background:var(--panel2); font-family:var(--serif); font-size:17px; line-height:1.5;}
.af-forge-instr{margin-bottom:16px; color:var(--txt2);} .af-build{min-height:92px; display:flex; flex-wrap:wrap; align-content:flex-start; gap:8px; padding:13px; margin-bottom:14px; border:2px dashed var(--edge); border-radius:var(--r);} .af-build-solved{border:2px solid var(--good);} .af-build-empty{color:var(--txt2);} .af-pool{display:flex; flex-wrap:wrap; gap:8px; min-height:46px;} .af-chip{padding:9px 14px; border-radius:var(--rb); background:var(--panel); box-shadow:inset 0 0 0 1.5px var(--edge); font-family:var(--serif); font-size:17px; line-height:1.35;}
.af-speak{display:grid; gap:18px; justify-items:center;} .af-speak-prompt{width:100%; padding:18px; border-radius:var(--r); background:var(--panel);} .af-speak-tag{color:var(--txt2);} .af-speak-q{margin-top:4px; font-family:var(--serif); font-size:20px; line-height:1.5;}
.af-ring{--rc:var(--panel3); width:176px; height:176px; border-radius:50%; display:grid; place-items:center; background:conic-gradient(var(--rc) var(--ring,0%),var(--panel3) 0);} .af-ring.prep{--rc:var(--gold);} .af-ring.talk{--rc:var(--turq);} .af-ring.danger{--rc:var(--bad);} .af-ring-inner{width:148px; height:148px; border-radius:50%; background:var(--panel); display:grid; place-content:center; justify-items:center;} .af-ring-num{font-size:54px; font-weight:800; line-height:1; font-variant-numeric:tabular-nums;} .af-ring-lbl{color:var(--txt2);}
.af-kit,.af-review,.af-speak-controls{width:100%;} .af-kit-head{display:flex; align-items:center; gap:8px; margin-bottom:10px; font-weight:600;} .af-kit-items{display:flex; flex-wrap:wrap; gap:8px;} .af-kit-chip{padding:8px 13px; border-radius:20px; background:var(--panel2); font-family:var(--serif);} .af-speak-controls,.af-review{display:grid; justify-items:center; gap:12px;} .af-speak-tip{margin:0;} .af-review-head{font-size:18px; font-weight:600; text-align:center;} .af-review-items{display:grid; gap:9px; width:100%;}
.af-eh-note{margin:0 0 16px;} .af-eh-text{font-family:var(--serif); font-size:19px; line-height:2;} .af-eh-w{display:inline; padding:3px 4px; border-radius:4px; cursor:pointer;}.af-eh-w.is-sel{background:var(--act); color:var(--act-ink);} .af-eh-w.is-found{background:var(--good-soft); box-shadow:inset 0 -2px 0 var(--good);} .af-eh-w.is-missed{background:var(--gold-soft); box-shadow:inset 0 -2px 0 var(--gold);} .af-eh-w.is-wrong{background:var(--bad-soft); text-decoration:line-through;}
.af-eh-result{margin-top:20px;} .af-eh-result .af-result-cap{font-size:20px; font-weight:700; color:var(--txt);} .af-eh-explain{display:grid; gap:10px; margin:12px 0;} .af-eh-exrow{display:flex; gap:10px; padding:12px 14px; border-radius:var(--r); background:var(--panel); line-height:1.5;} .af-eh-exic{margin-top:5px;} .af-eh-exic.is-ok,.af-eh-fix{color:var(--good-txt);} .af-eh-exic.is-no{color:var(--bad-txt);}

/* ---------- bağlaç savaşları ---------- */
.af-war-title{font-size:26px;} .af-war-bar{height:8px; border-radius:4px; background:var(--panel3); overflow:hidden; margin-bottom:18px;} .af-war-bar i{display:block; height:100%; border-radius:4px; background:var(--turq); transition:width .25s linear;} .af-war-bar i.is-low{background:var(--bad);}
.af-war-s{margin:12px 0 20px; font-family:var(--serif); font-size:21px; line-height:1.6;} .af-war-gap{padding:2px 9px; border-radius:5px; background:var(--act-soft); font-weight:600;} .af-war-gap.is-ok{background:var(--good-soft); color:var(--good-txt);} .af-war-gap.is-no{background:var(--gold-soft); color:var(--gold-txt);}
.af-war-opts{display:grid; gap:9px;} .af-war-opt{padding-left:16px; font-size:18px; min-height:56px;} .af-war-review{display:grid; gap:var(--grout); margin-top:16px;} .af-war-rev{padding:14px 16px; border-radius:4px; background:var(--panel); border-left:4px solid var(--good);} .af-war-rev.is-no{border-color:var(--bad);} .af-war-rev-s{font-family:var(--serif); line-height:1.5;} .af-war-rev-x{margin-top:5px; color:var(--txt2); font-size:15px;}

/* ---------- deneme sınavı ---------- */
.af-mock{max-width:720px; margin:0 auto; padding-bottom:20px;} .af-mock-card{padding:22px 18px; border-radius:var(--r); background:var(--panel);} .af-mock-cap{display:flex; align-items:center; gap:8px; color:var(--txt2);} .af-mock-title{margin:6px 0 8px; font-size:27px;} .af-mock-lede{color:var(--txt2);} .af-mock-pick{margin-top:20px;} .af-mock-pick-cap{font-weight:600;} .af-mock-pickrow{display:grid; gap:9px; margin-top:10px;} .af-mock-exit{margin-top:16px; color:var(--txt2); text-decoration:underline; text-underline-offset:3px; min-height:40px;}
.af-mock-topbar{position:sticky; top:0; z-index:5; display:flex; align-items:center; gap:14px; margin:-14px calc(50% - 50vw) 18px; padding:12px max(16px,calc(50vw - 360px)); background:var(--hero); color:var(--on-hero);} .af-mock-prog{font-weight:700; font-variant-numeric:tabular-nums;} .af-mock-bar{flex:1; height:8px; border-radius:4px; background:var(--hero-2); overflow:hidden;} .af-mock-bar i{display:block; height:100%; border-radius:4px; background:var(--hero-turq); transition:width .3s;} .af-mock-topbar .af-mock-clock.is-low{color:var(--hero-bad);} .af-mock-quit{width:36px; height:36px; display:grid; place-items:center;} .af-mock-type{margin-bottom:8px;} .af-mock-ask{font-family:var(--sans); font-size:17px; font-weight:600;}
.af-mock-breakdown,.af-mock-review{margin-top:26px;} .af-mock-bd-cap{margin-bottom:12px; font-size:22px; font-weight:700;} .af-mock-bd-row{margin-bottom:14px;} .af-mock-rev{padding:14px 16px; margin-bottom:var(--grout); border-radius:4px; background:var(--panel);} .af-mock-rev-head{display:flex; align-items:center; gap:10px; margin-bottom:6px; color:var(--txt2); font-size:15px;} .af-mock-rev-n{font-weight:700; color:var(--txt);} .af-mock-rev-ic{margin-left:auto;} .af-mock-rev-ic.is-ok{color:var(--good-txt);} .af-mock-rev-ic.is-no{color:var(--bad-txt);} .af-mock-rev-ans{font-family:var(--serif); line-height:1.5;} .af-mock-rev-ans b{font-family:var(--sans); font-weight:600;} .af-mock-rev-yours{margin-top:3px; color:var(--bad-txt);}

/* ---------- odak, bildirim, destek ---------- */
.af-focusbar{display:flex; flex-wrap:wrap; align-items:center; gap:6px 14px; width:100%; padding:9px 16px; background:var(--panel2);} .af-focus-ic{color:var(--act-txt); display:grid;} .af-focus-time{display:inline-flex; align-items:center; gap:7px; font-size:20px; font-weight:700; font-variant-numeric:tabular-nums;} .af-focus-time em{font-style:normal; font-size:15px; font-weight:500; color:var(--txt2);} .af-focus-dist{color:var(--txt2); font-size:15px;} .af-focus-dist.is-warn{color:var(--bad-txt);} .af-focus-end{margin-left:auto; min-height:38px; padding:6px 14px;}
.af-toasts{position:fixed; left:50%; bottom:20px; z-index:60; transform:translateX(-50%); display:grid; gap:8px; justify-items:center; width:max-content; max-width:92vw;} .af-toast{padding:12px 18px; border-radius:var(--rb); background:var(--gold); color:var(--ink); font-weight:600; line-height:1.35; animation:afUp .25s ease;} @keyframes afUp{from{opacity:0; transform:translateY(10px);}}
.af-modal-overlay{position:fixed; inset:0; z-index:50; display:grid; place-items:center; padding:18px; background:rgba(8,17,57,.72);} .af-modal{position:relative; width:100%; max-width:430px; padding:28px 22px 20px; border-radius:var(--r); background:var(--panel); text-align:center;} .af-modal-x{position:absolute; top:8px; right:8px;} .af-support-head,.af-support-card-ic{color:var(--bad); display:grid; justify-items:center;} .af-support-title{margin:10px 0 8px;} .af-support-body{color:var(--txt2); margin-bottom:18px;} .af-support-note{margin:14px 0 4px; color:var(--txt2); font-size:14.5px;} .af-support-later,.af-support-card-dismiss{min-height:40px; color:var(--txt2); text-decoration:underline; text-underline-offset:3px;}
.af-support-card{position:relative; display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin-top:18px; padding:14px 46px 14px 16px; border-radius:var(--r); background:var(--panel2); text-align:left;} .af-support-card-text{flex:1 1 180px; line-height:1.4;} .af-support-card-actions{display:flex; flex-wrap:wrap; gap:12px;} .af-support-card-cta{min-height:42px; padding:8px 16px; font-size:16px;} .af-support-card-x{position:absolute; top:6px; right:6px;}

/* ---------- konuşma sınavı ---------- */
body.sx-on :is(.hud,.af-foot,.af-focusbar){display:none;}
.sx-hero .sx-h{margin-top:14px; font-size:27px;} .sx-lede{margin-top:8px; color:var(--txt2); text-wrap:pretty;}
.sx-modes{display:grid; gap:var(--grout); margin-top:20px; padding:var(--grout); border-radius:var(--r); background:var(--line);} .sx-mode{width:100%; display:flex; align-items:center; gap:13px; padding:13px 14px 13px 12px; border-radius:4px; background:var(--panel);}.sx-mode>svg{width:42px; height:42px; padding:11px; border-radius:50%; background:var(--p); color:var(--ink);} .sx-mode-t{flex:1; min-width:0;} .sx-mode-t b{display:block; font-size:17px; font-weight:600; line-height:1.25;} .sx-mode-t small{display:block; margin-top:2px; font-size:14.5px; line-height:1.35; color:var(--txt2);} .sx-mode-x{color:var(--act-txt); font-weight:600; font-size:15px;}
.sx-ready{display:grid; gap:20px;} .sx-ready .sx-lede{margin:0; font-size:17px;} .sx-cap{display:block; margin-bottom:9px; font-weight:600;} .sx-row{display:flex; align-items:center; justify-content:space-between; gap:12px;} .sx-row .sx-cap{margin:0;}
.sx-chips{display:flex; flex-wrap:wrap; gap:7px;} .sx-chip,.sx-word{display:inline-flex; align-items:center; gap:6px; min-height:38px; padding:6px 14px; border-radius:19px; background:var(--panel); box-shadow:inset 0 0 0 1.5px var(--edge); font-size:15.5px; font-weight:500; line-height:1.2;}.sx-chip.is-on{background:var(--act); color:var(--act-ink); box-shadow:none;} .sx-word{box-shadow:none; background:var(--panel2); font-family:var(--serif);} .sx-word small{font:600 13.5px/1 var(--sans); color:var(--txt2);} .sx-word.is-hit{background:var(--good-soft);} .sx-word.is-hit svg{color:var(--good-txt);} .sx-word.is-miss{color:var(--txt2);}
.sx-switch{width:100%; display:flex; align-items:center; gap:14px; padding:13px 0; border-bottom:1.5px solid var(--line);} .sx-switch-t{flex:1;} .sx-switch b{display:block; font-weight:600; line-height:1.3;} .sx-switch small{display:block; margin-top:2px; color:var(--txt2); font-size:14.5px; line-height:1.4;} .sx-switch>i{position:relative; width:52px; height:30px; border-radius:15px; background:var(--panel3); box-shadow:inset 0 0 0 1.5px var(--edge); flex:none; transition:background-color .15s;} .sx-switch>i::after{content:""; position:absolute; top:5px; left:5px; width:20px; height:20px; border-radius:50%; background:var(--txt2); transition:transform .18s,background-color .15s;} .sx-switch.is-on>i{background:var(--act); box-shadow:none;} .sx-switch.is-on>i::after{transform:translateX(22px); background:var(--act-ink);} .sx-switch:disabled{opacity:.65;}
.sx-ready .sx-switch{padding-top:0;} .sx-warn{display:flex; align-items:flex-start; gap:9px; padding:12px 14px; border-radius:var(--r); background:var(--bad-soft); line-height:1.45;} .sx-warn svg{margin-top:4px; color:var(--bad-txt);} .sx-go{width:100%; min-height:56px; margin-top:0;}
.sx-run{position:fixed; inset:0; z-index:40; overflow:auto; display:flex; flex-direction:column; gap:14px; padding:12px 16px 20px; padding-inline:max(16px,calc(50% - 330px)); background:var(--hero); color:var(--on-hero);}
.sx-top{display:flex; align-items:center; gap:10px;} .sx-top .af-back{display:inline-flex; width:auto; gap:6px; padding:0 15px 0 11px; border-radius:21px; background:var(--hero-2); color:var(--on-hero); align-items:center; font-weight:600;} .sx-where{display:flex; align-items:center; gap:10px; margin:0 auto; color:var(--on-hero-2); font-variant-numeric:tabular-nums;} .sx-where b{font-weight:500; opacity:.75;} .sx-where .is-on{opacity:1; color:var(--on-hero); font-weight:700;} .sx-clock{min-width:62px; text-align:right; font-size:22px; font-weight:700; font-variant-numeric:tabular-nums;} .sx-clock.is-low{color:var(--hero-gold);}
.sx-live{--sx-wait:var(--on-hero-2); --sx-talk:var(--hero-turq); --sx-hush:var(--hero-bad); --sx-echo:rgba(255,255,255,.34); display:block; width:calc(100% + 32px); margin:0 -16px; height:clamp(120px,21vh,200px); flex:none;}
.sx-status{text-align:center; font-size:18px; font-weight:600; margin:0;} .sx-status.is-live{color:var(--hero-turq);} .sx-q{font-family:var(--serif); font-size:24px; line-height:1.4; text-align:center; text-wrap:balance;} .sx-reveal{align-self:center; display:inline-flex; align-items:center; gap:8px; min-height:44px; padding:8px 16px; border-radius:22px; color:var(--on-hero-2); box-shadow:inset 0 0 0 1.5px var(--on-hero-2);}
.sx-card{padding:16px 18px; border-radius:var(--r); background:var(--on-hero); color:var(--ink); font-family:var(--serif); font-size:17px; line-height:1.5;} .sx-card-h{font-size:19px; font-weight:600; line-height:1.4; margin-bottom:8px;} .sx-card ul{padding-left:22px; list-style:disc;} .sx-run .af-notes{margin:0; background:var(--hero-2); border-color:var(--on-hero-2); color:var(--on-hero);} .sx-run .af-notes::placeholder{color:var(--on-hero-2);} .sx-mynotes{white-space:pre-wrap; padding:12px 15px; border-radius:var(--r); background:var(--hero-2);}
.sx-heard{font-family:var(--serif); font-size:18px; line-height:1.55; text-align:center;} .sx-heard i{font-style:normal; color:var(--on-hero-2);} .sx-heard.is-wait{color:var(--on-hero-2); font-family:var(--sans); font-size:16px;}
.sx-run .sx-go{position:sticky; bottom:0; z-index:2; margin-top:auto;} .sx-run .af-q-next{background:var(--on-hero); color:var(--hero);} .sx-run .af-ghost{background:none; color:var(--on-hero); box-shadow:inset 0 0 0 1.5px var(--on-hero-2);} .sx-run .sx-warn{background:var(--hero-2);} .sx-run .sx-warn svg{color:var(--hero-bad);}
.sx-report>section{margin-top:34px;} .sx-report h3,.sx-hist h3{font-size:22px; margin-bottom:8px;} .sx-verdict{font-size:22px; font-weight:600; line-height:1.35; letter-spacing:-.01em; text-wrap:pretty;} .sx-verdict.is-s{font-size:19px;} .sx-fine{margin:6px 0 12px; color:var(--txt2); font-size:15px; line-height:1.5;} .sx-fine a{color:var(--act-txt);} .sx-lead{margin-bottom:12px; font-size:17px;}
.sx-take{margin-top:var(--grout); padding:14px 16px; border-radius:4px; background:var(--panel);} .sx-take summary{display:flex; align-items:baseline; gap:12px; cursor:pointer; list-style:none;} .sx-take summary::-webkit-details-marker{display:none;} .sx-take-q{flex:1; font-family:var(--serif); font-weight:600; line-height:1.4;} .sx-take-n{color:var(--txt2); font-size:14.5px; white-space:nowrap;} .sx-take-row{display:flex; align-items:center; gap:12px; margin-top:12px;} .sx-playbtn{width:46px; height:46px; border-radius:50%; background:var(--act); color:var(--act-ink); display:grid; place-items:center; flex:none;}
.sx-strip{position:relative; flex:1; min-width:0; height:84px;} .sx-strip.is-play{cursor:pointer;} .sx-strip svg{display:block; width:100%; height:100%; overflow:visible;} .sx-strip path{fill:none; stroke:var(--act); stroke-width:2; stroke-linejoin:round; vector-effect:non-scaling-stroke;}
.sx-hush{position:absolute; top:50%; height:0; border-top:2px solid var(--edge); transform:translateY(-1px);} .sx-hush.is-long{border-top:4px solid var(--bad); transform:translateY(-2px);} .sx-hush em{position:absolute; left:50%; bottom:7px; transform:translateX(-50%); font-style:normal; font-size:15px; font-weight:700; color:var(--bad-txt); font-variant-numeric:tabular-nums;} .sx-head{position:absolute; top:0; bottom:0; width:2px; background:var(--txt);}
.sx-hero .sx-strip{height:120px;} .sx-text{margin-top:14px; font-family:var(--serif); font-size:17px; line-height:1.7;} .sx-text mark{padding:1px 3px; border-radius:3px; background:var(--act-soft); color:inherit;} .sx-type{margin-top:12px; color:var(--txt2);} .sx-type .af-ghost{margin-top:10px;}
.sx-tips{display:grid; gap:12px; padding-left:24px; list-style:decimal; font-size:17px; line-height:1.5;} .sx-tips li::marker{font-weight:700; color:var(--act-txt);}
.sx-ruler{margin:20px 0 14px;} .sx-ruler figcaption{font-weight:600;} .sx-ruler-line{position:relative; height:96px; margin-top:8px;} .sx-ruler-line::before{content:""; position:absolute; left:0; right:0; top:44px; height:8px; border-radius:4px; background:linear-gradient(90deg,var(--cv2),var(--cv5));} .sx-tick{position:absolute; top:58px; white-space:nowrap; transform:translateX(-50%); text-align:center; line-height:1.25;} .sx-tick b{display:block; font-size:15px; font-weight:600;} .sx-tick small{color:var(--txt2); font-size:14px;} .sx-you{position:absolute; top:36px; width:24px; height:24px; border-radius:50%; transform:translateX(-50%); background:var(--gold); box-shadow:0 0 0 4px var(--bg);} .sx-you em{position:absolute; bottom:32px; left:50%; transform:translateX(-50%); white-space:nowrap; font-style:normal; font-weight:700;} .sx-you.is-r em{left:auto; right:-4px; transform:none;} .sx-you.is-l em{left:-4px; transform:none;}
.sx-lvbar{display:flex; gap:2px; height:22px;} .sx-lvbar i{min-width:4px;} .sx-lvbar i:first-child{border-radius:4px 0 0 4px;} .sx-lvbar i:last-child{border-radius:0 4px 4px 0;} .sx-lvkey{display:flex; flex-wrap:wrap; gap:4px 16px; margin:10px 0 16px; color:var(--txt2); font-size:15px;} .sx-lvkey li{display:inline-flex; align-items:center; gap:6px;} .sx-lvkey i{width:12px; height:12px; border-radius:50%;} .sx-lvkey b{color:var(--txt);}
${LVN.map((l, i) => `:is(.sx-lvbar,.sx-lvkey) i[data-lv="${l}"]{background:var(--cv${i + 1});}`).join("")}
.sx-ups{display:grid; gap:12px; margin:0 0 16px;} .sx-ups li{display:grid; gap:8px;} .sx-links{display:grid;} .sx-links li{display:grid; grid-template-columns:22px 1fr; gap:0 8px; padding:10px 0; border-bottom:1.5px solid var(--line);} .sx-links svg{margin-top:5px; color:var(--txt3);} .sx-links .is-on svg{color:var(--good-txt);} .sx-links span{font-weight:600;} .sx-links em{grid-column:2; font-style:normal; font-family:var(--serif); color:var(--txt2);}
.sx-exam{padding:18px 16px; border-radius:var(--r); background:var(--panel);} .sx-ai{margin-top:14px;} .sx-fix{display:grid; gap:12px; margin:14px 0;} .sx-fix li{line-height:1.5;} .sx-fix s,.sx-line-t s{color:var(--bad-txt); text-decoration-thickness:1.5px;} .sx-fix b{color:var(--good-txt); font-weight:600;} .sx-fix small{display:block; color:var(--txt2); font-size:14.5px;}
.sx-lines{display:grid; gap:var(--grout);} .sx-lines>li{padding:14px 16px; border-radius:4px; background:var(--panel);} .sx-line-top{display:flex; flex-wrap:wrap; align-items:center; gap:8px;} .sx-line-s{min-width:52px; font-size:24px; font-weight:800; font-variant-numeric:tabular-nums;} .sx-line-s small{font-size:15px; font-weight:500; color:var(--txt2);} .sx-line-t{margin:10px 0 4px; font-family:var(--serif); font-size:18px; line-height:1.65;} .sx-line-t .is-sub b,.sx-legend .is-sub b{color:var(--good-txt);} .is-del{padding:0 4px; border-radius:3px; background:var(--gold-soft); color:var(--gold-txt); font-weight:600;} .sx-legend{display:flex; flex-wrap:wrap; gap:8px 18px; margin-top:12px; color:var(--txt2); font-size:15px;}
.sx-hist{margin-top:32px;} .sx-hist table{width:100%; border-collapse:collapse; font-variant-numeric:tabular-nums;} .sx-hist th{padding:8px 8px 8px 0; text-align:left; font-weight:500; font-size:14.5px; color:var(--txt2);} .sx-hist td{padding:10px 8px 10px 0; border-top:1.5px solid var(--line); line-height:1.35;}
.sx-trend{margin:10px 0 18px;} .sx-trend figcaption{font-weight:600; margin-bottom:6px;} .sx-trend svg{display:block; width:100%; max-width:560px; height:auto; overflow:visible;} .sx-trend polyline{fill:none; stroke:var(--act); stroke-width:2;} .sx-trend circle{fill:var(--act); stroke:var(--bg); stroke-width:2;} .sx-trend rect{fill:transparent;} .sx-trend .sx-ref{stroke:var(--edge); stroke-dasharray:4 4;} .sx-trend text{fill:var(--txt2); font-size:11px;}

/* ---------- fareyle üstüne gelince ---------- */
@media (hover:hover){
  :is(.af-q-next,.af-next,.af-start-big,.af-support-cta,.af-support-card-cta,.af-mock-pickbtn):hover:not(:disabled){background:var(--act-d);}
  :is(.af-ghost,.af-next.ghost,.af-score-btn,.af-transcript-toggle,.af-place-skip,.af-wl-more,.af-focus-end,.af-xray,.af-pswbtn):hover:not(:disabled){background:var(--act-soft);}
  .hud-ic:hover{background:var(--hero-2);}
  .hero-link:hover{color:var(--on-hero);}
  :is(.today button,.spk,.tile,.row,.exam-top):hover:not(:disabled){background:var(--panel2);}
  :is(.af-mcq-opt,.af-opt,.af-slot,.af-war-opt,.af-tfbtn,.af-rev-chip):hover:not(:disabled){background:var(--panel2);}
  .af-srs-reveal:hover{background:var(--act-d);}
  .af-srs-grade:hover{background:var(--panel2);}
  .af-srs-grade.is-good:hover{background:var(--act-d);}
  .af-play-btn:hover{background:var(--act-d);}
  .af-chip-pool:hover{background:var(--panel2);}
  .af-eh-w:hover{background:var(--panel2);}
  .sx-mode:hover{background:var(--panel2);}
  .sx-chip:hover:not(:disabled){background:var(--panel2);}
  .sx-run .af-q-next:hover:not(:disabled){background:var(--on-hero-2);} .sx-run .af-ghost:hover:not(:disabled),.sx-run .af-back:hover{background:var(--hero-2);}
}

/* ---------- geniş ekran ---------- */
@media (min-width:640px){.tile{flex-basis:210px; min-height:138px;} .tile:last-child:nth-child(odd){flex-direction:column; align-items:flex-start; min-height:138px;} .lvs{justify-content:flex-start; gap:22px;} .af-mock-pickrow{grid-template-columns:repeat(3,1fr);} .sx-go{width:auto; justify-self:start; align-self:center;}}
@media (min-width:860px){
  .hero-in{grid-template-columns:minmax(0,1fr) 250px minmax(320px,430px); column-gap:44px; padding:26px 16px 30px;}
  .hero-lv,.balls{grid-row:1/3;} .hero-lv{align-self:center;} .balls{align-self:center;} .hero-lv h1 b{font-size:128px;} .hero-lv h1 span{font-size:26px;}
  .hero-week,.hero-cta{grid-column:3;} .hero-week{align-self:end;}
  .home-in{padding-top:18px;} .today{grid-template-columns:repeat(2,minmax(0,1fr));} .tabs{display:flex; gap:26px;}
  .place-hero .hero-in{padding-block:20px 38px;} .place-hero h1{font-size:48px;}
  .af-read-grid{grid-template-columns:1.1fr 1fr;} .af-passage{position:sticky; top:76px; max-height:calc(100vh - 100px); overflow:auto;}
}
@media (max-width:639px){:is(.af-stage,.place) :is(.af-q-next,.af-start-big,.af-listen-go){width:100%;} .af-write-meta .af-q-next,.af-place-actions .af-q-next{width:auto; flex:1;}}
@media (max-width:350px){.hero-in{grid-template-columns:minmax(0,1fr) 176px;} .hero-lv h1 b{font-size:74px;} .hero-goal button{width:34px; height:34px;} .lvb>span{width:42px; height:42px;} .af-arena-opts{grid-template-columns:1fr;}}
@media (prefers-reduced-motion:reduce){.af-root *,.af-root *::before,.af-root *::after{animation:none!important; transition:none!important;}}
`;
export function Styles() { return <style>{CSS}</style>; }
