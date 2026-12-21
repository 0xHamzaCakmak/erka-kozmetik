# ERKA için paylaşımlı Ubuntu VPS kurulumu

Bu yol ilk kez kurulacak erkakozmetik.com içindir. Mevcut ERKA veritabanı veya özel hesaplar için [elle kurulum](DEPLOYMENT.md) yolunu kullanın. İki yöntemi birleştirmeyin.

## Hazırlık

Sunucuda Node.js 22.23+, npm, PM2, MySQL 8 istemcisi ve sunucusu, mysqldump, ss, flock, curl, tar, Git, Certbot ve çalışan bir Nginx gerekir. Nginx /etc/nginx/conf.d/*.conf dosyalarını yüklemeli. 80 ve 443 dışarıdan erişilebilir olmalı. Uygulama portunu ve MySQL portunu internete açmayın.

Bu betik root oturumunda çalışır. Dağıtım, bağımlılık kurulumu ve PM2 süreçleri de bu hesabın yetkilerini kullanır. Yalnızca incelediğiniz kodu çalıştırın. Uygulamayı kısıtlı bir Linux kullanıcısıyla çalıştırmak için elle kurulum yolunu tercih edin.

```bash
cd ~/Projects
git clone https://github.com/0xHamzaCakmak/erka-kozmetik.git erka
cd erka
mysql --protocol=socket -u root -BN -e 'SELECT VERSION(), @@port'
bash vps.sh --install
```

Daha önce klonladıysanız klonlama yerine depo içinde `git pull --ff-only` çalıştırın. MySQL oturum açamıyorsa yetkili yerel erişimi yapılandırmadan devam etmeyin. Parolayı komuta eklemeyin.

Betik ../masamqr altında üç dizin derinliğine kadar .env, .env.production, .env.prod ve .env.production.local dosyalarında DB_HOST veya DATABASE_URL arar. Tek aday varsa kullanır. Birden fazla aday varsa yalnızca yollarını gösterir. Dosya başka yerdeyse `MASAMQR_ENV=/tam/yol/.env bash vps.sh --install` kullanın. Dosya kabuk komutu olarak çalıştırılmaz. DB_HOST ve DB_PORT veya mysql bağlantı adresi DATABASE_URL üzerinden yalnızca localhost ya da 127.0.0.1 kabul edilir. Yerel MySQL soketindeki port eşleşmelidir. Diğer uygulamanın parolası kopyalanmaz.

MasamQR dosyası yoksa ve hedef veritabanı sunucusu VPS üzerinde varsayılan MySQL soketine bağlıysa önce yukarıdaki SELECT ile sürüm ve portu doğrulayın. Ardından `MASAMQR_ENV=socket bash vps.sh --install` komutuyla portu doğrudan o sunucudan okuyabilirsiniz. Bu seçenek MasamQR ayarlarını okumaz. Mevcut ERKA ayarlarından biri eksikse hata iletisindeki dosya yolunu kontrol edin ve eksik dosyayı yedekten geri yükleyin.

İlk kurulum erka veritabanını açar. erka_app veri işlemlerini, erka_migrator şema değişikliklerini yürütür. Rastgele oluşturulan parolalar depo dışındaki ~/.local/share/erka/shared dizininde runtime.env ve migration.env dosyalarına 600 izniyle yazılır. Sonraki dağıtımlarda kaynak .env gerekmez. SQL kurulumu yarıda kalırsa shared/pending altındaki dosyaları koruyun. MySQL DDL işlemleri kısmen uygulanmış olabilir. Hesap ve yetkileri incelemeden yeniden kurmayın.

Betik Nginx yapılandırmasında gördüğü yerel portları ve dinlenen portları kontrol eder. 3124–3199 aralığından seçilen port shared/port dosyasına kaydedilir. Sonradan çakışma olursa başka bir süreci kapatmadan durur. PM2 süreçleri erka-web ve erka-worker adlarını kullanır. PM2 save mevcut süreç listesini kaydeder. Sunucu yeniden başlatıldığında otomatik açılış için PM2 başlangıç hizmetini kontrol edin.

## DNS ve HTTPS

Kurulum başarılı olunca /etc/nginx/conf.d/erkakozmetik.com.conf oluşturulur. Sertifika alınana kadar sadece ACME doğrulaması açıktır. Diğer HTTP isteklerinde 503 beklenir.

DNS panelinde mevcut @ A kaydını VPS genel IPv4 adresine güncelleyin. www CNAME hedefi erkakozmetik.com olarak kalsın. MX ve TXT kayıtlarını değiştirmeyin. Bu yapılandırma IPv4 içindir. Başka bir sunucuya giden AAAA kayıtları varsa önce inceleyin. İki ad da VPS'ye çözümlendiğinde aşağıdaki örnekteki IP yerine kendi VPS adresinizi girin.

```bash
VPS_IP=192.0.2.1 bash vps.sh --https
curl -fsS https://erkakozmetik.com/api/health/
curl -I https://www.erkakozmetik.com/tr/
pm2 status
```

İlk sertifikada Certbot etkileşimli bilgi isteyebilir. Yenileme zamanlayıcısını kontrol edin. Ana adın sağlık yanıtında ok alanı true olmalı. www adresi ana ada 301 ile yönlenmeli. İlk yönetici, SMTP ve dosya taraması için [dağıtım kılavuzunu](DEPLOYMENT.md) izleyin.

## Güncelleme

```bash
cd ~/Projects/erka
git pull --ff-only && bash vps.sh --install
```

Mevcut sertifika korunur. Kaynak kodunu yenilemeden önce yerel testler için `node --test tests/vps.cjs` ve `bash deploy.sh --check` kullanılabilir. Bu testler canlı Nginx, PM2, DNS, TLS veya MySQL kurulumunu doğrulamaz.
