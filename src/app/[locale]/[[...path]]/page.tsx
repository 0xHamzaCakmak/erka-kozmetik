import { Catalogue } from "../../../catalogue";
import { notFound } from "next/navigation";
import { pages } from "../../../content.json";
import Site from "../../../site";
import { rows } from "../../../server/db";
import { cache } from "react";
import { productUrls } from "../../../model";
import { publishedProducts } from "../../../server/products";
export const revalidate = 300;
const load = cache(async (id: number) => {
  const [page] = await rows<{ content: string[][] }>(
    "SELECT content FROM pages WHERE code=?",
    [pages[id].id],
  );
  return page.content;
});
type Props = { params: Promise<{ locale: string; path?: string[] }> };
export function generateStaticParams() {
  return [...pages, { url: productUrls }].flatMap((p) =>
    p.url.map((u) => {
      const [locale, ...path] = u.split("/").filter(Boolean);
      return { locale, path };
    }),
  );
}
async function resolve({ params }: Props) {
  const { locale, path = [] } = await params;
  const l = locale === "tr" ? 0 : 1;
  if (productUrls[l] === "/" + [locale, ...path].join("/") + "/")
    return { l: l as 0 | 1, id: -1 };
  const id = pages.findIndex(
    (p) => p.url[l] === "/" + [locale, ...path].join("/") + "/",
  );
  if (id < 0) notFound();
  return { l: l as 0 | 1, id };
}
export async function generateMetadata(props: Props) {
  const { l, id } = await resolve(props);
  if (id === -1)
    return {
      title: (l ? "Products" : "Ürünler") + " | ERKA",
      description: l
        ? "Search products by brand, category, SKU or barcode and build a quote list."
        : "Marka, kategori, SKU veya barkodla ürün arayın ve teklif listenizi oluşturun.",
      robots: { index: false, follow: false },
      alternates: {
        canonical: productUrls[l],
        languages: { tr: productUrls[0], en: productUrls[1] },
      },
    };
  const p = pages[id],
    content = await load(id);
  return {
    title: content[0][l + 1] + " | ERKA",
    description: content[1][l + 1],
    robots: { index: false, follow: false },
    alternates: {
      canonical: p.url[l],
      languages: { en: p.url[1], tr: p.url[0] },
    },
  };
}
export default async function Page(props: Props) {
  const { l, id } = await resolve(props);
  const [content, brands, categories, products, categoryItems] =
    await Promise.all([
      id === -1 ? [] : load(id),
      rows<{
        name: string;
        total: number;
        logo: string | null;
        description_tr: string | null;
        description_en: string | null;
      }>(
        "SELECT b.name,b.logo,b.description_tr,b.description_en,COUNT(p.sku) total FROM brands b LEFT JOIN products p ON p.brand_id=b.id AND p.published=1 WHERE b.published=1 GROUP BY b.id ORDER BY b.sort_order,b.name",
      ),
      rows<{ name_tr: string; name_en: string }>(
        "SELECT name_tr,name_en FROM categories ORDER BY id",
      ),
      id === -1 || id === 13 ? publishedProducts() : [],
      id >= 21
        ? rows<{ product_type: string }>(
            "SELECT DISTINCT p.product_type FROM products p JOIN brands b ON p.brand_id=b.id WHERE p.category_id=? AND p.published=1 AND b.published=1",
            [id],
          )
        : [],
    ]);
  return (
    <Catalogue
      brands={Object.fromEntries(
        brands.map((b) => [
          b.name,
          {
            total: b.total,
            logo: b.logo,
            description: l ? b.description_en : b.description_tr,
          },
        ]),
      )}
      value={categories.map((c) => [c.name_tr, c.name_en])}
    >
      <Site
        l={l}
        id={id}
        rows={content}
        names={brands.map((b) => b.name)}
        catalogueSize={brands.reduce((total, b) => total + Number(b.total), 0)}
        products={products}
        categoryTypes={categoryItems.map((p) => p.product_type)}
      />
    </Catalogue>
  );
}
