export const codes = ["tr", "en", "ru", "ar"] as const;
export type Lang = 0 | 1 | 2 | 3;
export const nativeNames = ["Türkçe", "English", "Русский", "العربية"] as const;
export function languageIndex(code: string): Lang | undefined {
  const index = codes.findIndex((value) => value === code);
  return index < 0 ? undefined : (index as Lang);
}
export const productUrls = [
  "/tr/urunler/",
  "/en/products/",
  "/ru/products/",
  "/ar/products/",
];
export function productCount(n: number, l: Lang) {
  if (l === 0) return n + " ürün";
  if (l === 1) return n + (n === 1 ? " product" : " products");
  if (l === 3) return "عدد المنتجات: " + n.toLocaleString("ar");
  const word = { one: "товар", few: "товара", many: "товаров" }[
    new Intl.PluralRules("ru").select(n) as "one" | "few" | "many"
  ];
  return n + " " + word;
}
