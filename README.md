# erka-kozmetik

ERKA Global FMCG Trade

İki dilli tanıtım sitesi. Next.js App Router, TypeScript, Tailwind CSS, yerel Manrope ve Inter fontları. Şirketin proje PDF’si yerelde tutulur ve uygulamanın çalışması için gerekli değildir.

[Backend ve canlı kurulum](docs/BACKEND.md) · [Yerel yönetim](http://127.0.0.1:3124/admin/)

## Code First ve dağıtım

Şemanın kaynağı [database/schema.ts](database/schema.ts). Değişiklikten sonra `npm run db:generate -- --name degisiklik_adi` çalıştırın, üretilen SQL'i inceleyin ve `npm run db:local` ile uygulayın. Durumu `npm run db:status` gösterir. Model ve migration dosyalarını birlikte sürümleyin.

Ubuntu sunucusunda ilk kurulumdan sonra güncel kaynak klasöründe `bash deploy.sh` çalıştırın. [İlk kurulum, MySQL izinleri ve hata yönetimi](docs/DEPLOYMENT.md).

## Yerel kurulum

MySQL 8 gereklidir. Bu bilgisayarda kurulum yapıldı. Yeni bir yerel kurulumda .env.local yoksa npm ci ardından npm run db:local ile kardeş projenin yerel MySQL sunucusunda ayrı erka veritabanını oluşturun. npm run staff -- erka admin ile yalnız ilk kurulumda hesap açın. Mevcut kurulumda tekrar kullanıcı oluşturmayın.

Node.js 22.23.1 ile sınandı. PowerShell üzerinden proje kökünde çalıştırın.

```powershell
npm.cmd ci
npm.cmd run dev
```

Geliştirme adresi http://localhost:3000/tr/ ve /en/. Kök adres açık dil seçimi yoksa İngilizceye 302 ile yönlenir.

## Production ve test

```powershell
npm.cmd run build
npm.cmd run check
npm.cmd test
npm.cmd start -- -H 127.0.0.1 -p 3124
```

Sunucu çalışırken ikinci terminalde aşağıdaki komutları kullanın. Farklı bir sunucu için BASE_URL ortam değişkeni tanımlanabilir.

```powershell
npx.cmd playwright install chromium firefox webkit
npm.cmd run qa
npm.cmd run test:backend
node tests/flows.mjs
node tests/performance.mjs
```

## İçeriği düzenleme

- src/content.json içinde sayfa kimlikleri, TR ve EN yolları, içerik satırları ile marka adları bulunur. Sıra, sayfa bağlantılarında kullanılır.
- src/model.ts menü, grup, görsel ve dil eşleştirmelerini içerir. src/site.tsx sayfa şablonları ve geçmiş pazarlar içindir.
- src/navigation.tsx, src/directory.tsx ve src/draft.tsx etkileşimli bileşenlerdir. src/app/style.css renk, tipografi ve akışkan düzen kurallarını içerir.
- docs/TEST_REPORT.md, docs/ACCEPTANCE.md ve docs/screens sonuçları içerir.

## Yayına geçiş

Site ve yönetim paneli aynı Next.js sürecinde çalışır. Yerel bağlantıyı canlıya kopyalamayın. Canlı ortam değişkenleri, işçi, HTTPS ve ilk hesap için [kurulum kılavuzunu](docs/BACKEND.md) izleyin. Gerçek alan adı, indeksleme, yasal metinler ve iletişim bilgileri yayın onayı bekliyor. Canlı dağıtım yapılmadı.
