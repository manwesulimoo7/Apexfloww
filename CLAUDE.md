# ApexFlow — Proje Rehberi (Claude Code için)

Gamified İngilizce sınav hazırlık (IELTS/TOEFL/YDS/YÖKDİL) ve başlangıç İngilizcesi
öğrenme uygulaması. Arayüz varsayılan **Türkçe**, isteğe bağlı İngilizce.

## Mimari
- Vite + React 18 + lucide-react. **Tailwind YOK.**
- `vite-plugin-singlefile` ile TEK bir `dist/index.html` üretir (her şey gömülü,
  offline çalışır, file:// üzerinde ve statik hosting'te çalışır). Teslim edilen çıktı budur.
- **Veri koddan ayrıdır:**
  - `src/catalog.js` — tüm içerik (kelimeler, sorular, seviyeler, modül tanımları).
  - Uygulama açılışta uzak bir `content.json` çeker ve içeriği **BİRLEŞTİRİR**
    (asla silmez, id ile tekilleştirir, bozuk kayıtları sessizce eler). Yeni
    kelime/makale eklemek için KOD DEĞİŞMEZ; sadece content.json güncellenir.
- `src/lib.js` — durum + persistence (localStorage), SRS (SM-2) ve oturum kurucular, TTS, AI puanlama.
- `src/modules.jsx` — ana ekran ve modüller (Konuşma Sınavı hariç).
- `src/i18n.js` — bütün arayüz metinleri (tr + en aynı anahtarlar).
- **Görünüm:** `src/theme.js` (renkler) → `src/styles.jsx` (CSS) → `src/cini.jsx` (logo, üç top, hafta dalgası, soru topları).
- **Konuşma Sınavı:** `src/speaking.jsx` (ekranlar), `src/speech.js` (saf ölçüm: ses → duraklama, kelime
  düzeyi, bağlaç, tekrar puanı), `src/mic.js` (kayıt + tarayıcı tanıması), `src/speakbank.js` (sorular).
- **Kaynaklar (kitap, sözlük, cümle, deneme):** `src/kaynak.js` içerik deposundaki `kaynak/` klasöründen
  gerektiği kadarını indirir ve cihazda saklar (Cache API). Ekranlar: `kitaplik.jsx` (raf, okuyucu, ses çubuğu),
  `sozluk.jsx`, `kelime.jsx` (sözlük maddesi ve okurken açılan çekmece), `cumle.jsx`, `deneme.jsx`, `sesler.jsx`,
  `program.jsx` (program, Yanlış Defteri, resmî kaynaklar), `ev.jsx` (ana ekran gövdesi), `kapak.jsx` (kitap kapakları),
  `karne.jsx` (paylaşılan haftalık kart), `hata.jsx` (hata sınırı).
- **Saf mantık (ekran bilmez, testli):** `sinav.js` puanlama, `plan.js` günün işleri, `soru.js` cümleden soru kurma.
- `tests/` — `npm test` (node:test, ek paket yok).

## İçerik deposu: `Apexlanguage`
- `content.json` — kelime ve soru içeriği (eskisi gibi).
- `kaynak/` — kitaplar, sözlük, cümle bankası, denemeler, ses çiftleri, ÖSYM takvimi, bağlantılar. Lisanslar `kaynak/KAYNAKLAR.md`.
- `araclar/` — `kaynak/` klasörünü üreten betikler. Elle düzenleme: `deneme/*.txt` (YDS, YÖKDİL), `deneme/toefl1.py`,
  `ek_sozluk.txt`, `sesler.py`, `kitaplar.py`, `sade.py`. Üretilen dosyaları elle değiştirme.
- **Son adım her zaman `node araclar/surum.mjs`:** `bilgi.json`'daki sürümü ve sayıları yeniler. Sürüm değişmezse
  telefonlar eski kopyayı okumaya devam eder.
- Takvim yılda bir güncellenir: `kaynak/takvim.json` (ÖSYM açıklayınca).
- Yalnız kamu malı ya da açık lisanslı kaynak eklenir; ticari kullanımı yasaklayan (NC) lisans alınmaz.

## Tasarım dili: "Çini"
- Üç biçim: **karo** (kare, ince derz), **top** (daire), **dalga**. Logo çintemanidir: üç top "Apex", dalga "Flow".
  Toplar ve dalga süs değil göstergedir (ana ekranda bugün ve hafta, sınavda ses).
- Her rengin tek işi var: `act` dokunulan/seçili, `turq` ilerleme ve ses, `good` doğru, `bad` dikkat, `gold` kazanılan.
  Hex kodu yalnız `theme.js`'te durur; CSS'te değişken kullan.
- Beceri boyaları (`PAINT`) eşit açıklıkta; yeni renk eklerken bunu koru.
- Yazı en az 13px, kontrast en az 4,5:1. Büyük harfli etiket, gölge ve gradyan yok.
- Arayüz Gabarito, İngilizce metin Literata (`.en` ya da `var(--serif)`). Yazı tipleri gömülü (`src/fonts`, OFL).

## Kurallar
- Çıktı her zaman tek `index.html` olmalı; `npm run build` hatasız çalışmalı.
- Tarayıcı depolaması (localStorage/sessionStorage) YALNIZCA `src/lib.js` persistence
  katmanında kullanılır; bileşenlerde kullanma.
- Cevap mekaniği: tıklama değiştirilebilir → "Kontrol et" → doğru/yanlış + açıklama.
- İçerik şeması: vocab {id, lv, w, pos, tr, ex}; lv A1–C2; çoktan seçmeli `ans` 0'dan başlar.
- Kelime kartı `ex` (örnek cümle) alanını her zaman tırnak içinde gösterir → `ex` boş bırakılmamalı.
- Yeni modül: `MODULE_INFO` + `SKILLS` (catalog.js), `MODULE_ICON` (modules.jsx), yol (ApexFlow.jsx).
- Açılan pencere ve oturumlar `useKapat` (kelime.jsx) kullanır: Android geri tuşu ve Escape önce onları kapatır.
- Denemelerde doğru seçenek en uzun seçenek olmasın; cevap anahtarı dengeli dağılsın. Sorular özgün yazılır, ÖSYM/ETS/IELTS sorusu kopyalanmaz.
- Yeni metin: `i18n.js`'e hem tr hem en; yer tutucular aynı olmalı. Hepsini test denetler.
- Konuşma ölçümünde dürüst ol: telaffuz ve hata sayısı ölçülmez, band tahmini verilmez (Ses Laboratuvarı da yalnız
  tarayıcının hangi kelimeyi duyduğunu söyler); `RESEARCH` sabitleri Seedhouse vd. 2014'ten gelir, değiştirirken kaynağa bak.
- Mobil okunur, sade biçimlendirme. Bileşen metinlerinde akıcı, sade Türkçe.

## Build & Yayın
```
npm install
npm test           # renk kontrastı, SRS, ölçüm motoru, kaynaklar, puanlama, metinler
npm run build      # -> dist/index.html
```
Hosting **Cloudflare Workers** (static assets). Repo kökündeki `wrangler.jsonc`
config'i `./dist` klasörünü tek sayfalık uygulama (SPA) olarak sunar.

`main`'e her push → **Workers Builds** otomatik olarak derler (`npm run build`)
ve yayınlar (`npx wrangler deploy`). Build çıktısı `vite-plugin-singlefile` ile
tek dosya: `dist/index.html`.

Canlı adres `apexfloww.*.workers.dev` formatındadır (kesin adres Cloudflare
panelinde görünür). Netlify deployment'ı Haziran 2026'da emekli edildi.
