-- Restore food and beverage entries hidden by the previous scope change.
UPDATE brands SET published=1 WHERE name IN ('Nestlé', 'Nescafé', 'Nutella', 'Kinder', 'Ferrero', 'Ülker', 'ETİ', 'Snickers', 'Mars', 'Twix', 'Bounty', 'Milka', 'Oreo', 'Pringles', 'Lipton', 'Jacobs', 'Tchibo', 'Coca-Cola', 'Pepsi', 'Red Bull', 'Monster');
--> statement-breakpoint
INSERT INTO brands(name,published) VALUES
('Sinangil',1),
('Torku',1),
('Billur Tuz',1),
('Reis',1),
('Yayla',1),
('Duru',1),
('DİMES',1),
('Çaykur',1),
('Doğuş Çay',1),
('Beypazarı',1),
('Kurukahveci Mehmet Efendi',1)
ON DUPLICATE KEY UPDATE published=brands.published;
--> statement-breakpoint
UPDATE brands SET logo=CASE name
 WHEN 'Always' THEN '/brands/always.webp'
 WHEN 'Axe' THEN '/brands/axe.webp'
 WHEN 'Clear' THEN '/brands/clear.webp'
 WHEN 'Dettol' THEN '/brands/dettol.webp'
 WHEN 'Garnier' THEN '/brands/garnier.webp'
 WHEN 'Harpic' THEN '/brands/harpic.webp'
 WHEN 'Huggies' THEN '/brands/huggies.webp'
 WHEN 'Johnson’s' THEN '/brands/johnsons-baby.webp'
 WHEN 'L’Oréal Paris' THEN '/brands/loreal.webp'
 WHEN 'Lenor' THEN '/brands/lenor.webp'
 WHEN 'MagicTab' THEN '/brands/magictab.webp'
 WHEN 'Mare' THEN '/brands/mare.webp'
 WHEN 'Maylo' THEN '/brands/maylo.webp'
 WHEN 'Nairo' THEN '/brands/nairo.webp'
 WHEN 'Oral-B' THEN '/brands/oralb.webp'
 WHEN 'Palmolive' THEN '/brands/palmolive.webp'
 WHEN 'Pampers' THEN '/brands/pampers.webp'
 WHEN 'Puretex' THEN '/brands/puretex.webp'
 WHEN 'Rexona' THEN '/brands/rexona.webp'
 WHEN 'Sensodyne' THEN '/brands/sensodyne.webp'
 WHEN 'Sofia' THEN '/brands/sofia.webp'
 WHEN 'Soft Fresh' THEN '/brands/soft-fresh.webp'
 WHEN 'Clean Class' THEN '/brands/clean-class.webp'
 WHEN 'Hug' THEN '/brands/hug.webp'
 WHEN 'Ronix' THEN '/brands/ronix.webp'
 WHEN 'Lune Care' THEN '/brands/lune-care.webp'
 WHEN 'Bee Baby' THEN '/brands/bee-baby.webp'
 WHEN 'Fairy' THEN '/brands/fairy.webp'
 WHEN 'ABC' THEN '/brands/abc.webp'
 WHEN 'Ariel' THEN '/brands/ariel.webp'
 WHEN 'Persil' THEN '/brands/persil.webp'
 WHEN 'Wonow' THEN '/brands/wonow.webp'
 WHEN 'Finish' THEN '/brands/finish.webp'
 WHEN 'Bingo' THEN '/brands/bingo.webp'
 WHEN 'Domestos' THEN '/brands/domestos.webp'
 WHEN 'Hobby' THEN '/brands/hobby.webp'
 WHEN 'Pantene' THEN '/brands/pantene.webp'
 WHEN 'Perwoll' THEN '/brands/perwoll.webp'
 WHEN 'Sleepy' THEN '/brands/sleepy.webp'
 WHEN 'Bioblas' THEN '/brands/bioblas.webp'
 WHEN 'Cif' THEN '/brands/cif.webp'
 WHEN 'İpek' THEN '/brands/ipek.webp'
 WHEN 'Restorex' THEN '/brands/restorex.webp'
 WHEN 'Yumoş' THEN '/brands/yumos.webp'
 WHEN 'Dove' THEN '/brands/dove.webp'
 WHEN 'Nivea' THEN '/brands/nivea.webp'
 WHEN 'Old Spice' THEN '/brands/old-spice.webp'
 WHEN 'Alalin' THEN '/brands/alalin.webp'
 WHEN 'Familia' THEN '/brands/familia.webp'
 WHEN 'Head & Shoulders' THEN '/brands/headshoulders.webp'
 WHEN 'Omo' THEN '/brands/omo.webp'
 WHEN 'Stop' THEN '/brands/stop.webp'
 WHEN 'Asperox' THEN '/brands/asperox.webp'
 WHEN 'Porçöz' THEN '/brands/porcoz.webp'
 WHEN 'ACE' THEN '/brands/ace.webp'
 WHEN 'Bref' THEN '/brands/bref.webp'
 WHEN 'Dalan' THEN '/brands/dalan.webp'
 WHEN 'Elidor' THEN '/brands/elidor.webp'
 WHEN 'Gliss' THEN '/brands/gliss.webp'
 WHEN 'Zambak' THEN '/brands/zambak.webp'
 WHEN 'Renax' THEN '/brands/renax.webp'
 WHEN 'Selpak' THEN '/brands/selpak.webp'
 WHEN 'Alo' THEN '/brands/alo.webp'
 WHEN 'Alo Baby' THEN '/brands/alobaby.webp'
 WHEN 'Alo Shine' THEN '/brands/aloshine.webp'
 WHEN 'Berrak' THEN '/brands/berrak.webp'
 WHEN 'Elseve' THEN '/brands/elseve.webp'
 WHEN 'Gillette' THEN '/brands/gillette.webp'
 WHEN 'Hunca' THEN '/brands/hunca.webp'
 WHEN 'Vanish' THEN '/brands/vanish.webp'
 WHEN 'Vernel' THEN '/brands/vernel.webp'
 WHEN 'Vugz' THEN '/brands/vugz.webp'
 WHEN 'Wash & Go' THEN '/brands/washgo.webp'
 WHEN 'Air Wick' THEN '/brands/airwick.webp'
 WHEN 'Biowet' THEN '/brands/biowet.webp'
 WHEN 'Calgon' THEN '/brands/calgon.webp'
 WHEN 'Cillit Bang' THEN '/brands/cillitbang.webp'
 WHEN 'Colgate' THEN '/brands/colgate.webp'
 WHEN 'Cricket' THEN '/brands/cricket.webp'
 WHEN 'Detos' THEN '/brands/detos.webp'
 WHEN 'Ekomis' THEN '/brands/ekomis.webp'
 WHEN 'Madam' THEN '/brands/madam.webp'
 WHEN 'Papia' THEN '/brands/papia.webp'
 WHEN 'Peros' THEN '/brands/peros.webp'
 WHEN 'Pril' THEN '/brands/pril.webp'
 WHEN 'Pronto' THEN '/brands/pronto.webp'
 WHEN 'Rinso' THEN '/brands/rinso.webp'
 WHEN 'Signal' THEN '/brands/signal.webp'
 WHEN 'Smile' THEN '/brands/smile.webp'
 WHEN 'Solo' THEN '/brands/solo.webp'
 WHEN 'Tursil' THEN '/brands/tursil.webp'
 WHEN 'Johnson’s Baby' THEN '/brands/johnsons-baby.webp'
 WHEN 'Nestlé' THEN '/brands/nestle.webp'
 WHEN 'Nescafé' THEN '/brands/nescafe.webp'
 WHEN 'Nutella' THEN '/brands/nutella.webp'
 WHEN 'Kinder' THEN '/brands/kinder.webp'
 WHEN 'Ferrero' THEN '/brands/ferrero.webp'
 WHEN 'Ülker' THEN '/brands/ulker.webp'
 WHEN 'ETİ' THEN '/brands/eti.webp'
 WHEN 'Snickers' THEN '/brands/snickers.webp'
 WHEN 'Mars' THEN '/brands/mars.webp'
 WHEN 'Twix' THEN '/brands/twix.webp'
 WHEN 'Bounty' THEN '/brands/bounty.webp'
 WHEN 'Milka' THEN '/brands/milka.webp'
 WHEN 'Oreo' THEN '/brands/oreo.webp'
 WHEN 'Pringles' THEN '/brands/pringles.webp'
 WHEN 'Lipton' THEN '/brands/lipton.webp'
 WHEN 'Jacobs' THEN '/brands/jacobs.webp'
 WHEN 'Tchibo' THEN '/brands/tchibo.webp'
 WHEN 'Coca-Cola' THEN '/brands/coca.webp'
 WHEN 'Pepsi' THEN '/brands/pepsi.webp'
 WHEN 'Red Bull' THEN '/brands/redbull.webp'
 WHEN 'Monster' THEN '/brands/monster.webp'
 WHEN 'Sinangil' THEN '/brands/sinangil.webp'
 WHEN 'Torku' THEN '/brands/torku.webp'
 WHEN 'Billur Tuz' THEN '/brands/billur.webp'
 WHEN 'Reis' THEN '/brands/reis.webp'
 WHEN 'Yayla' THEN '/brands/yayla.webp'
 WHEN 'Duru' THEN '/brands/duru.webp'
 WHEN 'DİMES' THEN '/brands/dimes.webp'
 WHEN 'Çaykur' THEN '/brands/caykur.webp'
 WHEN 'Doğuş Çay' THEN '/brands/dogus.webp'
 WHEN 'Beypazarı' THEN '/brands/beypazari.webp'
 WHEN 'Kurukahveci Mehmet Efendi' THEN '/brands/mehmet.webp'
 ELSE logo END WHERE logo IS NULL;
--> statement-breakpoint
-- RFQ entries with internal references only. No manufacturer codes or logistics inferred.
INSERT INTO products(sku,brand_id,category_id,product_type,name_tr,name_en,published) VALUES
('ERKA-NESTLE-CHOCOLATE',(SELECT id FROM brands WHERE name='Nestlé'),35,'chocolate','Nestlé Çikolata','Nestlé Chocolate',1),
('ERKA-NESCAFE-COFFEE',(SELECT id FROM brands WHERE name='Nescafé'),36,'coffee','Nescafé Kahve','Nescafé Coffee',1),
('ERKA-NUTELLA-SPREAD',(SELECT id FROM brands WHERE name='Nutella'),34,'spread','Nutella Kakaolu fındık kreması','Nutella Hazelnut spread with cocoa',1),
('ERKA-KINDER-CHOCOLATE',(SELECT id FROM brands WHERE name='Kinder'),35,'chocolate','Kinder Çikolata','Kinder Chocolate',1),
('ERKA-FERRERO-PRALINES',(SELECT id FROM brands WHERE name='Ferrero'),35,'pralines','Ferrero Pralin','Ferrero Pralines',1),
('ERKA-ULKER-WAFERS',(SELECT id FROM brands WHERE name='Ülker'),35,'wafers','Ülker Gofret','Ülker Wafers',1),
('ERKA-ULKER-CHOCOLATE',(SELECT id FROM brands WHERE name='Ülker'),35,'chocolate','Ülker Çikolata','Ülker Chocolate',1),
('ERKA-ETI-BISCUITS',(SELECT id FROM brands WHERE name='ETİ'),34,'biscuits','ETİ Bisküvi','ETİ Biscuits',1),
('ERKA-SNICKERS-BARS',(SELECT id FROM brands WHERE name='Snickers'),35,'bars','Snickers Çikolata bar','Snickers Chocolate bars',1),
('ERKA-MARS-BARS',(SELECT id FROM brands WHERE name='Mars'),35,'bars','Mars Çikolata bar','Mars Chocolate bars',1),
('ERKA-TWIX-BARS',(SELECT id FROM brands WHERE name='Twix'),35,'bars','Twix Çikolata bar','Twix Chocolate bars',1),
('ERKA-BOUNTY-BARS',(SELECT id FROM brands WHERE name='Bounty'),35,'bars','Bounty Çikolata bar','Bounty Chocolate bars',1),
('ERKA-MILKA-CHOCOLATE',(SELECT id FROM brands WHERE name='Milka'),35,'chocolate','Milka Çikolata','Milka Chocolate',1),
('ERKA-OREO-BISCUITS',(SELECT id FROM brands WHERE name='Oreo'),34,'biscuits','Oreo Bisküvi','Oreo Biscuits',1),
('ERKA-PRINGLES-SNACKS',(SELECT id FROM brands WHERE name='Pringles'),34,'snacks','Pringles Cips','Pringles Crisps',1),
('ERKA-LIPTON-TEA',(SELECT id FROM brands WHERE name='Lipton'),36,'tea','Lipton Siyah çay','Lipton Black tea',1),
('ERKA-LIPTON-ICEDTEA',(SELECT id FROM brands WHERE name='Lipton'),36,'icedtea','Lipton Soğuk çay','Lipton Iced tea',1),
('ERKA-JACOBS-COFFEE',(SELECT id FROM brands WHERE name='Jacobs'),36,'coffee','Jacobs Kahve','Jacobs Coffee',1),
('ERKA-TCHIBO-COFFEE',(SELECT id FROM brands WHERE name='Tchibo'),36,'coffee','Tchibo Kahve','Tchibo Coffee',1),
('ERKA-COCA-SODA',(SELECT id FROM brands WHERE name='Coca-Cola'),36,'soda','Coca-Cola Gazlı içecek','Coca-Cola Soft drinks',1),
('ERKA-PEPSI-SODA',(SELECT id FROM brands WHERE name='Pepsi'),36,'soda','Pepsi Gazlı içecek','Pepsi Soft drinks',1),
('ERKA-REDBULL-ENERGY',(SELECT id FROM brands WHERE name='Red Bull'),36,'energy','Red Bull Enerji içeceği','Red Bull Energy drinks',1),
('ERKA-MONSTER-ENERGY',(SELECT id FROM brands WHERE name='Monster'),36,'energy','Monster Enerji içeceği','Monster Energy drinks',1),
('ERKA-SINANGIL-FLOUR',(SELECT id FROM brands WHERE name='Sinangil'),34,'flour','Sinangil Tam buğday unu','Sinangil Whole wheat flour',1),
('ERKA-TORKU-SUGAR',(SELECT id FROM brands WHERE name='Torku'),34,'sugar','Torku Toz şeker','Torku Granulated sugar',1),
('ERKA-BILLUR-SALT',(SELECT id FROM brands WHERE name='Billur Tuz'),34,'salt','Billur Tuz Sofra tuzu','Billur Tuz Table salt',1),
('ERKA-REIS-BEANS',(SELECT id FROM brands WHERE name='Reis'),34,'beans','Reis Kuru fasulye','Reis Dried beans',1),
('ERKA-REIS-CHICKPEAS',(SELECT id FROM brands WHERE name='Reis'),34,'chickpeas','Reis Nohut','Reis Chickpeas',1),
('ERKA-REIS-RICE',(SELECT id FROM brands WHERE name='Reis'),34,'rice','Reis Pirinç','Reis Rice',1),
('ERKA-REIS-LENTILS',(SELECT id FROM brands WHERE name='Reis'),34,'lentils','Reis Kırmızı mercimek','Reis Red lentils',1),
('ERKA-YAYLA-BEANS',(SELECT id FROM brands WHERE name='Yayla'),34,'beans','Yayla Kuru fasulye','Yayla Dried beans',1),
('ERKA-YAYLA-CHICKPEAS',(SELECT id FROM brands WHERE name='Yayla'),34,'chickpeas','Yayla Nohut','Yayla Chickpeas',1),
('ERKA-YAYLA-RICE',(SELECT id FROM brands WHERE name='Yayla'),34,'rice','Yayla Pirinç','Yayla Rice',1),
('ERKA-YAYLA-LENTILS',(SELECT id FROM brands WHERE name='Yayla'),34,'lentils','Yayla Kırmızı mercimek','Yayla Red lentils',1),
('ERKA-DURU-BULGUR',(SELECT id FROM brands WHERE name='Duru'),34,'bulgur','Duru Bulgur','Duru Bulgur',1),
('ERKA-DURU-RICE',(SELECT id FROM brands WHERE name='Duru'),34,'rice','Duru Pirinç','Duru Rice',1),
('ERKA-DIMES-JUICE',(SELECT id FROM brands WHERE name='DİMES'),36,'juice','DİMES Elma suyu','DİMES Apple juice',1),
('ERKA-CAYKUR-TEA',(SELECT id FROM brands WHERE name='Çaykur'),36,'tea','Çaykur Siyah çay','Çaykur Black tea',1),
('ERKA-DOGUS-TEA',(SELECT id FROM brands WHERE name='Doğuş Çay'),36,'tea','Doğuş Çay Siyah çay','Doğuş Çay Black tea',1),
('ERKA-BEYPAZARI-MINERAL',(SELECT id FROM brands WHERE name='Beypazarı'),36,'mineral','Beypazarı Maden suyu','Beypazarı Mineral water',1),
('ERKA-MEHMET-COFFEE',(SELECT id FROM brands WHERE name='Kurukahveci Mehmet Efendi'),36,'coffee','Kurukahveci Mehmet Efendi Türk kahvesi','Kurukahveci Mehmet Efendi Turkish coffee',1);
--> statement-breakpoint
UPDATE pages SET content=JSON_SET(content,'$[3][1]','Un, Şeker, Tuz, Kuru fasulye, Nohut, Pirinç, Mercimek, Bulgur, Kahvaltılık krema, Cips, Bisküvi','$[3][2]','Flour, Sugar, Salt, Dried beans, Chickpeas, Rice, Lentils, Bulgur, Breakfast spreads, Crisps, Biscuits') WHERE code='K14' AND revision=1;
--> statement-breakpoint
UPDATE pages SET content=JSON_SET(content,'$[3][1]','Çikolata, Çikolata bar, Gofret, Pralin','$[3][2]','Chocolate, Chocolate bars, Wafers, Pralines') WHERE code='K15' AND revision=1;
--> statement-breakpoint
UPDATE pages SET content=JSON_SET(content,'$[3][1]','Siyah çay, Kahve, Meyve suyu, Maden suyu, Gazlı içecek, Enerji içeceği, Soğuk çay','$[3][2]','Black tea, Coffee, Fruit juice, Mineral water, Soft drinks, Energy drinks, Iced tea') WHERE code='K16' AND revision=1;
