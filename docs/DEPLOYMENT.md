# ERKA • Code First ve Ubuntu dağıtımı

Paylaşımlı sunucuda otomatik kurulum ve HTTPS için [VPS kılavuzunu](VPS.md) izleyin.

## erka-admin için yalnızca parolayla giriş

VPS'de proje dizininde güncel sürümü dağıttıktan sonra `bash admin-password.sh` çalıştırın. 15–128 karakterlik benzersiz parolayı iki kez girin. Komut hesabı oluşturur veya etkin erka-admin yöneticisinin parolasını değiştirir, ikinci faktörünü kaldırır ve açık oturumlarını kapatır. Bu seçenekle aşağıdaki iki faktörlü ilk yönetici oluşturma adımını atlayın. Diğer kullanıcıların giriş koşulları değişmez.

### Profil üzerinden ilk şifreyi belirleme

Alternatif olarak dağıtım sonrasında proje dizininde `bash admin-password.sh --setup` çalıştırın. Bu komut erka-admin hesabını oluşturur veya mevcut şifresini hemen geçersiz kılar, iki aşamalı doğrulamayı kaldırır ve tüm oturumlarını kapatır. Terminaldeki özel bağlantıyı paylaşmayın. 15 dakika içinde bağlantıyı açıp geçici şifre olarak `123456` girin ve yeni şifrenizi kaydedin. Geçici şifre normal girişte kullanılamaz. Bağlantının süresi dolarsa komutu yeniden çalıştırın.

Sonraki değişiklikler için yönetim panelinde Profil sekmesini açın. Mevcut şifrenizi ve yeni şifrenizi girin. Kaydettiğinizde tüm oturumlar kapanır.

## Günlük kullanım

ERKA tek Next.js projesidir. Arayüz ve API aynı sürümle yayınlanır. HTTP uçları src/app/api, sunucu kuralları src/server, modeller database/schema.ts, uzun süren görevler scripts/worker.ts içindedir. PM2 web uygulamasını ve kuyruk işçisini ayrı süreçlerde çalıştırır.

Sunucuda güncel kaynak ağacının kökünden:

```bash
bash deploy.sh
```

Git ile çalışıyorsanız ve izlenen dal ayarlıysa `bash deploy.sh --pull` önce yerel değişiklik kontrolü yapıp fast-forward güncelleme alır. Klasör Git deposu değilse kaynak dosyalarını sunucuya güncelledikten sonra normal komutu kullanın. .env.local, .private, tmp, yerel yedekler, node_modules ve .next dizinlerini sunucuya kopyalamayın.

## Şema değişikliği

1. database/schema.ts dosyasında modeli düzenleyin. Başlangıçtan beri var olan SQL sorgularını etkileyen alanları src/server içinde de güncelleyin.
2. Yerelde aşağıdaki sırayı uygulayın. Üretilen SQL'i özellikle silme, yeniden adlandırma, varsayılan değerler ve dolu tablolara zorunlu sütun ekleme yönünden inceleyin.
   
   ```powershell
   npm.cmd run db:generate -- --name degisiklik_adi
   npm.cmd run db:check
   npm.cmd run db:local
   npm.cmd run db:status
   npm.cmd run test:migrations
   ```
3. Modeli, üretilmiş SQL'i ve database/migrations/meta dizinini birlikte sürümleyin. Eski migration dosyalarını değiştirmeyin. Ek veri dönüşümleri için `npm run db:generate -- --custom --name veri_duzeltmesi` ile sıralı yeni adım oluşturun. Birden fazla SQL ifadesini Drizzle'ın `--> statement-breakpoint` ayırıcısıyla ayırın. Model değişmemişse migration üretmeyin.
4. Sunucuda `bash deploy.sh` çalıştırın. Şema ile son anlık görüntü farklıysa yayın kontrolleri durur. Migration SQL'i canlıda kendiliğinden üretilmez.

db:local ve test:migrations yalnızca aynı makinedeki kardeş projenin yerel MySQL ayarlarını kullanır. Test kendisine rastgele isimli boş bir şema açıp bitince yalnızca o şemayı kaldırır. Uygulama yerel veya canlı çalışırken kardeş projeye ihtiyaç duymaz.

## İlk kurulum • aynı VPS üzerinde MySQL

Ubuntu üzerinde Bash, Node.js 22.23 veya uyumlu daha yeni bir sürüm, npm, PM2, MySQL 8 ve mysqldump, curl, tar, flock ve HTTPS sonlandıran Nginx gerekir. Ayrı bir dağıtım kullanıcısı kullanın. Varsayılan çalışma kökü $HOME/.local/share/erka, ilk port adayı 3124. Seçim shared/port dosyasına kaydedilir. ss komutu gereklidir. ERKA_HOME ve ERKA_PORT değişkenlerini tüm dağıtımlarda aynı tutun.

```bash
export ERKA_HOME="$HOME/.local/share/erka"
install -d -m 700 "$ERKA_HOME/shared"
install -m 600 /dev/null "$ERKA_HOME/shared/migration.env.new"
nano "$ERKA_HOME/shared/migration.env.new"
```

Bu dosyaya MySQL kurulum hesabının DB_USERNAME ve DB_PASSWORD satırlarını ekleyin. Node env dosyası biçimini kullanın, özel karakterli değerleri tırnak içine alın. İlk kurulumda hesabın erka veritabanını ve erka_app@localhost kullanıcısını oluşturma, erka.* üzerinde izin verme ve migration çalıştırma yetkileri bulunmalı. MySQL socket kimlik doğrulaması yerine TCP ile erişilebilen bir hesabı kullanın. Erişim bilgilerini komut satırı argümanlarına veya Git'e yazmayın.

```bash
mv -n "$ERKA_HOME/shared/migration.env.new" "$ERKA_HOME/shared/migration.env"
APP_ORIGIN=https://www.example.com bash deploy.sh --init
```

Örnek alan adını gerçek HTTPS adresiyle değiştirin. Sonunda eğik çizgi kullanmayın. Betik ilk çalıştırmada runtime.env yoksa 127.0.0.1:3306, erka, erka_app, rastgele uygulama parolası ve hız sınırlama anahtarı oluşturur. Var olan kullanıcı parolasını değiştirmez. Hesap önceden oluşturulmuşsa runtime.env içinde doğru bilgileri hazırlayın. Uygulama erka.* dışında bir veritabanına bağlanacak şekilde yapılandırılamaz.

İlk kurulumdan sonra migration.env içindeki kurulum hesabını erka.* üzerinde gerekli DDL, DML ve yedek okuma yetkilerine sahip sınırlı bir migration hesabıyla değiştirin. Web ve işçi hesabı farklı olmalıdır. İlk yönetici için aşağıdaki komutu bir kere çalıştırın.

```bash
cd "$ERKA_HOME/current"
node --env-file="$ERKA_HOME/shared/runtime.env" --import tsx scripts/staff.ts erka-admin admin
```

Üretilen .private/erka-admin.txt içindeki parolayı ve doğrulayıcı kaydını ayrı güvenli ortamlara aktarın. Bu dosya oluşturulduğu sürümün dizininde kalır. PM2 için işletim sistemi başlangıcını bir kere `pm2 startup` çıktısındaki yönergelerle yapılandırın. Her yayın süreç listesini `pm2 save` ile kaydeder.

## Harici MySQL veya önceden oluşturulmuş hesap

shared/runtime.env dosyasını .env.example üzerinden hazırlayın. DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_NAME=erka veya DATABASE_URL kullanın. DB_* tanımlıysa URL'den önce gelir. ERKA_LOCAL=0, APP_ORIGIN ve en az 32 karakterlik rastgele RATE_SECRET gereklidir. Uzak MySQL'de TLS kimliği doğrulanır. Özel CA gerekiyorsa DB_SSL_CA mutlak dosya yoludur. MySQL erişimi VPS'in çıkış IP'sine açık olmalıdır.

shared/migration.env yalnızca ayrı DB_USERNAME ve DB_PASSWORD değerlerini içerir. İki hesap aynı sunucuyu kullanır. Yönetilen MySQL'de erka şeması ve hesaplar zaten varsa ERKA_CREATE_USER_HOST değerini boş bırakıp `bash deploy.sh` çalıştırın. Eksik veritabanı için yetkili hesapla `--init` kullanabilirsiniz. CREATE USER yetkisi yoksa uygulama hesabını sağlayıcı panelinde önceden tanımlayın. Sunucu bağlantısı ve yetki olmadan tablolar oluşturulamaz.

## Yayın, yedek ve kurtarma

- Dağıtım önce flock, şema güncellemesi ayrıca MySQL GET_LOCK alır. Kaynaklar ayrı bir sürüm dizinine kopyalanır. Node ve paket dosyaları değişmediyse bağımlılıklar önceki sürümden kopyalanır. Aksi durumda npm ci çalışır.
- Dolu veritabanında bekleyen migration varsa önce backups altına mysqldump alınır. Yedek başarısız olursa migration başlamaz. SQL yedekleri özel veriler ve ekler içerebilir. Erişimi sınırlayın, şifreli dış yedek ve saklama planı oluşturun. Eski sürümler ve yedekler otomatik silinmez.
- Eski migrations 1 ve 2 kayıtları korunur. Önceden kurulu şema modelle eşleştiğinde 0000_baseline tekrar çalıştırılmaz. Yeni şemada ilk veriler bir kez oluşturulur. Sonraki SQL dosyaları sıra ve özet kontrolüyle schema_history üzerinden izlenir.
- MySQL DDL otomatik commit yapabilir. Kesinti durumunda yarım kalan kayıt yeniden çalıştırmayı engeller. Önce schema_history, ilgili SQL ve mevcut tablo tanımlarını karşılaştırın. Yedeği ayrı bir ortamda doğrulayın. İncelemeden geçmiş kaydını silmeyin veya tamamlanmış işaretlemeyin.
- Next.js derlemesi MySQL verisi okuduğu için migration derlemeden önce çalışır. Mevcut sürümle uyumlu, eklemeli değişiklikler yapın. Alan kaldırmayı eski uygulama artık kullanmadığında ayrı yayına bırakın.
- Derleme geçince current bağlantısı yeni sürüme çevrilir. PM2 erka-web ve erka-worker süreçlerini yeniden başlatır. /api/health/ MySQL erişimini ve tamamlanmamış migration durumunu, /tr/ ise sayfa yanıtını kontrol eder. Sağlık kontrolü başarısız olursa önceki sürüm varsa uygulama geri alınır. Veritabanı otomatik geri sarılmaz.
- Nginx shared/port dosyasındaki port üzerinden 127.0.0.1 adresine yönlendirmeli, gerçek Host ve X-Real-IP başlıklarını kendisi ayarlamalı, dosya sınırını 11m tutmalıdır. HTTPS ve DNS yapılandırması sunucuda ayrıca yapılır. İşçi her turdan sonra bir dakika bekler. Ayrı cron görevi kurmayın. [SMTP ve ClamAV ayarları](BACKEND.md) tamamlanmadan teslimatlar ve dosya taraması beklemede kalır.

## Doğrulama

`bash deploy.sh --check` mevcut bağımlılıklarla model, TypeScript ve iş kuralı testlerini çalıştırır. Veritabanını değiştirmez. Yayın sonrasında `curl -fsS "http://127.0.0.1:$(cat "$ERKA_HOME/shared/port")/api/health/"` ve `pm2 status` ile sonucu kontrol edin. Sistem durumu için current dizininde `node --env-file="$ERKA_HOME/shared/runtime.env" --import tsx scripts/migrate.ts --status` kullanın.
