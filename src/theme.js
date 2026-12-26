/* ============================================================
   APEXFLOW :: THEME — "Çini"
   Palet İznik çinisinden gelir: beyaz zemin, kobalt çizgi, turkuaz,
   zümrüt, mercan ve yaldız. Bütün renkler OKLCH'te hesaplandı.

   Her rengin TEK bir işi vardır:
     act  (kobalt / koyuda turkuaz)  dokunulan ve seçili olan
     turq (turkuaz)                  ilerleme ve ses
     good (zümrüt)                   doğru
     bad  (mercan)                   dikkat: yanlış, süre, uzun sessizlik
     gold (yaldız)                   kazanılan: XP, seri, rozet, biten hedef
   Zemin beyazken kobalt çizer; zemin kobaltken turkuaz çizer.

   Değerleri değiştirirsen `npm test` kontrastı denetler:
   yazı en az 4,5:1, kontrol kenarı en az 3:1 (tests/theme.test.mjs).
============================================================ */
export const LIGHT = {
  bg: "#F1F6FC", panel: "#FFFFFF", panel2: "#E8F1FC", panel3: "#D2E1F7",
  line: "#D1DDEF", edge: "#718AB8",
  txt: "#101E4B", txt2: "#3E4F74", txt3: "#566888",
  act: "#1541B6", "act-d": "#0F2E94", "act-ink": "#FFFFFF", "act-txt": "#1541B6", "act-soft": "#E1ECFF",
  turq: "#09B4BB", "turq-txt": "#006F7B", "turq-soft": "#D3F4F6",
  good: "#00844A", "good-txt": "#006D40", "good-soft": "#D7FAE6",
  bad: "#D93B26", "bad-txt": "#B82B19", "bad-soft": "#FFECE8",
  gold: "#EBB432", "gold-txt": "#8B5D0C", "gold-soft": "#FFF2CB",
  "on-state": "#FFFFFF",
  hero: "#133398", "hero-2": "#2A4BB3",
};
export const DARK = {
  bg: "#081139", panel: "#0E1D4D", panel2: "#18295E", panel3: "#253A74",
  line: "#253867", edge: "#5C7BB4",
  txt: "#EEF6FC", txt2: "#B8CBE3", txt3: "#90A8CB",
  act: "#5BDFEB", "act-d": "#A2EDF5", "act-ink": "#0A1541", "act-txt": "#5BDFEB", "act-soft": "#003F58",
  turq: "#4ED3E0", "turq-txt": "#5BDFEB", "turq-soft": "#003F58",
  good: "#59DE65", "good-txt": "#7CE782", "good-soft": "#044223",
  bad: "#FA6B52", "bad-txt": "#FF9A86", "bad-soft": "#531F3A",
  gold: "#F1C047", "gold-txt": "#F4CC64", "gold-soft": "#333A52",
  "on-state": "#081139",
  hero: "#183DAE", "hero-2": "#3056C8",
};
/* Kobalt panel (üst şerit, ana ekran başlığı, sınav sahnesi) iki temada da aynı dili konuşur */
export const STAGE = { "on-hero": "#FFFFFF", "on-hero-2": "#CBDAFF", "hero-turq": "#51DEEB", "hero-gold": "#F5C54B", "hero-bad": "#FFA28D" };

/* Kobalt üstündeki beyaz plaka (ana ekranın büyük düğmesi) iki temada da aynı */
export const PLATE = { "plate-2": "#3E4F74", "plate-act": "#1541B6" };

/* CEFR A1→C2: tek ton, adım adım derinleşir (kobaltın sulandırılıp koyulaşması gibi) */
export const LEVEL_RAMP = {
  light: ["#87B9F7", "#649FF1", "#4886E5", "#2B65D6", "#1643B7", "#112879"],
  dark: ["#165993", "#2476B1", "#3394CA", "#4FB3DF", "#78D1EF", "#B2EBF8"],
};
export const LEVEL_INK = {
  light: ["#101E4B", "#101E4B", "#081139", "#FFFFFF", "#FFFFFF", "#FFFFFF"],
  dark: ["#FFFFFF", "#FFFFFF", "#081139", "#081139", "#081139", "#081139"],
};

/* Beceri boyaları: altısının açıklığı ve doygunluğu eşit, yalnız ton döner; hiçbiri diğerinden bağırmaz */
export const PAINT = {
  light: { kelime: "#87E3E4", gramer: "#DEC3FF", okuma: "#A6E2B5", ses: "#FFC0AF", yazma: "#E9CE8D", sinav: "#B9D2FF" },
  dark: { kelime: "#6CD8D9", gramer: "#D3B3F9", okuma: "#91D7A4", ses: "#FFB09B", yazma: "#DFC078", sinav: "#A6C6FF" },
};
export const PAINT_INK = "#101E4B";

/* Grafik çizgileri ve sütunları: her veri dizisi sırayla bir renk alır. Beşi de renk körlüğü ve
   zemin kontrastı için hesaplanıp denetlendi; yine de renk tek başına kalmaz, çizgi biçimi ya da etiket eşlik eder. */
export const CHART = {
  light: ["#2456C9", "#D95F02", "#009E9A", "#9C2C77", "#8B5CF6"],
  dark: ["#579BFE", "#E16C10", "#04B5A7", "#B93AA5", "#635CE5"],
};

const vars = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v};`).join("");
const ramp = (m) => LEVEL_RAMP[m].map((c, i) => `--cv${i + 1}:${c};--ci${i + 1}:${LEVEL_INK[m][i]};`).join("");
const paint = (m) => Object.entries(PAINT[m]).map(([k, v]) => `--p-${k}:${v};`).join("");
const chart = (m) => CHART[m].map((c, i) => `--g${i + 1}:${c};`).join("");
export const themeVars = (m) => vars(m === "light" ? LIGHT : DARK) + ramp(m) + paint(m) + chart(m);
export const stageVars = vars(STAGE) + vars(PLATE);

/* Kitap kapakları: her biri küçük bir çini pano. Kapak bir nesnedir, açık ve koyu temada aynı kalır.
   [zemin, yazı ve ana çizgi, ikinci renk, küçük vurgu] */
export const COVER = {
  kobalt: ["#133398", "#FFFFFF", "#51DEEB", "#F5C54B"],
  gece: ["#0A1541", "#FFFFFF", "#4886E5", "#FFA28D"],
  beyaz: ["#FFFFFF", "#133398", "#09B4BB", "#D93B26"],
  turkuaz: ["#87E3E4", "#101E4B", "#FFFFFF", "#D93B26"],
  zumrut: ["#A6E2B5", "#0B3B2A", "#00844A", "#FFFFFF"],
  mercan: ["#FFC0AF", "#4A1420", "#D93B26", "#FFFFFF"],
  yaldiz: ["#F1CC62", "#101E4B", "#FFFFFF", "#1541B6"],
  leylak: ["#DEC3FF", "#2A1657", "#FFFFFF", "#1541B6"],
};
