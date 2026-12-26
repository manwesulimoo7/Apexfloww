/* ============================================================
   APEXFLOW :: DİZİNLER — planlayıcının baktığı içerik dizinleri
   Hepsi küçük dosyalardır; bir kez iner, cihazda saklanır. Dinleme, yazma,
   kelime dosyası, konuşma ya da köprü dizini gelmezse oturum onlarsız kurulur.
============================================================ */
import { loadDizin, loadBeceri, loadExams, loadKopruListe } from "./kaynak.js";
import { VOCAB } from "./catalog.js";
const bos = () => [];
/* sınav düzeyinde cümlesi olan kelimeler ve kart kimliğinden kelimeye giden yol (kopru.js bunu bekler) */
export const kopruKaynak = () => loadKopruListe().then((kume) => ({ kume, bul: (id) => VOCAB.find((v) => v.id === id) })).catch(() => null);
export const kaynaklar = () => Promise.all([loadDizin("paket"), loadDizin("okuma"), loadDizin("ders"), loadDizin("dinleme").catch(bos), loadDizin("yazma").catch(bos), loadDizin("dosya").catch(bos), loadDizin("konusma").catch(bos), kopruKaynak(), loadBeceri()]).then(([paket, okuma, ders, dinleme, yazma, dosya, konusma, kopru, B]) => ({ paket, okuma, ders, dinleme, yazma, dosya, konusma, kopru, B }));
/* deneme listesi; gelmezse null döner ve program deneme gününü varmış gibi kurar */
export const denemeler = () => loadExams().then((x) => x.d).catch(() => null);
