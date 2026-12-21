# ERKA • Responsive inceleme ve teslim

21 Aralık 2026 · Yerel production derlemesi · Windows · Node.js 22.23.1

## Öncelikli bulgular ve yapılan düzeltmeler

Başlangıçta klasörde yalnızca proje PDF’si vardı. Eski sürümle kıyaslama yapılamadı. Aşağıdaki bulgular yeni tanıtım sürümüne aittir.

| Öncelik | Bulgu | Çözüm ve kontrol |
|---|---|---|
| Yüksek | İçerik aktarımında P sayfaları bir satır kaydı. | PDF sayfa eşleştirmesi düzeltildi. 21 çift başlık ve rota listesi incelendi. |
| Yüksek | WebKit’te Tab sonrasında Enter ile marka seçimi gerçekleşmedi. | Aşağı ve yukarı oklarla gezinme, tek sonuçta Enter desteği eklendi. Üç motorda aşağı ok ve Enter ile L’Oréal Paris teklif ekranına taşındı. WebKit’in varsayılan Tab davranışı ayrıca değiştirilmedi. |
| Yüksek | Dil değiştirilince taslaktaki düzenlemeler kaybolabiliyordu. | Aynı sekmede geçici aktarım ve yeniden dosya seçme uyarısı eklendi. Üç motorda firma alanı ve uyarı doğrulandı. |
| Orta | Kategori listesinde yinelenen fotoğraflar ürün gruplarını ayırt etmeyi zorlaştırdı. | 17 farklı temsili görsel kullanıldı. Mobil, tablet ve masaüstü listeleri incelendi. |
| Orta | Ana görsel zeminden kopuyordu. Mobil alt menü uzundu ve kart okları tek başına satıra düşüyordu. | Görsel sütuna hizalandı. Mobil alt menü açılır hale geldi. En dar ekranlarda dekoratif oklar kaldırıldı. |
| Test yöntemi | Playwright, sabit üst menüde tıklama öncesi otomatik kaydırma yaptı. | Ekranda görünen düğmenin merkezine tıklanarak test tekrarlandı. Üç motorda Escape sonrasında başlangıçtaki 350 px korundu. |

## Ölçüm kapsamı

- Production build ve TypeScript denetimi tamamlandı. 38 sayfa kimliği, Türkçe ve İngilizce toplam 76 adres. P21 tasarım önizlemesi bu sayıya dahil. / adresi 302 ile /en/ adresine, bilinmeyen /tr/yok/ ve /en/yok/ yolları 404 durumuna gider.
- Chromium ile 76 × 34 = 2.584 yerleşim kontrolü. Belgede yatay taşma, ölçülen üst menü, kart, buton grubu, form ve alt menü kardeş öğelerinde çakışma, tek H1 denetimi veya görsel oranında hata saptanmadı. Sayfa yüklemelerinde 0 yakalanmamış tarayıcı hatası ve 0 fetch/XHR çağrısı. HTML, JS, CSS, font ve medya istekleri bu son sayıya dahil değildir.
- Görseller önce yüklenip sonra tarayıcı yeniden boyutlandırıldı. Aynı sayfada değişik genişlikler denendi. Kapalı paneller ve tarayıcının yerel form denetimlerinin iç metni genel taşma ölçümünün dışındadır. Açık menüler ayrıca akış testlerinde denendi. Sayfa taşması CSS ile gizlenmedi.
- 320×568, 768×1024 ve 1440×900 için ana sayfa, kategoriler, markalar, hakkımızda, iletişim ve teklif ekranlarının iki dilde 36 tam sayfa görüntüsü üretildi. Tam sayfa görüntüleri küçültülmüş karşılaştırma panolarında görsel olarak incelendi. Diğer rotalarda otomatik ölçüm yapıldı.
- Chromium, Firefox ve WebKit ile 320×568 mobil menü, Escape, K03 dil geçişi, kategori ve marka sayısı, sonuçsuz arama, eti ve loreal aramaları, boş form odağı, dil geçişinde dosya uyarısı, 320×300 daraltılmış alanda taslak indirme, 1440×900 kategori menüsü ve 404 denendi.
- Chromium dokunma emülasyonunda 390×844 ve 2× piksel yoğunluğunda iki dilde menü araması, ETİ seçimi, .txt reddi, alt menü açma ve kesintisiz uzun başlık denendi. Komut `node tests/touch.mjs`.

### Test edilen boyutlar

320×568, 360×640, 374×667, 375×667, 375×812, 390×844, 393×852, 412×915, 414×896, 430×932, 479×900, 480×900, 568×320, 599×960, 600×960, 767×1024, 768×1024, 820×1180, 834×1194, 1023×768, 1024×768, 1024×1366, 1180×820, 1199×800, 1200×800, 1280×720, 1366×768, 1439×900, 1440×900, 1536×864, 1600×900, 1920×1080, 2560×1440, 3840×2160.

## Yerel performans

Her hücre tek Chromium açılışını temsil eder. Ağ ve işlemci yavaşlatması yoktur. Değerler saha ölçümü veya üretim garantisi değildir.

| Dil ve genişlik | Aktarılan bayt | JS bayt | LCP | CLS |
|---|---:|---:|---:|---:|
| TR 390 | 517453 | 171826 | 160 ms | 0 |
| TR 1440 | 663131 | 171826 | 124 ms | 0,00291 |
| EN 390 | 501859 | 171826 | 100 ms | 0,00063 |
| EN 1440 | 647537 | 171826 | 124 ms | 0,00269 |

## PDF ile kalan farklar ve doğrulanmayan alanlar

- Tanıtım aşamasında 33 geçmiş pazar bölgesel liste olarak sunuldu. Harita, onaysız rakamlar, marka ilişkileri, sertifikalar, film ve canlı iletişim kanalları bekliyor. Ürün görselleri temsili WebP, ofis ve logo özgün PDF kaynaklıdır. Marka isimleri önizleme amaçlıdır.
- MySQL aşamasında üç formun gerçek kaydı ve ayrı taslak indirme eylemi doğrulandı. Açık SMTP ya da tarayıcı servisi bulunmadığı için teslimat ve temiz dosya indirme uçtan uca denenmedi.
- Yasal içerikler taslak, indeksleme kapalı. Hukuki uygunluk, alan adı, onaylı yayın içerikleri, yönlendirme geçmişi ve gerçek sunucu performansı doğrulanmadı.
- Fiziksel cihaz, gerçek mobil klavye, çentik, gerçek %200 tarayıcı yakınlaştırması, ekran okuyucu, tam WCAG denetimi, INP ve her ara piksel test edilmedi. Firefox ve WebKit’te yalnızca belirtilen akışlar sınandı.
- [24 kabul senaryosu](ACCEPTANCE.md) için test kapsamı aşağıda listelenmiştir. Tüm senaryoların üretim kabulü yapılmadı.

[Karşılaştırma galerisi](screens/index.html) · [Ölçüm kayıtları](screens/matrix.json) · [Tarayıcı akışları](flows.txt) · [Performans](performance.json) · [Eksik firma girdileri](PROGRESS.md)

## MySQL aşaması

Yerel MySQL 8.0.46 üzerinde iki şema sürümü uygulandı. 38 sayfa, 17 kategori ve 54 marka korundu. Next.js production build ve TypeScript geçti. Genel sayfalarda 2.584 ölçüm ve üç tarayıcıdaki kritik akışlar tekrar çalıştırıldı. Yeni yönetim ekranı genel tarama sayısına dahil değildir.

- Chromium’da üç formun kayıt ekranı, tek referans, eşzamanlı aynı istek, farklı içerikle anahtar çakışması, yarım palet reddi, eksik ürün, başka origin, sahte PDF, gerçek PDF karantinası, bekleyen posta kuyruğu ve atanmış satış kaydı doğrulandı. Test talepleri temizlendi.
- Yönetici kaydı, yetkisiz istek reddi, giriş, çıkış, eski sürüm çakışması, atanmış sorumlu, ilk yanıt ve taranmayan ekin indirme engeli geçti. Açık satış detayında 320, 768 ve 1440 px yatay taşma kontrolü geçti. P21 önizlemesinde geçici değişiklik yayınlandı ve önceki sürüm doğrulanarak geri alındı.
- Geçici editör ve satış hesaplarında ikinci faktör, aynı kodu tekrar kullanma engeli, işlem geçmişi, içerik ve dosya izinleri sınandı. Geçici hesaplar kaldırıldı. Hafta sonu ve tatil atlama ile 90/120 dakika hesabı örnek takvimde kontrol edildi.
- Geçerli XLSX yükleme, 10 MB sınırındaki gerçek aktarım, dış SMTP, gerçek virüs taraması, canlı veritabanı, canlı MFA kurulumu, gerçek işçi zamanlaması ve yedekten geri yükleme denenmedi. Otomatik testler bunlar için geçer sonucu vermez.
