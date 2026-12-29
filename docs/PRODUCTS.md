# ERKA ürün kataloğu

[Ürünler](/tr/urunler/) ve [Products](/en/products/) aynı yerel MySQL kayıtlarını kullanır. Katalog bir defa aktarıldı. Ziyaretçinin tarayıcısı dış siteden veri veya görsel yüklemez.

## Yayındaki marka dizini

Kurulumda 126 markadan 123'ü ve 467 üründen 464'ü her iki dilde yayına açılır. BIC, Cricket ve “No Name” gizli kalır. `12.11927` kodlu bulaşık makinesi temizleyicisi MagicTab adıyla listelenir. Paneldeki yayın ve sıralama değişiklikleri bu başlangıç değerlerinin yerini alır.

`0005_food_brands` ile 21 gıda ve içecek markası tekrar açıldı, 11 marka ve 41 teklif kalemi eklendi. `ERKA-` ile başlayan kodlar kurum içi katalog referanslarıdır. Bu kalemlerde ürün fotoğrafı girilene kadar marka logosu gösterilir. Fiyat, stok, ambalaj, barkod ve palet bilgileri varsayılmadı.

- Un, şeker ve tuz grubunda [Sinangil](https://www.sinangil.com.tr/urunler/dogal-geleneksel-unlar/tam-bugday-unu), [Torku](https://www.torku.com.tr/tr/urunler/torku-seker-urunleri) ve [Billur Tuz](https://billurtuz.com.tr/documents/Billur_tuz_katalog.pdf) yer alır.
- Bakliyat ve tahıl için [Reis](https://www.reisgida.com.tr/urunlerimiz/reis-bakliyat/reis-dermason-fasulye/127.html), [Yayla](https://www.yaylaagro.com/) ve [Duru](https://durubulgur.com/) eklendi.
- İçecekler arasında [DİMES](https://www.dimes.com.tr/meyve-suyu-cesitleri/elma-suyu), Çaykur, [Doğuş Çay](https://satis.doguscay.com.tr/kategori/siyah-caylar), [Beypazarı](https://www.beypazarimadensuyu.com.tr/Pages/UrunDetay/1) ve Kurukahveci Mehmet Efendi bulunur.

## Panelde düzenleme

Yönetici veya editör hesabıyla **Markalar ve ürünler** sekmesini açın. Marka satırında **Düzenle** ile adı, logo dosyasını, iki dilde açıklamayı, yayın durumunu ve sırayı değiştirin. Küçük sıra numarası önce görünür. Eşitlikte alfabetik sıralama yapılır. **Ürün ekle** markayı otomatik seçer. Satırdaki ürün sayısına basarak markanın mevcut ürünlerine geçebilirsiniz.

Ürün düzenleyicisinde marka, kategori, tür, SKU, barkod, iki dilde ad ve açıklama, koli ve palet ölçüleri, görsel ve yayın durumu değiştirilebilir. Yeni kayıtlar varsayılan olarak gizlidir. Bir markayı gizlemek bağlı ürünlerin kendi yayın seçimini korur. SKU değişikliği eski bağlantıları ve henüz gönderilmemiş listeleri etkiler. Gönderilmiş taleplerde o günkü ürün bilgileri saklanır.

Yüklenen JPEG, PNG veya WebP dosyası en çok 5 MB ve 24 megapiksel olabilir. Sunucu tek kareyi WebP olarak yeniden kodlar ve MySQL içinde saklar. Ürün görseli kaldırılırsa varsa marka logosu kullanılır.

Marka görselleri en fazla 107,5 × 65 piksel alana orantılı olarak sığar. Johnson’s ve Johnson’s Baby aynı görseli kullanır. MagicTab, Mare, Nairo, Puretex, Sofia ve Soft Fresh görselleri katalogdaki ambalajların marka etiketlerinden alındı. Diğer ek logolar için üretici sayfaları ve Wikimedia görselleri kullanıldı. Kullanım izinleri ayrıca doğrulanmalıdır.

## İlk aktarımın kaynağı ve kapsamı

29 Aralık 2026 tarihinde REA MCP ile [İngilizce](https://visiontrade.com.tr/en/products) ve [Türkçe](https://visiontrade.com.tr/tr/products/) ürün sayfaları incelendi. Başlangıç HTML'inde 424 ürün vardı. Sayfa yüklendikten sonra iki dilde de 426 ürün göründü. İki ek SKU `35.18547` ve `35.18546` idi. Aktarımda sayfanın yüklediği [ürünler](https://visiontrade.com.tr/panel/data/products.json) ve [markalar](https://visiontrade.com.tr/panel/data/brands.json) esas alındı.

- 426 benzersiz SKU ve 26 ürün türü mevcut 17 ERKA kategorisinin ilgili olanlarıyla eşleştirildi. Türlerin iki dildeki etiketleri `src/product-meta.json` içinde, logo yolları `brands.logo` sütununda tutulur.
- 70 marka kaydı ile ürünlerde karşılaşılan 69 marka değerinin 61'i ortak. Ürünlerdeki sekiz ek değer de korundu. Bunlardan `No Name`, Magictab ve Nerox isimli iki ürünün kaynakta birlikte tutulduğu etikettir. 78 kaynak kaydının 18'i mevcut ERKA markaları ile eşleşti. Başlangıçtaki 54 marka ile birleşik dizin 114 kayda ulaştı.
- 409 barkod tekil. 17 ürünün barkodu bulunmuyor. Koli içi adet ve ağırlık ayrı alanlarda tutulur. Kaynaktaki sıfır veya eksik ölçüler boş bırakıldı. Palet başına toplam adet, koli içi adet ile palet başına koli sayısının çarpımına uymuyorsa iki palet alanı da teyide bırakılır. Bu durum `12.18263` ve `12.18257` için gözlendi.
- 425 ambalaj görseli ve 70 logo yerel WebP olarak saklandı. Wonow `36.18417` için kaynak görsel 404 döndürdü. Marka logosu gösterilir.
- Tedarik, lojistik verileri ve görsel kullanım izinleri yayından önce ERKA tarafından doğrulanmalıdır. Listeleme bir stok veya distribütörlük beyanı değildir.

## Kurulum ve kontrol

`0002_product_catalogue` ile `0005_food_brands` arasındaki adımlar şemayı ve ilk kayıtları içerir. Projenin mevcut migration akışıyla derlemeden önce uygulanır. Mevcut markaların yayın ayarları korunur. Bir markayı panelden gizlemek o markanın ürünlerini de yayından kaldırır. Ürünlerin kendi yayın alanı `products.published` sütunudur.

Filtreler ve ürün ayrıntıları URL parametrelerinde, teklif satırları tarayıcının yerel deposunda tutulur. Sunucu SKU, birim ve miktarı doğrular, ürün bilgilerini veritabanından okuyarak talebe kaydeder. Form başarılı olunca seçilen liste temizlenir.

Yerel sunucu 3124 portunda çalışırken `npm run qa:catalogue` ile tarayıcı akışını sınayın. Farklı bir yerel adres için `BASE_URL` tanımlayın. Test, gönderim isteğini tarayıcıda yakalar ve satış kuyruğuna kayıt eklemez.

## REA kayıtları

Oturuma ait gözlem kimlikleri kalıcı bir arşiv değildir.

- İngilizce katalog — `ev_c0ba29eb8dbd213e21a4b85b6febb53b339d47a1bc13c4cbda8bfa16744d6291`
- Türkçe katalog ve ağ istekleri — `ev_8d176e3d377453c277681d0c2ab74d689927ab3f33f4ee364b3389893ec72f17`
- ERKA'da barkodla tek ürün bulma — `ev_e1ba9ed58341f6fc7ee530fc4cdf411f90152b623b3953833bd891a5480213fe`
