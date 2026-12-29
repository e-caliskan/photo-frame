# foto-frame

**Siteyi aç: <https://e-caliskan.github.io/photo-frame/>**

Üstünde isim veya ay yazan, arkasında neodyum mıknatıs yuvaları bulunan altıgen fotoğraf çerçevesi tasarlama sayfası. Sonucu 3B yazıcı için STL olarak verir. Tüm hesap tarayıcıda yapılır.

*Design hexagonal photo frames with a name on top and neodymium magnet pockets in the back, then download them as STL for 3D printing. Runs entirely in the browser, in Turkish and English.*

## Özellikler

- İki satır yazı, Türkçe karakterli altı yazı tipi, ♥ ve ★
- Alt satırın çerçeveye ne kadar gömüleceği
- 40–250 mm en, ayarlanabilir kenar genişliği, derinlik ve taban
- Mıknatıs çapı, kalınlığı, boşluk payı, delik sayısı ve yeri
- Numaralı set: örneğin 1–12 ay için 12 STL içeren ZIP
- Fotoğrafı kesmek için gerçek boyutlu şablon: kâğıda SVG, 3B yazıcıya ortası boş STL

## Baskı

Arka yüz tablaya gelecek şekilde, desteksiz bas. 0,4 mm nozül ve 0,2 mm katman yeterli. Fotoğraf önden yapıştırılır. Kesim şablonunu fotoğrafın üstüne koyup dış kenarından kes. Sete başlamadan önce tek çerçeve basıp mıknatısın deliğe oturduğunu dene, gerekirse "Çapa eklenen boşluk" ayarını değiştir.

Küçük mıknatıslar yutulursa tehlikelidir. Yapıştır ve çocuklardan uzak tut.

## Yerel kullanım

`index.html` dosyasını tarayıcıda aç. Derleme veya kurulum gerekmez.

| Dosya | İşlev |
|---|---|
| `index.html`, `stil.css`, `sayfa.js` | Arayüz, ayarlar ve indirme |
| `motor.js` | Çerçeve, yazı ve mıknatıs geometrisi, STL |
| `sahne.js` | 3B önizleme |
| `dil.js` | Türkçe ve İngilizce |
| `harfler.js` | Vektör harfler |
| `kontrol.cjs` | Geometri testi: `node kontrol.cjs` |
| `araclar/` | `harfler.js` ve `lib/paket.js` dosyalarını üreten betikler |

three 0.188.0 (MIT), manifold-3d 4.0.0 (Apache-2.0) ve fflate 0.8.2 (MIT) kullanır. Lisanslar [`lib`](lib), yazı tiplerinin OFL metinleri [`yazi`](yazi) klasöründedir.
