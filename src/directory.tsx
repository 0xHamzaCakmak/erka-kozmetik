"use client";
import { useCategories, useBrands } from "./catalogue";
import { useEffect, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { photo, groups, Lang, locale, fold } from "./model";
export default function Directory({
  l,
  kind,
  names,
}: {
  l: Lang;
  names: string[];
  kind: "all" | "brands" | "home" | "cats";
}) {
  const cats = useCategories();
  const info = useBrands();
  const { t, url, name } = locale(l);
  const [q, query] = useState(""),
    [g, filter] = useState("");
  useEffect(() => {
    if (kind === "cats" || kind === "brands") {
      const params = new URLSearchParams(location.search);
      query(params.get("q") || "");
      filter(params.get("group") || "");
    }
  }, [kind]);
  function change(key: string, value: string) {
    if (kind === "home" || kind === "all") return;
    const u = new URL(location.href);
    if (value) u.searchParams.set(key, value);
    else u.searchParams.delete(key);
    history.replaceState(null, "", u);
  }
  const term = fold(q);
  const match = (s: string) => fold(s).includes(term);
  const products =
    kind === "brands" || kind === "home"
      ? []
      : cats.filter(
          (c) =>
            (!g || g === String(c.g)) &&
            match(
              c.name.join(" ") +
                [
                  "",
                  "",
                  "şampuan shampoo",
                  "",
                  "diş macunu toothpaste",
                  "",
                  "",
                  "bez diapers",
                  "",
                  "temizlik",
                  "deterjan laundry",
                  "",
                  "",
                  " un şeker tuz bakliyat kuru fasulye nohut pirinç bulgur mercimek flour sugar salt pulses beans chickpeas rice lentils",
                  " chocolate gofret",
                  " coffee kahve çay tea gazlı içecek soda meyve suyu maden suyu juice mineral water",
                  "",
                ][c.id - 21],
            ),
        );
  const brands =
    kind === "cats"
      ? []
      : kind === "home" && !q
        ? [
            "Dove",
            "Nivea",
            "Gillette",
            "Oral-B",
            "Ariel",
            "Finish",
            "Domestos",
            "Fairy",
          ].filter((n) => names.includes(n))
        : names.filter((n) => match(n + " " + (info[n].description || "")));
  const label =
    kind === "cats"
      ? t("Kategori ara", "Search categories")
      : kind === "all"
        ? t(
            "Ürün, marka, kategori veya barkod ara",
            "Search products, brands, categories or barcodes",
          )
        : t("Marka ara", "Search brands");
  return (
    <div
      className={"directory " + kind}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        const choices = Array.from(
          e.currentTarget.querySelectorAll<HTMLAnchorElement>("[aria-live] a"),
        );
        const index = choices.indexOf(e.target as HTMLAnchorElement);
        if (
          e.target instanceof HTMLInputElement &&
          e.key === "Enter" &&
          (choices.length === 1 || (kind === "all" && choices.length > 0))
        ) {
          e.preventDefault();
          choices[0].click();
        } else if (
          e.key === "ArrowDown" &&
          (index >= 0 || e.target instanceof HTMLInputElement)
        ) {
          e.preventDefault();
          choices[index + 1]?.focus();
        } else if (e.key === "ArrowUp" && index >= 0) {
          e.preventDefault();
          if (index === 0) e.currentTarget.querySelector("input")?.focus();
          else choices[index - 1].focus();
        }
      }}
    >
      <div className="filters">
        <label className="search">
          <Search />
          <input
            type="search"
            aria-label={label}
            placeholder={label}
            value={q}
            onChange={(e) => {
              query(e.target.value);
              change("q", e.target.value);
            }}
          />
        </label>
        {kind === "cats" && (
          <select
            aria-label={t("Ürün grubu", "Product group")}
            value={g}
            onChange={(e) => {
              filter(e.target.value);
              change("group", e.target.value);
            }}
          >
            <option value="">{t("Tüm gruplar", "All groups")}</option>
            {groups.map((a, i) => (
              <option value={i} key={i}>
                {a[l]}
              </option>
            ))}
          </select>
        )}
      </div>
      <div aria-live="polite">
        {kind === "all" && (
          <a
            className="link"
            href={locale(l).products + "?q=" + encodeURIComponent(q)}
          >
            {q
              ? t("Ürünlerde ara", "Search products") + " “" + q + "”"
              : t("Tüm ürünler", "All products")}{" "}
            <ArrowUpRight />
          </a>
        )}
        {!!products.length && (
          <div className="cards">
            {products.map((c) => (
              <a key={c.id} href={c.url[l]}>
                {kind === "cats" && (
                  <img
                    loading="lazy"
                    width="584"
                    height="436"
                    src={"/" + photo(c.id) + ".webp"}
                    alt=""
                  />
                )}
                <span>
                  {c.name[l]}
                  <ArrowUpRight />
                </span>
              </a>
            ))}
          </div>
        )}
        {!!brands.length && (
          <div className="brandsGrid">
            {brands.map((b) => {
              const { logo, total, description } = info[b];
              return (
                <a
                  className="brand-entry"
                  key={b}
                  href={
                    (total ? locale(l).products : url(13)) +
                    "?brand=" +
                    encodeURIComponent(b)
                  }
                >
                  {logo && kind !== "all" && (
                    <img src={logo} loading="lazy" alt="" />
                  )}
                  <span>
                    {b}
                    <small>
                      {total
                        ? total +
                          t(" ürün", " product" + (total === 1 ? "" : "s"))
                        : t("Teklif iste", "Request a quote")}
                    </small>
                  </span>
                  {kind === "brands" && description && (
                    <small className="brand-copy">{description}</small>
                  )}
                </a>
              );
            })}
          </div>
        )}
        {kind !== "all" && !brands.length && !products.length && (
          <p>
            {t(
              "Eşleşme yok. Ürünü kendiniz yazabilirsiniz.",
              "No matches. Enter the item yourself.",
            )}{" "}
            <a className="link" href={url(13)}>
              {name(13)}
            </a>
          </p>
        )}
      </div>
    </div>
  );
}
