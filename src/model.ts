import { pages } from "./content.json";
export const links = pages.map(({ name, url }) => ({ name, url }));
export const groups = [
  ["Güzellik ve kişisel bakım", "Beauty & Personal Care"],
  ["Bebek ve hijyen", "Baby Care & Hygiene"],
  ["Ev bakımı", "Home Care"],
  ["Gıda ve içecek", "Food & Drinks"],
  ["Profesyonel", "Professional"],
];
export const group = (id: number) =>
  [28, 30, 34, 37, 38].findIndex((end) => id < end);
export const cats = links
  .slice(21)
  .map((x, i) => ({ ...x, id: i + 21, g: group(i + 21) }));
export const photo = (id: number) =>
  (({ 22: 0, 28: 1, 30: 2, 34: 3, 37: 4 }) as Record<number, number>)[id] ?? id;

export type Lang = 0 | 1;
export const productUrls = ["/tr/urunler/", "/en/products/"];
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .toLowerCase()
    .replaceAll("ı", "i")
    .replace(/[^a-z0-9]/g, "");
export function locale(l: Lang) {
  return {
    products: productUrls[l],
    t: (tr: string, en: string) => (l ? en : tr),
    url: (id: number) => links[id].url[l],
    name: (id: number) => links[id].name[l],
  };
}
