-- The two unlabelled listings are a dishwasher cleaner and a lighter.
-- Keep the former visible under the name on its packaging.
INSERT INTO brands (name, published) VALUES ('MagicTab', 1)
ON DUPLICATE KEY UPDATE published = brands.published;
--> statement-breakpoint
UPDATE products p
JOIN brands old_brand ON old_brand.id = p.brand_id
JOIN brands new_brand ON new_brand.name = 'MagicTab'
SET p.brand_id = new_brand.id
WHERE old_brand.name = 'No Name' AND p.sku = '12.11927';
--> statement-breakpoint
UPDATE brands SET published = 0 WHERE name IN (
  'Nestlé', 'Nescafé', 'Nutella', 'Kinder', 'Ferrero', 'Ülker', 'ETİ',
  'Snickers', 'Mars', 'Twix', 'Bounty', 'Milka', 'Oreo', 'Pringles',
  'Lipton', 'Jacobs', 'Tchibo', 'Coca-Cola', 'Pepsi', 'Red Bull', 'Monster',
  'BIC', 'Cricket', 'No Name'
);
