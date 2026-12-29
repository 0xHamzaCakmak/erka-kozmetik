"use client";
import { useState, useEffect, useRef } from "react";
import { Plus, Pencil, X, Search, ImageIcon } from "lucide-react";
import type { brands, products } from "../../../database/schema";
import { types } from "../../product-meta.json";
import { fold } from "../../model";
type Brand = typeof brands.$inferSelect;
type Product = typeof products.$inferSelect;
export type Stock = {
  brands: Brand[];
  products: Product[];
  categories: { id: number; name_tr: string }[];
};
type Editing =
  | { kind: "brand"; record?: Brand }
  | { kind: "product"; record?: Product; brand?: number };
const labels: Record<string, string> = {
  image:
    "Görseli kontrol edin. JPEG, PNG veya WebP biçiminde, tek kareli ve en fazla 24 megapiksel olmalı.",
  size: "Görsel en fazla 5 MB olabilir.",
  pallet:
    "Palet adedi, koli içi adet ile palet başına koli sayısının çarpımına eşit olmalı.",
  refresh: "Kayıt değişti. Listeyi yenileyerek son sürümü açın.",
  brandExists: "Bu marka zaten kayıtlı.",
  productExists: "Bu SKU veya barkod başka bir üründe kullanılıyor.",
  invalid: "Zorunlu alanları, SKU ve barkod biçimini kontrol edin.",
  login: "Oturum süresi doldu. Tekrar giriş yapın.",
};
export default function Inventory({
  data,
  reload,
}: {
  data: Stock;
  reload: () => Promise<void>;
}) {
  const [mode, tab] = useState<"brand" | "product">("brand");
  const [query, search] = useState(""),
    [brand, filter] = useState(""),
    [status, publish] = useState(""),
    [page, go] = useState(0);
  const [editing, edit] = useState<Editing | null>(null);
  const [notice, msg] = useState("");
  const [error, alert] = useState("");
  const [busy, lock] = useState(false);
  const [preview, show] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const brands = new Map(data.brands.map((b) => [b.id, b]));
  const counts = new Map<number, number>();
  for (const p of data.products)
    counts.set(p.brand_id, 1 + (counts.get(p.brand_id) || 0));
  const filtered = (mode === "brand" ? data.brands : data.products).filter(
    (row) => {
      const visible =
        !!row.published &&
        (!("sku" in row) || !!brands.get(row.brand_id)?.published);
      if (status !== "" && visible !== (status === "1")) return false;
      if ("sku" in row && brand && String(row.brand_id) !== brand) return false;
      const value =
        "sku" in row
          ? [
              row.sku,
              row.barcode,
              row.name_tr,
              row.name_en,
              brands.get(row.brand_id)?.name,
            ].join(" ")
          : row.name;
      return fold(value).includes(fold(query));
    },
  );
  const last = Math.max(0, Math.ceil(filtered.length / 20) - 1);
  const index = Math.min(last, page);
  const isBrand = editing?.kind === "brand";
  const record = editing?.record;
  const product = editing?.kind === "product" ? editing.record : undefined;
  const current = record && ("logo" in record ? record.logo : record.image);
  function open(next: Editing) {
    edit(next);
    show("");
    alert("");
    msg("");
  }
  useEffect(() => {
    if (editing) dialog.current?.showModal();
    else dialog.current?.close();
  }, [editing]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  function switchTo(kind: "product" | "brand", id = "") {
    tab(kind);
    search("");
    filter(id);
    publish("");
    go(0);
    msg("");
  }
  async function submit(form: HTMLFormElement) {
    if (!editing || busy) return;
    const fields = new FormData(form);
    fields.set("kind", editing.kind);
    fields.set("revision", String(record?.revision ?? 0));
    fields.set(
      "original",
      record ? String("id" in record ? record.id : record.sku) : "",
    );
    lock(true);
    alert("");
    try {
      const response = await fetch("/api/catalogue/", {
        method: "POST",
        body: fields,
      });
      const result = await response.json();
      if (!response.ok)
        return alert(labels[result.error] || "Kayıt tamamlanamadı.");
      edit(null);
      if (!record)
        switchTo(editing.kind, isBrand ? "" : String(fields.get("brand_id")));
      try {
        await reload();
        msg((isBrand ? "Marka" : "Ürün") + " kaydedildi.");
      } catch {
        msg("Kaydedildi ancak liste yenilenemedi. Sayfayı yenileyin.");
      }
    } catch {
      alert("Bağlantı kurulamadı. Lütfen yeniden deneyin.");
    } finally {
      lock(false);
    }
  }
  return (
    <section className="inventory-manager">
      <div className="between">
        <h1>Markalar ve ürünler</h1>
        <button
          className="btn"
          onClick={() =>
            open(
              mode === "brand"
                ? { kind: "brand" }
                : { kind: "product", brand: Number(brand) || undefined },
            )
          }
        >
          <Plus />
          {mode === "brand" ? "Yeni marka" : "Yeni ürün"}
        </button>
      </div>
      <div className="inventory-tabs">
        <button
          aria-pressed={mode === "brand"}
          onClick={() => switchTo("brand")}
        >
          Markalar ({data.brands.length})
        </button>
        <button
          aria-pressed={mode === "product"}
          onClick={() => switchTo("product")}
        >
          Ürünler ({data.products.length})
        </button>
      </div>
      <div className="manage-filters">
        <label className="search">
          <Search size={18} />
          <input
            type="search"
            aria-label="Katalogda ara"
            placeholder={
              mode === "product" ? "Ürün, marka, SKU, barkod" : "Marka ara"
            }
            value={query}
            onChange={(e) => {
              search(e.target.value);
              go(0);
            }}
          />
        </label>
        {mode === "product" && (
          <select
            aria-label="Marka filtresi"
            value={brand}
            onChange={(e) => {
              filter(e.target.value);
              go(0);
            }}
          >
            <option value="">Tüm markalar</option>
            {data.brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Yayın filtresi"
          value={status}
          onChange={(e) => {
            publish(e.target.value);
            go(0);
          }}
        >
          <option value="">Tüm durumlar</option>
          <option value="1">Yayında</option>
          <option value="0">Gizli</option>
        </select>
      </div>
      {notice && <p role="status">{notice}</p>}
      <div className="between">
        <strong>{filtered.length} kayıt</strong>
        <button className="link" onClick={() => switchTo(mode)}>
          Filtreleri temizle
        </button>
      </div>
      <div className="manage-list">
        {!filtered.length && <p>Aramanızla eşleşen kayıt yok.</p>}
        {filtered.slice(20 * index, 20 * index + 20).map((row) => {
          const product = "sku" in row;
          const src = product
            ? row.image || brands.get(row.brand_id)?.logo
            : row.logo;
          const parentHidden = product && !brands.get(row.brand_id)?.published;
          return (
            <div key={product ? row.sku : row.id} className="manage-row">
              <div className="manage-thumb">
                {src ? <img src={src} alt="" /> : <ImageIcon />}
              </div>
              <div>
                <strong>{product ? row.name_tr : row.name}</strong>
                {product ? (
                  <small>
                    {brands.get(row.brand_id)?.name} · {row.sku}{" "}
                    {row.barcode && " · " + row.barcode}
                  </small>
                ) : (
                  <small>
                    Sıra {row.sort_order} ·{" "}
                    <button
                      className="link"
                      onClick={() => switchTo("product", String(row.id))}
                    >
                      {counts.get(row.id) || 0} ürün
                    </button>
                  </small>
                )}
              </div>
              <span
                className={
                  "publish-state " +
                  (row.published && !parentHidden ? "online" : "")
                }
              >
                {!row.published
                  ? "Gizli"
                  : parentHidden
                    ? "Marka gizli"
                    : "Yayında"}
              </span>
              <div>
                {!product && (
                  <button
                    className="link"
                    onClick={() => open({ kind: "product", brand: row.id })}
                  >
                    <Plus />
                    Ürün ekle
                  </button>
                )}
                <button
                  className="link"
                  onClick={() =>
                    open(
                      product
                        ? { kind: "product", record: row }
                        : { kind: "brand", record: row },
                    )
                  }
                >
                  <Pencil />
                  Düzenle
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {last > 0 && (
        <div className="between">
          <button disabled={!index} onClick={() => go(index - 1)}>
            Önceki
          </button>
          <span>
            {index + 1} / {last + 1}
          </span>
          <button disabled={index === last} onClick={() => go(index + 1)}>
            Sonraki
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        className="catalog-edit"
        aria-labelledby="edit-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else edit(null);
        }}
      >
        {editing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit(e.currentTarget);
            }}
          >
            <div className="between full">
              <h2 id="edit-title">
                {record
                  ? isBrand
                    ? "Markayı düzenle"
                    : "Ürünü düzenle"
                  : isBrand
                    ? "Yeni marka"
                    : "Yeni ürün"}
              </h2>
              <button
                type="button"
                disabled={busy}
                aria-label="Kapat"
                onClick={() => edit(null)}
              >
                <X />
              </button>
            </div>
            <div className="media-box full">
              {preview || current ? (
                <img src={preview || current || ""} alt="Görsel önizlemesi" />
              ) : (
                <ImageIcon />
              )}
              <div>
                <label>
                  {isBrand ? "Marka logosu" : "Ürün görseli"}
                  <input
                    type="file"
                    name="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      const invalid = !!f && f.size > 5242880;
                      e.target.setCustomValidity(invalid ? labels.size : "");
                      e.target.reportValidity();
                      show(f && !invalid ? URL.createObjectURL(f) : "");
                    }}
                  />
                </label>
                <small>JPEG, PNG veya WebP · En fazla 5 MB</small>
                {current && !preview && (
                  <label className="remove-picture">
                    <input type="checkbox" name="remove" value="1" /> Mevcut
                    görseli kaldır
                  </label>
                )}
              </div>
            </div>
            {editing.kind === "brand" ? (
              <>
                <label>
                  Marka adı
                  <input
                    name="name"
                    required
                    maxLength={120}
                    defaultValue={editing.record?.name}
                  />
                </label>
                <label>
                  Sıra (küçük değer önce)
                  <input
                    name="sort_order"
                    type="number"
                    min={0}
                    max={999999}
                    required
                    defaultValue={editing.record?.sort_order ?? 1000}
                  />
                </label>
              </>
            ) : (
              <>
                <label>
                  Marka
                  <select
                    required
                    name="brand_id"
                    defaultValue={product?.brand_id || editing.brand || ""}
                  >
                    <option value="">Seçin</option>
                    {data.brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                        {!b.published ? " (gizli)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Kategori
                  <select
                    required
                    name="category_id"
                    defaultValue={product?.category_id || ""}
                  >
                    <option value="">Seçin</option>
                    {data.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_tr}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Ürün adı · TR
                  <input
                    name="name_tr"
                    defaultValue={product?.name_tr}
                    maxLength={250}
                    required
                  />
                </label>
                <label>
                  Ürün adı · EN
                  <input
                    name="name_en"
                    defaultValue={product?.name_en}
                    maxLength={250}
                    required
                  />
                </label>
                <label>
                  SKU
                  <input
                    name="sku"
                    required
                    pattern="[A-Za-z0-9._\x2D]+"
                    maxLength={40}
                    defaultValue={product?.sku}
                  />
                </label>
                <label>
                  Barkod
                  <input
                    name="barcode"
                    inputMode="numeric"
                    pattern="[0-9]{8,14}"
                    placeholder="8–14 rakam"
                    defaultValue={product?.barcode || ""}
                  />
                </label>
                <label className="full">
                  Ürün türü
                  <select
                    name="product_type"
                    defaultValue={product?.product_type || ""}
                    required
                  >
                    <option value="">Seçin</option>
                    {Object.entries(types)
                      .sort((a, b) => a[1][0].localeCompare(b[1][0], "tr"))
                      .map(([k, v]) => (
                        <option key={k} value={k}>
                          {v[0]}
                        </option>
                      ))}
                  </select>
                </label>
                {(
                  [
                    ["units_per_case", "Koli içi adet"],
                    ["case_grams", "Koli ağırlığı (g)"],
                    ["cases_per_pallet", "Palet başına koli"],
                    ["units_per_pallet", "Palet başına adet"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k}>
                    {label}
                    <input
                      type="number"
                      min="1"
                      name={k}
                      defaultValue={product?.[k] ?? ""}
                      placeholder="Teyit edilecek"
                    />
                  </label>
                ))}
              </>
            )}
            <label>
              Açıklama · TR
              <textarea
                name="description_tr"
                defaultValue={record?.description_tr || ""}
                maxLength={1500}
              />
            </label>
            <label>
              Açıklama · EN
              <textarea
                name="description_en"
                defaultValue={record?.description_en || ""}
                maxLength={1500}
              />
            </label>
            <label>
              Yayın durumu
              <select
                name="published"
                defaultValue={record?.published ? "1" : "0"}
              >
                <option value="1">Yayında</option>
                <option value="0">Gizli</option>
              </select>
            </label>
            <small>
              {isBrand
                ? "Markayı gizlediğinizde ürünleri de siteden gizlenir."
                : "Ürün, markası da yayındaysa sitede görünür. SKU değişikliği eski liste bağlantılarını etkiler."}
            </small>
            {error && (
              <p role="alert" className="full">
                {error}
              </p>
            )}
            <button type="submit" className="btn full" disabled={busy}>
              {busy ? "Kaydediliyor…" : "Kaydet"}
            </button>
          </form>
        )}
      </dialog>
    </section>
  );
}
