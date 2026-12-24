# ApexFlow
IELTS, TOEFL, YDS ve YÖKDİL hazırlık uygulaması (arayüz Türkçe ve İngilizce).
Vite + React, çıktı tek dosya: `dist/index.html`.

- **Kitaplık:** 53 kitap, 312 saat insan sesi (LibriVox). Kelimeye dokununca Türkçesi açılır.
- **Sözlük:** 44 bin madde, İngilizce ve Türkçe arama, çevirili örnekler, kitaplardan alıntılar.
- **Cümle Antrenmanı:** 90 bin çevirili cümle, beş çalışma.
- **Tam Denemeler:** YDS, YÖKDİL, IELTS ve 2026 biçimiyle TOEFL; süre, cevap kâğıdı, açıklamalar.
- **Ses Laboratuvarı, Konuşma Sınavı, Dinleme Odası**
- **Program** (ÖSYM takvimiyle), **Yanlış Defteri**, aralıklı kelime tekrarı, gramer ve sınav alıştırmaları.

```
npm install
npm run dev      # geliştirme
npm test         # ölçüm motoru, tekrar algoritması, kaynaklar, puanlama, renk paleti, metinler
npm run build    # -> dist/index.html
```

## Yayın (Cloudflare Workers)
`main`'e giden her push otomatik derlenir ve yayınlanır. Ayarlar `wrangler.jsonc` içinde.

İçerik ayrı bir depodadır ([Apexlanguage](https://github.com/manwesulimoo7/Apexlanguage)): `content.json` kelime ve sorular,
`kaynak/` kitaplar, sözlük, cümleler ve denemeler. Kod değişmeden büyür. Kaynak ve lisanslar: `kaynak/KAYNAKLAR.md`.
Proje kuralları ve mimari: `CLAUDE.md`.
