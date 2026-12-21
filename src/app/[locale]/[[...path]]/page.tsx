import { Catalogue } from "../../../catalogue";
import { notFound } from "next/navigation";
import { pages } from "../../../content.json";
import Site from "../../../site";
import { rows } from "../../../server/db";
import { cache } from "react";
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
  return pages.flatMap((p) =>
    p.url.map((u) => {
      const [locale, ...path] = u.split("/").filter(Boolean);
      return { locale, path };
    }),
  );
}
async function resolve({ params }: Props) {
  const { locale, path = [] } = await params;
  const l = locale === "tr" ? 0 : 1;
  const id = pages.findIndex(
    (p) => p.url[l] === "/" + [locale, ...path].join("/") + "/",
  );
  if (id < 0) notFound();
  return { l: l as 0 | 1, id };
}
export async function generateMetadata(props: Props) {
  const { l, id } = await resolve(props),
    p = pages[id],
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
  const [content, brands, categories] = await Promise.all([
    load(id),
    rows<{ name: string }>(
      "SELECT name FROM brands WHERE published=1 ORDER BY id",
    ),
    rows<{ name_tr: string; name_en: string }>(
      "SELECT name_tr,name_en FROM categories ORDER BY id",
    ),
  ]);
  return (
    <Catalogue value={categories.map((c) => [c.name_tr, c.name_en])}>
      <Site l={l} id={id} rows={content} names={brands.map((b) => b.name)} />
    </Catalogue>
  );
}
