-- Preserve the four original fields if editors have already customised the page.
SET @about_erka = CAST('[
  [
    "H1",
    "Türkiye’den dünyaya tüketim ürünleri",
    "Consumer goods from Türkiye to the world"
  ],
  [
    "Giriş",
    "ERKA Kozmetik olarak kişisel bakım, temizlik, gıda ve içecek ürünlerini Türkiye’deki ve yurt dışındaki toptancılara, market zincirlerine ve ithalatçılara tedarik ediyoruz.",
    "At ERKA Kozmetik, we supply wholesalers, retailers and importers in Türkiye and abroad with personal care products, cleaning supplies, food and beverages."
  ],
  [
    "H2",
    "İstanbul’dan başlayan tedarik yolculuğumuz",
    "Our story began in Istanbul"
  ],
  [
    "Metin",
    "2019 yılında İstanbul’da kurduğumuz ERKA Kozmetik’te farklı markalardan ürün alan işletmelerin satın alma süreçlerini kolaylaştırıyoruz. Alıcılar, her ürün grubu için ayrı ayrı görüşmek yerine tek bir listeyle ekibimize ulaşabiliyor.",
    "We founded ERKA Kozmetik in Istanbul in 2019 to make purchasing easier for businesses that buy across multiple brands. Our customers can send one list to our team for all their product categories."
  ],
  [
    "Kurumsal profil",
    "Bir şampuan siparişinde şişe hacmini ve etiket dilini, bakliyat siparişinde paket ağırlığını ve teslimde kalan raf ömrünü kontrol ediyoruz. Bu ayrıntıları sipariş öncesinde netleştiriyor, her ürünün fiyatını ve teslim koşullarını teklifimizde ayrı ayrı gösteriyoruz.",
    "For shampoo, we check the bottle size and label language. For dried pulses, we check the pack weight and remaining shelf life on delivery. We confirm these details before you order and itemise prices and delivery terms in your quote."
  ],
  [
    "Hizmet 1",
    "Kara ve deniz yolu",
    "Road and sea freight"
  ],
  [
    "Hizmet 1 açıklama",
    "Yükünüze ve rotanıza göre tır ve konteyner seçeneklerini karşılaştırıyoruz.",
    "We compare truck and container options for your cargo and destination."
  ],
  [
    "Hizmet 2",
    "Karma yükleme",
    "Mixed loads"
  ],
  [
    "Hizmet 2 açıklama",
    "Taşıma koşulları uyumlu ürünleri aynı sevkiyatta birleştiriyoruz.",
    "We combine products with compatible transport requirements in one shipment."
  ],
  [
    "Hizmet 3",
    "Ürün tedariki",
    "Product sourcing"
  ],
  [
    "Hizmet 3 açıklama",
    "Marka, barkod ve ambalaj bilgilerini tedarikçilerimizle teyit ediyoruz.",
    "We confirm brands, barcodes and pack sizes with our suppliers."
  ],
  [
    "Hizmet 4",
    "İhracat belgeleri",
    "Export documentation"
  ],
  [
    "Hizmet 4 açıklama",
    "Ürün ve varış ülkesine göre gerekli belgeleri sipariş öncesinde belirliyoruz.",
    "We identify the documents needed for your products and destination before you order."
  ],
  [
    "Misyon başlığı",
    "Misyonumuz",
    "Our mission"
  ],
  [
    "Misyon",
    "Alıcıların doğru ürünü seçebilmesi için ürün özelliklerini, maliyetleri ve teslim koşullarını ilk tekliften itibaren açıkça paylaşmak.",
    "To give buyers the product details, costs and delivery terms they need to make an informed choice from the first quote."
  ],
  [
    "Vizyon başlığı",
    "Vizyonumuz",
    "Our vision"
  ],
  [
    "Vizyon",
    "Türkiye’deki üreticilerle farklı ülkelerdeki alıcılar arasında kalıcı ticaret ilişkileri kurmak ve düzenli siparişlerde tercih edilen tedarik ortağı olmak.",
    "To build lasting relationships between producers in Türkiye and buyers abroad, becoming their preferred partner for repeat orders."
  ],
  [
    "Markalar başlığı",
    "Marka ve ürün seçimi",
    "Brands and products"
  ],
  [
    "Markalar metni",
    "Kozmetik ve hijyen ürünlerinden un, şeker, bakliyat ve içeceklere kadar farklı kategorilerdeki markaları kataloğumuzda inceleyebilirsiniz.",
    "Explore our catalogue of brands across categories ranging from cosmetics and hygiene to flour, sugar, pulses and beverages."
  ],
  [
    "Süreç başlığı",
    "Talebinizden teslimata dört adım",
    "From enquiry to delivery in four steps"
  ],
  [
    "Adım 1",
    "Ürün listesi",
    "Product list"
  ],
  [
    "Adım 1 açıklama",
    "Ürünleri, miktarları ve teslimat noktasını bize iletin.",
    "Send us your product list, quantities and delivery destination."
  ],
  [
    "Adım 2",
    "Fiyat teklifi",
    "Quotation"
  ],
  [
    "Adım 2 açıklama",
    "Ürün fiyatlarını, teslim şeklini ve navluna dahil kalemleri paylaşalım.",
    "We set out prices, delivery terms and what the freight charge covers."
  ],
  [
    "Adım 3",
    "Sipariş hazırlığı",
    "Order preparation"
  ],
  [
    "Adım 3 açıklama",
    "Onayınızın ardından ambalaj ve etiket bilgilerini kontrol edip yüklemeyi planlayalım.",
    "After approval, we check packaging and labels and plan the load."
  ],
  [
    "Adım 4",
    "Sevkiyat",
    "Shipment"
  ],
  [
    "Adım 4 açıklama",
    "Gerekli belgeleri hazırlayıp gümrük ve nakliye süreçlerini koordine edelim.",
    "We prepare the required documents and coordinate customs clearance and transport."
  ],
  [
    "İletişim başlığı",
    "Ürün listeniz hazır mı?",
    "Ready to share your product list?"
  ],
  [
    "İletişim metni",
    "Miktarları ve varış noktasını paylaşın, siparişiniz için teklif hazırlayalım.",
    "Tell us your quantities and destination so we can prepare a quote."
  ]
]' AS JSON);
--> statement-breakpoint
UPDATE pages SET content = IF(revision = 1, @about_erka,
  JSON_MERGE_PRESERVE(content, JSON_REMOVE(@about_erka,'$[3]','$[2]','$[1]','$[0]')))
WHERE code='P02' AND JSON_LENGTH(content)=4;
