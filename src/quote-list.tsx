"use client";
import { useEffect, useState } from "react";
import { Minus, Plus, Trash2, Package } from "lucide-react";
import type { Product } from "./server/products";
import { Lang, locale } from "./model";

export type Line = { sku: string; quantity: number; unit: number };
const key = "erka-quote-v1";
export const unitNames = [
  ["Koli", "Cases", "Коробки", "كراتين"],
  ["Adet", "Units", "Штуки", "قطع"],
  ["Palet", "Pallets", "Палеты", "منصات نقالة"],
];
const formsRu = [
  ["коробка", "коробки", "коробок"],
  ["штука", "штуки", "штук"],
  ["палета", "палеты", "палет"],
];
export function quantityText(quantity: number, unit: number, l: Lang) {
  if (l === 2) {
    const form = new Intl.PluralRules("ru").select(quantity);
    return (
      quantity +
      " " +
      formsRu[unit][form === "one" ? 0 : form === "few" ? 1 : 2]
    );
  }
  if (l === 3) {
    const form = new Intl.PluralRules("ar").select(quantity);
    if (form === "one") return ["كرتون واحد", "قطعة واحدة", "منصة واحدة"][unit];
    if (form === "two") return ["كرتونان", "قطعتان", "منصتان"][unit];
    return (
      quantity.toLocaleString("ar") +
      " " +
      (form === "few" ? unitNames[unit][l] : ["كرتون", "قطعة", "منصة"][unit])
    );
  }
  return (
    quantity +
    " " +
    (l === 1 && quantity === 1
      ? ["Case", "Unit", "Pallet"][unit]
      : unitNames[unit][l])
  );
}
export const productName = (p: Product, l: Lang) =>
  l >= 2 && p.names
    ? p.brand + " " + p.names[l - 2]
    : l
      ? p.name_en
      : p.name_tr;
export const caseSize = (n: number, l: Lang) =>
  n +
  (l === 2
    ? " шт./кор."
    : l === 3
      ? " قطعة في الكرتون"
      : l
        ? n === 1
          ? " unit/case"
          : " units/case"
        : " adet/koli");

export function Pack({ p }: { p: Product }) {
  const src = p.image || p.logo;
  return src ? <img src={src} loading="lazy" alt="" /> : <Package />;
}

export function useList(products: Product[]) {
  const [lines, set] = useState<Line[]>([]);
  const [ready, loaded] = useState(false);
  const [missing, warn] = useState(false);
  useEffect(() => {
    try {
      const saved: Line[] = JSON.parse(localStorage.getItem(key) || "[]");
      const valid = saved.filter(
        (x, i) =>
          x &&
          products.some((p) => p.sku === x.sku) &&
          Number.isInteger(x.quantity) &&
          x.quantity > 0 &&
          x.quantity <= 99999 &&
          [0, 1, 2].includes(x.unit) &&
          saved.findIndex((y) => y?.sku === x.sku) === i,
      );
      warn(saved.length !== valid.length);
      set(valid);
    } catch {
      warn(true);
    }
    loaded(true);
  }, [products]);
  function save(next: Line[]) {
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn(true);
    }
  }
  function change(sku: string, quantity: number, unit = 0) {
    if (quantity < 1) return save(lines.filter((x) => x.sku !== sku));
    const line = { sku, quantity: Math.min(99999, quantity), unit };
    save(
      lines.some((x) => x.sku === sku)
        ? lines.map((x) => (x.sku === sku ? line : x))
        : [...lines, line],
    );
  }
  return { lines, ready, missing, change, clear: () => save([]) };
}
type List = ReturnType<typeof useList>;
export function Quantity({ l, p, list }: { l: Lang; p: Product; list: List }) {
  const { t } = locale(l);
  const line = list.lines.find((x) => x.sku === p.sku);
  if (!line)
    return (
      <button
        type="button"
        className="btn add-product"
        disabled={!list.ready}
        onClick={() => list.change(p.sku, 1)}
      >
        <Plus />
        {t("Listeye ekle", "Add to list", "В список", "أضف إلى القائمة")}
      </button>
    );
  const { quantity, unit } = line;
  return (
    <div className="quantity">
      <button
        type="button"
        aria-label={
          quantity === 1
            ? t(
                "Listeden çıkar",
                "Remove",
                "Удалить из списка",
                "إزالة من القائمة",
              )
            : t("Azalt", "Decrease", "Уменьшить", "تقليل الكمية")
        }
        onClick={() => list.change(p.sku, quantity - 1, unit)}
      >
        {quantity === 1 ? <Trash2 /> : <Minus />}
      </button>
      <span>{quantityText(quantity, unit, l)}</span>
      <button
        type="button"
        aria-label={t("Artır", "Increase", "Увеличить", "زيادة الكمية")}
        disabled={quantity === 99999}
        onClick={() => list.change(p.sku, quantity + 1, unit)}
      >
        <Plus />
      </button>
    </div>
  );
}

export function QuoteRows({
  l,
  products,
  list,
}: {
  l: Lang;
  products: Product[];
  list: List;
}) {
  const { t } = locale(l);
  return (
    <div className="quote-rows">
      {list.lines.map(({ sku, quantity, unit }) => {
        const p = products.find((x) => x.sku === sku)!;
        const title = productName(p, l);
        return (
          <div className="quote-row" key={sku}>
            <Pack p={p} />
            <div>
              <strong>{title}</strong>
              <small>
                SKU {sku}{" "}
                {p.units_per_case && " · " + caseSize(p.units_per_case, l)}
              </small>
            </div>
            <div className="row-fields">
              <input
                aria-label={
                  t("Miktar", "Quantity", "Количество", "الكمية") + " " + title
                }
                type="number"
                min="1"
                max="99999"
                required
                defaultValue={quantity}
                onChange={(e) => {
                  if (e.target.validity.valid)
                    list.change(sku, e.target.valueAsNumber, unit);
                }}
                onBlur={(e) => {
                  e.target.value = String(quantity);
                }}
              />
              <select
                aria-label={
                  t("Birim", "Unit", "Единица измерения", "الوحدة") +
                  " " +
                  title
                }
                value={unit}
                onChange={(e) => list.change(sku, quantity, +e.target.value)}
              >
                {unitNames.map((names, i) => (
                  <option value={i} key={i}>
                    {names[l]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label={
                  t("Çıkar", "Remove", "Удалить", "إزالة") + " " + title
                }
                onClick={() => list.change(sku, 0)}
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
