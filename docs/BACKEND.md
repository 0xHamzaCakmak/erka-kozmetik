# ERKA • MySQL ve yayın

## Yerel bağlantı

Kurulumda yalnız `scripts/migrate.ts --local` komutu kardeş projenin `backend/.env` dosyasındaki MySQL bağlantı ayarlarını okur. Komut yalnızca yerel adresleri kabul eder. culinary-architect tablolarını kullanmaz. ERKA için erka veritabanı ve erka_app hesabı oluşturulur. Sunucuda ve uygulamada ayrı kullanıcılar vardır. Kök hesap parolası ERKA’ya kopyalanmaz. Uygulama ve işçi bundan sonra bağımsız çalışır.

- Sürücü mysql2/promise. Şema kaynağı database/schema.ts, üretilen SQL dosyaları database/migrations içinde ve uygulama geçmişi schema_history tablosundadır. Eski database/001.sql arşiv olarak kalır. İlk iki kurulum kaydı migrations tablosunda korunur.
- Çalışma hesabı erka.* içinde SELECT, INSERT, UPDATE, DELETE ile sınırlı. MySQL parolası ve hız sınırı için kullanılan gizli değer Git dışındaki .env.local dosyasındadır.
- Yerel yönetim adresi http://127.0.0.1:3124/admin/ . İlk kullanıcı bilgisi .private/erka.txt dosyasında bulunur. İkinci satır kullanıcı adı, üçüncü satır paroladır. Yerel ilk kullanıcıda kod alanı boş bırakılır. Dosyayı parola yöneticisine aktardıktan sonra özel dosyayı koruyun. Yerel entegrasyon testi geçici bir test hesabı açar ve işlem sonunda test kayıtlarını temizler.
- Yeni kullanıcı için `npm run staff -- kullanici sales` komutunda sales, editor veya admin rolünü seçin. `npm run staff -- kullanici disable` ilgili kullanıcının oturumlarını kapatıp hesabını devre dışı bırakır. Yeni hesap için yeni ad kullanın.
- Editör sayfa, marka ve ürün yönetimine, satış rolü taleplere ve temiz dosyalara, yönetici tüm bu ekranlara ve işlem geçmişine erişir. Sayfa kaydı doğrudan yayınlar. Önceki içerik page_versions tablosunda tutulur. Eski sürüm yeniden yayınlandığında yeni bir sürüm oluşur. Eşzamanlı değişikliklerde güncel olmayan kayda 409 döner.
- MySQL’den sayfa metinleri, kategori adları ve görünür markalar okunur. Şablonlar, bölüm sıralaması, sayfa adresleri, ana sayfa alt bölümleri, bölge listeleri, menü etiketleri ve sabit sayfa görselleri kodda kalır. Yönetim ekranı tam bir medya veya yetki yönetim sistemi değildir. Bazı içerik satırları yalnız meta açıklamasında veya veri kaynağında kullanılır.

## Veri akışı

| Adres | İşlev |
|---|---|
| POST /api/enquiries/ | multipart/form-data, UUID Idempotency-Key başlığı. Başarıda 201 ve referans, aynı anahtar ve aynı içerikte 200 ile önceki referans. |
| GET /api/admin/ | Oturumdaki kişinin yetkisine göre talepler, katalog, sayfa içeriği veya işlem geçmişi. Satış listesi sayfa başına 50 kayıt. |
| POST /api/admin/ | Giriş, çıkış, atama, durum, ekip içi not, içerik ve sürüm işlemleri. |
| POST /api/catalogue/ | Yönetici veya editör için marka ve ürün ekleme, güncelleme, görsel yükleme veya kaldırma. |
| GET /api/catalogue/?image=… | Kataloğa yüklenmiş görsel. Gizli kayıtların yüklenen görsellerini yalnızca yönetici ve editör görebilir. |
| GET /api/attachment/?ref=… | Yetkili kullanıcıya yalnızca temiz sonucu bulunan dosyayı indirir. |

Talepler enquiries tablosuna, ekler attachments tablosuna, bildirimler outbox tablosuna tek işlemde yazılır. Müşteriye yalnızca kalıcı kayıttan sonra referans gösterilir. Türkiye varışı yurt içine, diğer varışlar ihracata, katalog istekleri katalog ekibine düşer. Kuyruğa atama otomatik, personele atama panelden yapılır. İlk insan yanıtını satış sorumlusu panelde işaretler. Otomatik posta bu süreyi kapatmaz.

PDF ve XLSX için boyut sınırı 10 MiB. PDF yapısı veya XLSX paket dizini kontrol edilir. Zararlı yazılım taraması ayrı aşamadır. Dosyalar MySQL içinde, public dizininin dışında saklanır. Bekleyen veya reddedilen dosyaların indirme yolu kapalıdır.

## Canlı sunucu

Otomatik dağıtım için [deploy.sh kılavuzunu](DEPLOYMENT.md) kullanın. Aşağıdaki işlem sırası elle kurulum içindir. Betik PM2 ile işçiyi de başlattığından ayrıca zamanlayıcı kurmayın.

1. Yalnızca uygulama kaynağını dağıtın. .private, .env.local, tmp, .next, docs, müşteri verileri ve yerel testleri sunucu paketine taşımayın. Yerel veritabanını canlıya kopyalamayın.
2. Canlı culinary-architect ile aynı MySQL sunucusunda ayrı `erka` veritabanını utf8mb4 ile açın. Kurulum hesabına yalnız erka üzerinde gerekli DDL ve DML izinlerini, uygulama hesabına yalnız erka üzerinde SELECT, INSERT, UPDATE, DELETE izinlerini verin. max_allowed_packet değerini eklerden büyük tutun. En az 16 MiB önerilir.
3. .env.example alanlarını sunucu ortamında tanımlayın. DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD ve DB_NAME değişkenleri DATABASE_URL adresinden önce gelir. URL kullanacaksanız DB_* değerlerini kaldırın. Şema adı daima erka olmalı. Uzak bağlantılarda TLS ve sunucu kimliği doğrulaması etkin. Özel CA için DB_SSL_CA dosya yolunu tanımlayın. Yerel MySQL bağlantısında isteğe bağlı DB_SERVER_PUBLIC_KEY_FILE kullanılabilir.
4. ERKA_LOCAL=0, APP_ORIGIN gerçek HTTPS adresi (sonunda eğik çizgi olmadan), RATE_SECRET rastgele ve ortama özel olmalı. Uygulama portunu dışarıya açmayın. Nginx gelen Host değerini korumalı, X-Real-IP başlığını kendisi yazmalı ve istek gövdesini 11m ile sınırlamalı. Yalnız bu yapılandırmada TRUST_PROXY=1 kullanın. Aksi halde doğrudan istekler tek hız kotasını paylaşır.
5. `npm ci` ardından yalnız kurulum sürecine verilen ortam değişkenleriyle `npm run db:migrate` çalıştırın. Komut değerleri process.env üzerinden alır. Sonra kısıtlı uygulama hesabına geçin. `npm run staff -- erka-admin admin` ile canlıya özel hesabı üretin. Özel çıktıdaki otpauth URI bilgisini doğrulayıcıya aktarın. Parola ve ikinci faktör anahtarını ayrı tutun. Kimlik dosyasını dağıtmayın.
6. Uygulama hesabıyla `npm run build`, `npm run check` ve `npm start -- -H 127.0.0.1 -p 3124` çalıştırın. Süreci PM2 veya systemd ile yönetin. Derleme sayfaları MySQL’den okur. Gerekli ortam değişkenleri derlemede de sağlanmalıdır.
7. İşçiyi aynı ortamla proje kökünde dakikada bir `npm run worker` olarak zamanlayın. Tek seferlik çalışır ve MySQL kilidiyle eşzamanlı çalışmayı sınırlar. SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM, DOMESTIC_EMAIL, EXPORT_EMAIL, CATALOGUE_EMAIL ve MANAGER_EMAIL değerlerini doğrulayın. SMTP mevcut değilse bildirimler bekler. Hatalı gönderimlerde artan aralıklarla tekrar denenir. CLAMDSCAN çalıştırılabilir clamdscan dosyasının tam yoludur. Çalışan clamd ve güncel imza veritabanı gerekir. Tarayıcı yoksa karantina devam eder.
8. Çalışma saatleri onaylandığında WORK_WEEK alanına virgülle ayrılmış gün numaralarını (0 pazar), WORK_OPEN ve WORK_CLOSE alanlarına SS:DD biçiminde saatleri, HOLIDAYS alanına virgülle ayrılmış YYYY-AA-GG tarihlerini yazın. Tek günlük mesai aralığı Türkiye saati UTC+03 kabul edilir. Takvim yoksa hedef hesaplanmaz. Yeni taleplerde 90 ve 120 açık dakika için uyarı ve gecikme bildirimleri oluşturulur.
9. Yayın öncesinde KVKK ve diğer yasal metinler, adresler, saklama ve imha politikası, yedekleme ve geri yükleme, e-posta teslimatı, tarayıcı ve onaylı marka izinleri kontrol edilmelidir. Yerel geliştirme önizlemesinde indeksleme kapalıdır.

## Kontroller

`npm test` iş takvimi, yönlendirme, dosya ve bağlantı kurallarını sınar. `npm run test:backend` çalışan 3124 sunucusunu, yerel ERKA hesabını ve geçici test verilerini kullanır. `npx tsx --env-file=.env.local tests/roles.ts` geçici hesaplarla yetki ve ikinci faktör denetimi yapar. Canlı sunucuda entegrasyon testlerini çalıştırmayın. Testler sadece ürettikleri talepleri ve geçici hesapları temizler. Normal yönetici giriş kaydı ve süreli hız sayaçları tutulur.

## Teklif takibi

Müşteri gönderimi başarıyla tamamlandığında talep ve bildirim kuyruğu aynı işlemde MySQL'e yazılır. **Talepler** ekranında **yeni teklif talebi** sayacını seçerek sadece yeni teklifleri görebilirsiniz. Liste açık ve görünürken her 30 saniyede ve sekmeye dönüldüğünde yenilenir. Talep ayrıntıları açıkken düzenlemeyi kesmemek için otomatik yenileme durur. Elle yenilemek için **Yenile** seçeneğini kullanın.

Firma, ürün, e-posta ve referansla arama yapabilir, kuyruk, tür, durum ve sorumluya göre filtreleyebilirsiniz. Ayrıntıyı açıp sorumlu, durum ve ekip içi notu **Güncelle** ile kaydedin. Talep geçmişinde değişiklik zamanı ve işlemi yapan kişi görünür. Notlar müşteriye gönderilmez. Teklif verildi veya ilk yanıt verildi durumuna geçmek yanıt zamanını kaydeder. Bu işlem fiyat teklifi e-postası göndermez.

Panel kaydı için SMTP gerekmez. E-posta teslimi, süre uyarıları ve yüklenen eklerin taranması ayrı çalışan işçi ve ortam yapılandırmasına bağlıdır. Katalog yönetimi için [ürün kılavuzuna](PRODUCTS.md) bakın.
