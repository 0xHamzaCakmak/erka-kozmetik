"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Search,
  SlidersHorizontal,
  X,
  Package,
  Check,
  Link2,
} from "lucide-react";
import { fold, Lang, locale, productUrls } from "./model";
import { types } from "./product-meta.json";
import type { Product } from "./server/products";
import { useCategories } from "./catalogue";
import {
  useList,
  Quantity,
  Pack,
  QuoteRows,
  productName,
  caseSize,
} from "./quote-list";

const perPage = 24;
const featured = [
  "6.17985",
  "28.16231",
  "11.10471",
  "12.11299",
  "30.13635",
  "29.18494",
  "41.18045",
  "28.18705",
  "30.13122",
  "10.18410",
  "28.16102",
  "30.17575",
];
const rank = new Map(featured.map((sku, i) => [sku, i]));
const typeNames: Record<string, string[]> = types;
function matches(p: Product, q: string) {
  const text = fold(
    [
      p.brand,
      p.name_tr,
      p.name_en,
      p.description_tr,
      p.description_en,
      p.sku,
      p.barcode,
      ...typeNames[p.product_type],
    ].join(" "),
  );
  return q
    .trim()
    .split(/\s+/)
    .every((token) => text.includes(fold(token)));
}
export default function ProductBrowser({
  l,
  products,
}: {
  l: Lang;
  products: Product[];
}) {
  const { t, url, products: path } = locale(l);
  const cats = useCategories();
  const list = useList(products);
  const [params, set] = useState(() => new URLSearchParams());
  const [brandSearch, searchBrand] = useState("");
  const [expanded, toggle] = useState(false);
  const [floating, float] = useState(false);
  const [copied, copy] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const get = (key: string) => params.get(key) || "";
  const q = get("q"),
    brand = get("brand"),
    type = get("type"),
    pack = get("pack"),
    category = get("category"),
    sort = get("sort"),
    sku = get("sku");
  const item = products.find((p) => p.sku === sku);
  const basket = get("list") === "1";
  const active = !!(brand || type || pack || category || q);
  const filters = [brand, type, pack, category].filter(Boolean).length;
  useEffect(() => {
    function sync() {
      set(new URLSearchParams(location.search));
    }
    sync();
    const observer = new IntersectionObserver(([entry]) =>
      float(entry.boundingClientRect.bottom < 0),
    );
    observer.observe(document.querySelector(".catalog-head")!);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    copy(false);
    if (sku || basket) {
      modal.current?.showModal();
      modal.current?.scrollTo(0, 0);
    } else modal.current?.close();
  }, [sku, basket]);
  function update(values: Record<string, string>, push = false, reset = false) {
    const next = reset ? new URLSearchParams() : new URLSearchParams(params);
    if (!("page" in values || "sku" in values || "list" in values))
      next.delete("page");
    for (const [k, v] of Object.entries(values))
      if (v) next.set(k, v);
      else next.delete(k);
    const dest = path + (next.size ? "?" + next : "");
    if (push) history.pushState(null, "", dest);
    else history.replaceState(null, "", dest);
    set(next);
  }
  function close() {
    update({ sku: "", list: "" });
  }
  function clear() {
    update({}, false, true);
    searchBrand("");
  }
  function show(p: Product) {
    update({ sku: p.sku }, true);
  }
  const base = products.filter(
    (p) =>
      (!category || String(p.category_id) === category) &&
      (!q || matches(p, q)),
  );
  const filtered = base.filter(
    (p) =>
      (!type || type === p.product_type) &&
      (!brand || brand === p.brand) &&
      (!pack || pack === String(p.units_per_case)),
  );
  const lang = l ? "en" : "tr";
  const compare = (a: string, b: string) =>
    a.localeCompare(b, lang, { numeric: true });
  if (!sort)
    filtered.sort(
      (a, b) => (rank.get(a.sku) ?? Infinity) - (rank.get(b.sku) ?? Infinity),
    );
  if (sort === "name")
    filtered.sort((a, b) => compare(productName(a, l), productName(b, l)));
  if (sort === "pack")
    filtered.sort(
      (a, b) => (a.units_per_case ?? Infinity) - (b.units_per_case ?? Infinity),
    );
  const allBrands = [...new Set(products.map((p) => p.brand))].sort(compare);
  const allTypes = [...new Set(products.map((p) => p.product_type))].sort(
    (a, b) => compare(typeNames[a][l], typeNames[b][l]),
  );
  const pages = Math.ceil(filtered.length / perPage);
  const page = Math.max(1, Math.min(pages, Number.parseInt(get("page")) || 1));
  const pageTo = (n: number) => {
    update({ page: n === 1 ? "" : String(n) }, true);
    top.current?.scrollIntoView();
  };
  const listButton = (
    <button
      type="button"
      className="btn quote-open"
      onClick={() => update({ list: "1", sku: "" }, !sku)}
    >
      <ClipboardList />
      {t("Teklif listem", "Quote list")}{" "}
      <b aria-live="polite">{list.lines.length}</b>
    </button>
  );
  const count = (n: number) =>
    n + t(" ürün", n === 1 ? " product" : " products");
  const packText = (p: Product) =>
    p.units_per_case
      ? caseSize(p.units_per_case, l)
      : t("Koli bilgisi teyit edilir", "Case size on request");
  const pending = t("Teklifte teyit edilir", "Confirmed on request");
  const validPallet =
    item?.cases_per_pallet &&
    item.units_per_case &&
    item.units_per_pallet === item.units_per_case * item.cases_per_pallet;
  function facet(key: string, value: string, label: string, total: number) {
    const selected = get(key) === value;
    return (
      <button
        type="button"
        key={value}
        aria-pressed={selected}
        onClick={() => update({ [key]: selected ? "" : value })}
      >
        <span>{label}</span>
        {selected ? <Check size={16} /> : <small>{total}</small>}
      </button>
    );
  }
  return (
    <div className="inventory">
      <div className="catalog-head">
        <div className="wrap">
          <div className="between">
            <h1>{t("Ürünler", "Products")}</h1>
            {listButton}
          </div>
          <div className="catalog-intro">
            <label className="search">
              <Search size={20} />
              <input
                type="search"
                value={q}
                placeholder={t(
                  "Ürün, marka, SKU veya barkod ara",
                  "Search products, brands, SKU or barcode",
                )}
                aria-label={t("Ürün ara", "Search products")}
                onChange={(e) => update({ q: e.target.value })}
              />
            </label>
            <a className="link" href={url(13) + "#list"}>
              {t("Kendi listeni yükle", "Upload a buying list")}
              <ArrowRight />
            </a>
          </div>
        </div>
      </div>
      <div className="wrap catalog-body" ref={top}>
        <button
          className="mobile-filters btn outline"
          aria-expanded={expanded}
          onClick={() => toggle(!expanded)}
        >
          <SlidersHorizontal />
          {t("Filtreler", "Filters")} {filters || ""}
        </button>
        <div className={"catalog-filters" + (expanded ? " expanded" : "")}>
          <div className="between">
            <strong>{t("Filtreler", "Filters")}</strong>
            {active && (
              <button className="link" onClick={clear}>
                {t("Temizle", "Reset")}
              </button>
            )}
          </div>
          <details open>
            <summary>{t("Kategoriler", "Categories")}</summary>
            <div className="facets">
              {allTypes.map((k) =>
                facet(
                  "type",
                  k,
                  typeNames[k][l],
                  base.filter(
                    (p) =>
                      p.product_type === k &&
                      (!brand || p.brand === brand) &&
                      (!pack || String(p.units_per_case) === pack),
                  ).length,
                ),
              )}
            </div>
          </details>
          <details open>
            <summary>{t("Markalar", "Brands")}</summary>
            <input
              type="search"
              placeholder={t("Marka ara", "Find a brand")}
              aria-label={t("Marka ara", "Find a brand")}
              value={brandSearch}
              onChange={(e) => searchBrand(e.target.value)}
            />
            <div className="facets">
              {allBrands
                .filter((b) => fold(b).includes(fold(brandSearch)))
                .map((b) =>
                  facet(
                    "brand",
                    b,
                    b,
                    base.filter(
                      (p) =>
                        p.brand === b &&
                        (!type || p.product_type === type) &&
                        (!pack || String(p.units_per_case) === pack),
                    ).length,
                  ),
                )}
            </div>
          </details>
          <label>
            {t("Koli içi adet", "Units per case")}
            <select
              value={pack}
              onChange={(e) => update({ pack: e.target.value })}
            >
              <option value="">{t("Tümü", "All sizes")}</option>
              {[
                ...new Set(
                  products
                    .map((p) => p.units_per_case)
                    .filter((v): v is number => !!v),
                ),
              ]
                .sort((a, b) => a - b)
                .map((n) => (
                  <option key={n}>{n}</option>
                ))}
            </select>
          </label>
          <button className="mobile-filters btn" onClick={() => toggle(false)}>
            {t("Göster", "Show")} ({filtered.length})
          </button>
        </div>
        <div>
          <div className="between result-bar">
            <strong role="status">{count(filtered.length)}</strong>
            <select
              aria-label={t("Sıralama", "Sort by")}
              value={sort}
              onChange={(e) => update({ sort: e.target.value })}
            >
              <option value="">{t("Öne çıkanlar", "Featured")}</option>
              <option value="brand">{t("Marka A–Z", "Brand A–Z")}</option>
              <option value="name">{t("Ürün A–Z", "Product A–Z")}</option>
              <option value="pack">
                {t("Koli içi adet", "Units per case")}
              </option>
            </select>
          </div>
          {active && (
            <div className="catalog-chips">
              {Object.entries({
                category:
                  cats.find((c) => String(c.id) === category)?.name[l] ||
                  category,
                type: typeNames[type]?.[l] || type,
                brand,
                pack: pack && pack + t(" adet/koli", " units/case"),
                q,
              }).map(
                ([k, v]) =>
                  v && (
                    <button key={k} onClick={() => update({ [k]: "" })}>
                      {v}
                      <X size={15} />
                    </button>
                  ),
              )}
              <button className="link" onClick={clear}>
                {t("Tümünü temizle", "Clear all")}
              </button>
            </div>
          )}
          <div className="product-grid">
            {filtered.slice((page - 1) * perPage, page * perPage).map((p) => (
              <div className="product-card" key={p.sku}>
                <button className="product-open" onClick={() => show(p)}>
                  <span className="pack">
                    <Pack p={p} />
                  </span>
                  <span className="product-brand">
                    {typeNames[p.product_type][l]}
                  </span>
                  <strong>{productName(p, l)}</strong>
                </button>
                <small>
                  <Package size={16} />
                  {packText(p)}
                </small>
                <Quantity l={l} p={p} list={list} />
              </div>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="empty-products">
              <h2>{t("Ürün bulunamadı", "No products found")}</h2>
              <p>
                {t(
                  "Filtreleri kaldırın veya aradığınız ürün için teklif isteyin.",
                  "Clear the filters or request a quote for the item you need.",
                )}
              </p>
              <a
                className="btn"
                href={url(13) + "?" + new URLSearchParams({ item: q, brand })}
              >
                {t("Teklif iste", "Request a quote")} <ArrowRight />
              </a>
            </div>
          )}
          {pages > 1 && (
            <div className="pagination">
              <button
                aria-label={t("Önceki", "Previous")}
                disabled={page === 1}
                onClick={() => pageTo(page - 1)}
              >
                <ArrowLeft />
              </button>
              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter(
                  (n) => Math.abs(n - page) <= 1 || n === 1 || n === pages,
                )
                .map((n) => (
                  <button
                    key={n}
                    aria-current={n === page ? "page" : undefined}
                    onClick={() => pageTo(n)}
                  >
                    {n}
                  </button>
                ))}
              <button
                aria-label={t("Sonraki", "Next")}
                disabled={page === pages}
                onClick={() => pageTo(page + 1)}
              >
                <ArrowRight />
              </button>
            </div>
          )}
        </div>
      </div>
      {list.missing && (
        <p className="wrap" role="alert">
          {t(
            "Kaydedilmiş listeyi kontrol edin. Bazı seçimler korunamadı.",
            "Check your saved list. Some selections could not be restored.",
          )}
        </p>
      )}
      {floating && !!list.lines.length && (
        <div className="floating-quote">{listButton}</div>
      )}
      <dialog
        ref={modal}
        className="catalog-modal"
        aria-labelledby="catalog-title"
        onCancel={close}
        onClick={(e) => {
          if (e.target === modal.current) close();
        }}
      >
        <div className="catalog-sheet">
          <button
            className="catalog-close"
            aria-label={t("Kapat", "Close")}
            onClick={close}
          >
            <X />
          </button>
          <a
            className="catalog-switch link"
            title={t("İngilizceye geç", "Switch to Turkish")}
            href={productUrls[1 - l] + "?" + params.toString()}
          >
            {t("TR", "EN")}
          </a>
          {basket ? (
            <>
              <h2 id="catalog-title">{t("Teklif listem", "Quote list")}</h2>
              {list.lines.length ? (
                <>
                  <QuoteRows l={l} list={list} products={products} />
                  <a className="btn" href={url(13) + "?list=1"}>
                    {t("Teklif formuna geç", "Continue to quote")}
                    <ArrowRight />
                  </a>
                </>
              ) : (
                <p>{t("Listeniz boş.", "Your list is empty.")}</p>
              )}
              <button className="link" onClick={close}>
                {t("Ürünlere dön", "Back to products")}
              </button>
            </>
          ) : item ? (
            <>
              <div className="product-detail">
                <div className="pack">
                  <Pack p={item} />
                </div>
                <div>
                  <button
                    className="link"
                    onClick={() => update({ brand: item.brand }, true, true)}
                  >
                    {item.brand}
                    <ArrowRight />
                  </button>
                  <h2 id="catalog-title">{productName(item, l)}</h2>
                  {(l ? item.description_en : item.description_tr) && (
                    <p className="product-copy">
                      {l ? item.description_en : item.description_tr}
                    </p>
                  )}
                  <button
                    className="link"
                    onClick={() =>
                      update({ type: item.product_type }, true, true)
                    }
                  >
                    {typeNames[item.product_type][l]}
                    <ArrowRight />
                  </button>
                  <dl>
                    {[
                      ["SKU", item.sku],
                      [t("Barkod", "Barcode"), item.barcode],
                      [
                        t("Koli içi adet", "Units per case"),
                        item.units_per_case,
                      ],
                      [
                        t("Koli ağırlığı", "Case weight"),
                        item.case_grams
                          ? (item.case_grams / 1000).toLocaleString(lang) +
                            " kg"
                          : null,
                      ],
                      [
                        t("Paletteki koli", "Cases per pallet"),
                        validPallet ? item.cases_per_pallet : null,
                      ],
                      [
                        t("Paletteki adet", "Units per pallet"),
                        validPallet ? item.units_per_pallet : null,
                      ],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value || pending}</dd>
                      </div>
                    ))}
                  </dl>
                  <Quantity l={l} p={item} list={list} />
                  <div className="between">
                    <button
                      className="link"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            location.origin +
                              path +
                              "?sku=" +
                              encodeURIComponent(item.sku),
                          );
                          copy(true);
                        } catch {
                          window.prompt(
                            t("Ürün bağlantısı", "Product link"),
                            location.href,
                          );
                        }
                      }}
                    >
                      <Link2 />
                      {copied
                        ? t("Kopyalandı", "Copied")
                        : t("Bağlantıyı kopyala", "Copy link")}
                    </button>
                    <button
                      className="link"
                      onClick={() => update({ list: "1", sku: "" })}
                    >
                      {t("Teklif listem", "Quote list")} ({list.lines.length})
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <h2 id="catalog-title">
              {t("Ürün bulunamadı", "Product not found")}
            </h2>
          )}
        </div>
      </dialog>
    </div>
  );
}
