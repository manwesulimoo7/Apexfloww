/* ============================================================
   APEXFLOW :: BİÇİM — sınavların resmî bölümleri (saf veri)
   Her sınavın kaynağı, sürümü ve denetlendiği tarih burada durur.
   Biçim değişince yalnız bu dosya ve kaynak/paket değişir.
   no: kitapçıktaki soru aralığı · n: sınavdaki soru sayısı
   eski: aynı başlığı çalıştıran, uygulamadaki dört şıklı eski havuz
============================================================ */
export const DENETIM = "2026-12-26";
export const BICIM = {
  YDS: {
    ad: "YDS / e-YDS", surum: "2026-YDS/1", n: 80, dk: 180, sik: 5,
    kaynak: [["ÖSYM 2026-YDS Kılavuzu", "https://dokuman.osym.gov.tr/pdfdokuman/2026/YDS-1/kilavuz_yd1d18022026.pdf"], ["ÖSYM 2026-YDS/1 temel soru kitapçığı", "https://dokuman.osym.gov.tr/pdfdokuman/2026/YDS-1/TSK/arp_yd1d05042026.pdf"]],
    not: ["80 soru, 180 dakika, beş seçenek; yanlış doğruyu götürmez. Dinleme, konuşma ve yazma yoktur.", "80 questions, 180 minutes, five options, no penalty for wrong answers. There is no listening, speaking or writing."],
    b: [
      { tur: "kelime", ad: ["Kelime bilgisi", "Vocabulary"], no: [1, 6], is: ["Cümleye anlamca ve kullanımca uyan kelimeyi bul", "Find the word that fits in meaning and use"] },
      { tur: "yapi", ad: ["Dil bilgisi", "Grammar"], no: [7, 16], is: ["Zaman, edat, bağlaç ve kip boşluklarını doldur", "Fill gaps with tenses, prepositions, linkers and modals"] },
      { tur: "cloze", ad: ["Boşluklu paragraf", "Cloze test"], no: [17, 26], is: ["Bir paragrafta beş boşluk", "Five gaps in one paragraph"], eski: ["cloze", "acloze"] },
      { tur: "tamamla", ad: ["Cümle tamamlama", "Sentence completion"], no: [27, 36], is: ["Yarım cümleyi mantığı ve yapısı uyan parçayla bitir", "Finish the sentence with the part that fits in logic and structure"] },
      { tur: "ceviri", ad: ["Çeviri", "Translation"], no: [37, 42], is: ["İki yönde en yakın çeviriyi seç", "Choose the closest translation, both ways"], eski: ["translate"] },
      { tur: "okuma", ad: ["Okuma parçaları", "Reading passages"], no: [43, 62], is: ["Beş metin, her birinde dört soru", "Five texts with four questions each"] },
      { tur: "diyalog", ad: ["Diyalog tamamlama", "Dialogue completion"], no: [63, 67], is: ["Eksik repliği seç", "Choose the missing line"], eski: ["dialogue"] },
      { tur: "yakin", ad: ["Anlamca en yakın cümle", "Closest in meaning"], no: [68, 71], is: ["Aynı anlamı başka yapıyla veren cümleyi bul", "Find the sentence that says the same with another structure"], eski: ["restate"] },
      { tur: "paragraf", ad: ["Paragraf tamamlama", "Paragraph completion"], no: [72, 75], is: ["Paragrafın eksik cümlesini bul", "Find the missing sentence of the paragraph"], eski: ["paracomp"] },
      { tur: "akis", ad: ["Akışı bozan cümle", "Irrelevant sentence"], no: [76, 80], is: ["Anlam bütünlüğünü bozan cümleyi çıkar", "Take out the sentence that breaks the flow"], eski: ["oddout", "oddxray"] },
    ],
  },
  YOKDIL: {
    ad: "YÖKDİL", surum: "2026-YÖKDİL/2", n: 80, dk: 180, sik: 5, alan: [["fen", "Fen Bilimleri", "Science"], ["saglik", "Sağlık Bilimleri", "Health Sciences"], ["sosyal", "Sosyal Bilimler", "Social Sciences"]],
    kaynak: [["ÖSYM 2026-YÖKDİL/2 İngilizce Fen Bilimleri kitapçığı", "https://dokuman.osym.gov.tr/web/2026/8/ngilizce-fen-bilimleri-testi-ve-cevap-anahtari-10-4ehn8t-09134606.pdf"], ["ÖSYM 2026-YÖKDİL/2 İngilizce Sosyal Bilimler kitapçığı", "https://dokuman.osym.gov.tr/web/2026/8/ngilizce-sosyal-bilimler-testi-ve-cevap-anahtari-10-8eh7a1-09134606.pdf"]],
    not: ["80 soru, 180 dakika, beş seçenek. Metinler alana göre değişir; diyalog ve anlamca en yakın cümle sorusu yoktur.", "80 questions, 180 minutes, five options. Texts depend on your field; there are no dialogue or closest-in-meaning questions."],
    b: [
      { tur: "kelime", ad: ["Kelime ve yapı", "Vocabulary and structure"], no: [1, 20], is: ["Alan cümlelerinde kelime, zaman, edat ve bağlaç", "Words, tenses, prepositions and linkers in field sentences"] },
      { tur: "cloze", ad: ["Boşluklu paragraf", "Cloze test"], no: [21, 30], is: ["Bir paragrafta beş boşluk", "Five gaps in one paragraph"], eski: ["cloze", "acloze"] },
      { tur: "tamamla", ad: ["Cümle tamamlama", "Sentence completion"], no: [31, 41], is: ["Yarım cümleyi mantığı ve yapısı uyan parçayla bitir", "Finish the sentence with the part that fits in logic and structure"] },
      { tur: "ceviri", ad: ["Çeviri", "Translation"], no: [42, 53], is: ["Altı İngilizceden Türkçeye, altı Türkçeden İngilizceye", "Six from English, six into English"], eski: ["translate"] },
      { tur: "paragraf", ad: ["Paragraf tamamlama", "Paragraph completion"], no: [54, 59], is: ["Paragrafın eksik cümlesini bul", "Find the missing sentence of the paragraph"], eski: ["paracomp"] },
      { tur: "akis", ad: ["Akışı bozan cümle", "Irrelevant sentence"], no: [60, 65], is: ["Anlam bütünlüğünü bozan cümleyi çıkar", "Take out the sentence that breaks the flow"], eski: ["oddout", "oddxray"] },
      { tur: "okuma", ad: ["Okuma parçaları", "Reading passages"], no: [66, 80], is: ["Beş metin, her birinde üç soru", "Five texts with three questions each"] },
    ],
  },
  IELTS: {
    ad: "IELTS Academic", surum: "ielts.org, 2026", n: 40, dk: 60, sik: 4,
    kaynak: [["IELTS Academic Reading", "https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-reading"], ["IELTS Academic, ayrıntılı biçim", "https://ielts.org/organisations/ielts-for-organisations/test-types/ielts-academic-test/academic-test-format-in-detail"]],
    not: ["Reading: 3 bölüm, 40 soru, 60 dakika. Okuma başlıkları ielts.org'un saydığı soru türleridir; “cümle yerleştirme” bu listede yoktur. Writing 60, Speaking 11–14 dakikadır.", "Reading: 3 sections, 40 questions, 60 minutes. The reading headings are the question types listed on ielts.org; sentence insertion isn't one of them. Writing takes 60 minutes and Speaking 11–14."],
    b: [
      { tur: "tfng", ad: ["True / False / Not Given", "True / False / Not Given"], is: ["Bilgiyi metinle karşılaştır", "Check information against the text"] },
      { tur: "ynng", ad: ["Yes / No / Not Given", "Yes / No / Not Given"], is: ["Yazarın görüşünü ayır", "Tell the writer's views apart"] },
      { tur: "baslik", ad: ["Başlık eşleştirme", "Matching headings"], is: ["Paragrafın ana fikrini bul", "Find the main idea of a paragraph"] },
      { tur: "bilgi", ad: ["Bilgi eşleştirme", "Matching information"], is: ["Bilginin hangi paragrafta olduğunu bul", "Find which paragraph has the information"] },
      { tur: "ozellik", ad: ["Özellik eşleştirme", "Matching features"], is: ["Görüşü kişiyle, özelliği nesneyle eşle", "Match views to people or features to things"] },
      { tur: "sonu", ad: ["Cümle sonu eşleştirme", "Matching sentence endings"], is: ["Yarım cümleyi listedeki doğru sonla bitir", "Finish each sentence with the right ending from a list"] },
      { tur: "doldur", ad: ["Cümle, özet ve not tamamlama", "Sentence, summary and note completion"], is: ["Boşluğu metindeki kelimeyle doldur", "Fill the gap with words from the text"] },
      { tur: "kisa", ad: ["Kısa cevap", "Short-answer questions"], is: ["En çok üç kelimeyle cevapla", "Answer in up to three words"] },
      { tur: "secme", ad: ["Çoktan seçme", "Multiple choice"], is: ["Dört seçenekten doğru olanı bul", "Choose from four options"] },
      { tur: "@dinle", ad: ["Listening", "Listening"], is: ["Dört bölüm, 40 soru: konuşma, tanıtım, harita, not ve ders", "Four parts, 40 questions: conversations, tours, maps, notes and lectures"], git: ["listening", { exam: "IELTS" }] },
      { tur: "@gorev1", ad: ["Writing Task 1", "Writing Task 1"], is: ["Grafik, tablo, süreç ya da haritayı 20 dakikada özetle", "Summarise a chart, table, process or map in 20 minutes"], git: ["writing", { grup: "ielts" }] },
      { tur: "@gorev2", ad: ["Writing Task 2", "Writing Task 2"], is: ["40 dakikada en az 250 kelimelik tartışma yazısı", "An essay of at least 250 words in 40 minutes"], git: ["writing", { grup: "ielts" }] },
      { tur: "@konusma", ad: ["Speaking", "Speaking"], is: ["Üç bölüm, 11–14 dakika", "Three parts, 11–14 minutes"], git: ["speakexam", { exam: "IELTS" }] },
    ],
  },
  TOEFL: {
    ad: "TOEFL iBT", surum: "21 Ocak 2026 sonrası", surum_en: "since 21 January 2026", sik: 4,
    kaynak: [["ETS, TOEFL iBT Test Content", "https://www.ets.org/toefl/ibt/about/content/"], ["ETS, TOEFL iBT Teacher FAQ", "https://www.ets.org/content/dam/ets-org/pdfs/toefl/teacher-faq.pdf"]],
    not: ["Reading 50 madde ve 30 dakika, Listening 47 madde ve 29 dakika, Writing 12 madde ve 23 dakika, Speaking 11 madde ve 8 dakika. Gerçek sınavda Reading ve Listening uyarlanabilir; buradaki setler sabittir.", "Reading 50 items in 30 min, Listening 47 in 29, Writing 12 in 23, Speaking 11 in 8. The real Reading and Listening sections are adaptive; the sets here are fixed."],
    b: [
      { tur: "gunluk", ad: ["Read in Daily Life", "Read in Daily Life"], is: ["Duyuru, e-posta ve ilan oku", "Read notices, emails and ads"] },
      { tur: "akademik", ad: ["Read an Academic Passage", "Read an Academic Passage"], is: ["Kısa akademik metin ve sorular", "A short academic text with questions"] },
      { tur: "cevap", ad: ["Listen and Choose a Response", "Listen and Choose a Response"], is: ["Söylenen söze uygun karşılığı seç", "Choose the reply that fits what you hear"] },
      { tur: "@dinle", ad: ["Conversation, Announcement, Academic Talk", "Conversation, Announcement, Academic Talk"], is: ["Kampüs konuşmaları, duyurular ve kısa dersler", "Campus conversations, announcements and short talks"], git: ["listening", { exam: "TOEFL" }] },
      { tur: "dizi", ad: ["Build a Sentence", "Build a Sentence"], is: ["Verilen kelimelerle doğal cümle kur", "Build a natural sentence from the words"] },
      { tur: "@eposta", ad: ["Write an Email", "Write an Email"], is: ["Yedi dakikada bir e-posta", "One email in seven minutes"], git: ["writing", { grup: "toefl" }] },
      { tur: "@tartisma", ad: ["Write for an Academic Discussion", "Write for an Academic Discussion"], is: ["Sınıf tartışmasına kendi görüşünle katıl", "Join a class discussion with your own view"], git: ["writing", { grup: "toefl" }] },
      { tur: "@konusma", ad: ["Listen and Repeat, Take an Interview", "Listen and Repeat, Take an Interview"], is: ["Konuşma bölümünün iki görevi", "The two speaking tasks"], git: ["speakexam", { exam: "TOEFL" }] },
    ],
  },
};
export const turAdi = (sinav, tur) => { const b = BICIM[sinav] && BICIM[sinav].b.find((x) => x.tur === tur); return b ? b.ad : [tur, tur]; };
export const adet = (b) => (b.no ? b.no[1] - b.no[0] + 1 : null);
