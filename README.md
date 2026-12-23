# ApexFlow
IELTS, TOEFL, YDS ve YÖKDİL hazırlık uygulaması (arayüz Türkçe ve İngilizce).
Vite + React, çıktı tek dosya: `dist/index.html`.

```
npm install
npm run dev      # geliştirme
npm test         # ölçüm motoru, tekrar algoritması, renk paleti, metinler
npm run build    # -> dist/index.html
```

## Yayın (Cloudflare Workers)
`main`'e giden her push otomatik derlenir ve yayınlanır. Ayarlar `wrangler.jsonc` içinde.

İçerik (kelimeler vb.) ayrı bir `content.json` ile yönetilir; kod değişmeden büyür.
Proje kuralları ve mimari: `CLAUDE.md`.
