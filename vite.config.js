import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// base: "./" -> relative asset paths so the built file also works via file:// (double-click)
// viteSingleFile -> inline all JS/CSS into one self-contained index.html (no CDN, offline-capable)
// Önizleme: Cloudflare main dışındaki bir dalı derlerken içerik de aynı adlı içerik dalından okunur
// (dal yoksa main'den). Canlı sürüm her zaman main'i okur. Elle denemek için: ICERIK_DAL=dal-adi npm run build
const dal = process.env.ICERIK_DAL || process.env.WORKERS_CI_BRANCH || "main";
export default defineConfig({
  base: "./",
  define: { __ICERIK_DAL__: JSON.stringify(/^[\w./-]+$/.test(dal) ? dal : "main") },
  plugins: [react(), viteSingleFile()],
  build: {
    target: "es2018",
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
  },
});
