import translatedNames from "../translations/products.json";
import { rows } from "./db";
import type { products } from "../../database/schema";

export type Product = Omit<
  typeof products.$inferSelect,
  "brand_id" | "published" | "revision"
> & { brand: string; names?: string[]; logo: string | null };

export async function publishedProducts(skus?: string[]) {
  const result = await rows<Product & { revision: number }>(
    `SELECT p.sku,p.barcode,b.name brand,b.logo,p.category_id,p.product_type,
            p.description_tr,p.description_en,p.revision,
            p.name_tr,p.name_en,p.units_per_case,p.cases_per_pallet,
            p.units_per_pallet,p.case_grams,p.image
       FROM products p JOIN brands b ON b.id=p.brand_id
      WHERE b.published=1 AND p.published=1 ${skus ? "AND p.sku IN (?)" : ""}
      ORDER BY b.name,p.name_en,p.sku`,
    skus ? [skus] : [],
  );
  return result.map(normalizeImportedName).map(({ revision, ...p }) => {
    if (!Object.hasOwn(translatedNames, p.name_en)) return p;
    const entry = translatedNames[p.name_en as keyof typeof translatedNames];
    return { ...p, names: entry };
  });
}

export function normalizeImportedName<
  T extends { revision: number; sku: string; name_tr: string; name_en: string },
>(p: T): T {
  if (p.revision !== 1 || !/^\d+\.\d+$/.test(p.sku)) return p;
  return {
    ...p,
    name_tr: p.name_tr
      .replace(/profosyonel|profesyonal/g, "profesyonel")
      .replace("dükülme", "dökülme")
      .replace("yık.)", "yıkama)")
      .replace("h1a", "hepsi bir arada")
      .replace("rolu", "rulo"),
    name_en: p.name_en
      .replace(/(\d+)wl\b/g, "$1 washes")
      .replace(/(\d+)in1\b/gi, "$1 in 1"),
  };
}
