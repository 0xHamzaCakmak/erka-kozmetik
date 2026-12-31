import { type Lang, productUrls } from "./languages";
export { type Lang, productUrls } from "./languages";
import { pages } from "./content.json";
export const links = pages.map(({ name, url }) => ({ name, url }));
export const groups = [
  [
    "Güzellik ve kişisel bakım",
    "Beauty & Personal Care",
    "Красота и личная гигиена",
    "الجمال والعناية الشخصية",
  ],
  [
    "Bebek ve hijyen",
    "Baby Care & Hygiene",
    "Детские товары и гигиена",
    "العناية بالطفل والنظافة",
  ],
  ["Ev bakımı", "Home Care", "Уход за домом", "العناية بالمنزل"],
  [
    "Gıda ve içecek",
    "Food & Drinks",
    "Продукты и напитки",
    "الأغذية والمشروبات",
  ],
  ["Profesyonel", "Professional", "Для предприятий", "للمؤسسات"],
];
export const group = (id: number) =>
  [28, 30, 34, 37, 38].findIndex((end) => id < end);
export const cats = links
  .slice(21)
  .map((x, i) => ({ ...x, id: i + 21, g: group(i + 21) }));
export const photo = (id: number) =>
  (({ 22: 0, 28: 1, 30: 2, 34: 3, 37: 4 }) as Record<number, number>)[id] ?? id;

export const fold = (s: string) =>
  s
    .normalize("NFD")
    .toLowerCase()
    .replaceAll("ı", "i")
    .replaceAll("ـ", "")
    .replaceAll("ى", "ي")
    .replace(/[^\p{L}\p{N}]/gu, "");
export function locale(l: Lang) {
  return {
    products: productUrls[l],
    t: (tr: string, en: string, ru: string, ar: string) => [tr, en, ru, ar][l],
    url: (id: number) => links[id].url[l],
    name: (id: number) => links[id].name[l],
  };
}
