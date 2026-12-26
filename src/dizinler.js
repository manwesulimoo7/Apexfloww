/* ============================================================
   APEXFLOW :: DİZİNLER — planlayıcının baktığı içerik dizinleri
   Hepsi küçük dosyalardır; bir kez iner, cihazda saklanır. Dinleme ya da
   yazma dizini gelmezse oturum onlarsız kurulur.
============================================================ */
import { loadDizin, loadBeceri, loadExams } from "./kaynak.js";
const bos = () => [];
export const kaynaklar = () => Promise.all([loadDizin("paket"), loadDizin("okuma"), loadDizin("ders"), loadDizin("dinleme").catch(bos), loadDizin("yazma").catch(bos), loadBeceri()]).then(([paket, okuma, ders, dinleme, yazma, B]) => ({ paket, okuma, ders, dinleme, yazma, B }));
/* deneme listesi; gelmezse null döner ve program deneme gününü varmış gibi kurar */
export const denemeler = () => loadExams().then((x) => x.d).catch(() => null);
