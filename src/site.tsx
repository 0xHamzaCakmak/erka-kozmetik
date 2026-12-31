import {
  MapPin,
  Package,
  ArrowRight,
  ArrowUpRight,
  FilePlus2,
  Truck,
  Ship,
  ShieldCheck,
} from "lucide-react";
import { home } from "./content.json";
import { locale, Lang, groups, photo } from "./model";
import { Navigation } from "./navigation";
import Directory from "./directory";
import Draft from "./draft";
import ProductBrowser from "./product-browser";
import About from "./about";
import type { Product } from "./server/products";
import { types } from "./product-meta.json";

const regions = [
  [
    "Avrupa",
    "Europe",
    "Европа",
    "أوروبا",
    "İngiltere, Almanya, İspanya, Sırbistan, Hırvatistan, Slovakya, İsveç, Norveç",
    "England, Germany, Spain, Serbia, Croatia, Slovakia, Sweden, Norway",
    "Великобритания, Германия, Испания, Сербия, Хорватия, Словакия, Швеция, Норвегия",
    "المملكة المتحدة، ألمانيا، إسبانيا، صربيا، كرواتيا، سلوفاكيا، السويد، النرويج",
  ],
  [
    "Avrasya",
    "Eurasia",
    "Евразия",
    "أوراسيا",
    "Rusya, Özbekistan, Kırgızistan, Kazakistan, Azerbaycan, Gürcistan",
    "Russia, Uzbekistan, Kyrgyzstan, Kazakhstan, Azerbaijan, Georgia",
    "Россия, Узбекистан, Кыргызстан, Казахстан, Азербайджан, Грузия",
    "روسيا، أوزبكستان، قيرغيزستان، كازاخستان، أذربيجان، جورجيا",
  ],
  [
    "Orta Doğu",
    "Middle East",
    "Ближний Восток",
    "الشرق الأوسط",
    "Suudi Arabistan, Umman, Ürdün, Bahreyn, BAE, Katar, Kuveyt, Irak, Suriye",
    "Saudi Arabia, Oman, Jordan, Bahrain, United Arab Emirates, Qatar, Kuwait, Iraq, Syria",
    "Саудовская Аравия, Оман, Иордания, Бахрейн, ОАЭ, Катар, Кувейт, Ирак, Сирия",
    "السعودية، عُمان، الأردن، البحرين، الإمارات، قطر، الكويت، العراق، سوريا",
  ],
  [
    "Kuzey Afrika",
    "North Africa",
    "Северная Африка",
    "شمال أفريقيا",
    "Mısır, Libya, Tunus, Cezayir, Fas",
    "Egypt, Libya, Tunisia, Algeria, Morocco",
    "Египет, Ливия, Тунис, Алжир, Марокко",
    "مصر، ليبيا، تونس، الجزائر، المغرب",
  ],
  [
    "Amerika",
    "Americas",
    "Северная и Южная Америка",
    "الأمريكتان",
    "ABD, Brezilya, Şili, Arjantin, Kanada",
    "United States, Brazil, Chile, Argentina, Canada",
    "США, Бразилия, Чили, Аргентина, Канада",
    "الولايات المتحدة، البرازيل، تشيلي، الأرجنتين، كندا",
  ],
];
export default function Site({
  l,
  id,
  rows,
  names,
  products,
  categoryTypes,
  catalogueSize,
}: {
  l: Lang;
  id: number;
  rows: string[][];
  names: string[];
  products: Product[];
  categoryTypes: string[];
  catalogueSize: number;
}) {
  const { t, url, name } = locale(l),
    txt = (i: number) => rows[i][l + 1];
  const office = (
    <img
      className="photo"
      src="/office.webp"
      loading={id ? "eager" : "lazy"}
      width="1290"
      height="758"
      alt={t(
        "ERKA İstanbul ofisi",
        "ERKA Istanbul office",
        "Офис ERKA в Стамбуле",
        "مكتب ERKA في إسطنبول",
      )}
    />
  );
  const image = (i: number) => (
    <img
      className="photo"
      loading="lazy"
      src={"/" + i + ".webp"}
      width="584"
      height="436"
      alt=""
    />
  );
  const link = (i: number, label = name(i)) => (
    <a className="link" href={url(i)}>
      {label}
      <ArrowRight />
    </a>
  );
  const actions = (...ids: number[]) => (
    <div className="actions">
      {ids.map((i, j) => (
        <a
          key={i}
          className={j ? "btn outline" : "btn"}
          href={url(i) + (id >= 21 ? "?category=" + id : "")}
        >
          {name(i)}
          <ArrowRight />
        </a>
      ))}
    </div>
  );
  const markets = (
    <div>
      {regions.map((r) => (
        <details key={r[0]}>
          <summary>{r[l]}</summary>
          <p>{r[l + 4]}</p>
        </details>
      ))}
    </div>
  );
  const section = (i: number) => (
    <>
      <h2>{home[i][0][l]}</h2>
      <p>{home[i][2][l]}</p>
    </>
  );
  const city = t(
    "İstanbul, Türkiye",
    "Istanbul, Türkiye",
    "Стамбул, Турция",
    "إسطنبول، تركيا",
  );
  const legal = id >= 16 && id <= 19,
    form = id >= 13 && id <= 15;
  const footerLinks = (ids: number[]) =>
    ids.map((i) => (
      <a href={url(i)} key={i}>
        {name(i)}
      </a>
    ));
  return (
    <>
      <a className="skip" href="#main">
        {t(
          "İçeriğe geç",
          "Skip to content",
          "Перейти к содержанию",
          "انتقل إلى المحتوى",
        )}
      </a>
      <div className="top">
        <div className="wrap between">
          <span>
            <MapPin />
            {city}
          </span>
          <span>
            <Package />
            {t(
              "Minimum sipariş 1 palet",
              "Minimum order of one pallet",
              "Минимальный заказ — 1 палета",
              "الحد الأدنى للطلب منصة نقالة واحدة",
            )}
          </span>
        </div>
      </div>
      <Navigation names={names} id={id} l={l} />
      <main id="main">
        {id === -1 ? (
          <ProductBrowser l={l} products={products} />
        ) : id === 1 ? (
          <About
            l={l}
            rows={rows}
            brands={names.length}
            products={catalogueSize}
          />
        ) : !id ? (
          <>
            <section className="hero">
              <div className="wrap split">
                <div className="copy">
                  <div className="eyebrow">
                    {t(
                      "Uluslararası FMCG Ticareti",
                      "Global FMCG Trade",
                      "Международная торговля товарами повседневного спроса",
                      "التجارة الدولية للسلع الاستهلاكية",
                    )}
                  </div>
                  <h1>{txt(0)}</h1>
                  <strong>{txt(1)}</strong>
                  <p>{txt(2)}</p>
                  <div className="actions">
                    <a className="btn" href={url(13)}>
                      {name(13)}
                      <ArrowRight />
                    </a>
                    <a className="btn outline" href={locale(l).products}>
                      <Package />
                      {t(
                        "Ürünleri incele",
                        "Browse products",
                        "Перейти к товарам",
                        "تصفّح المنتجات",
                      )}
                    </a>
                    <a className="link" href={url(13) + "#list"}>
                      <FilePlus2 />
                      {t(
                        "Liste ekle",
                        "Add a list",
                        "Прикрепить список",
                        "إرفاق قائمة",
                      )}
                    </a>
                  </div>
                </div>
                <img
                  className="poster"
                  src="/hero1440.webp"
                  srcSet="/hero720.webp 720w, /hero1440.webp 1440w"
                  sizes="(max-width:767px) 100vw, (max-width:1300px) 50vw, 680px"
                  width="1440"
                  height="960"
                  fetchPriority="high"
                  alt={t(
                    "Kişisel bakım, temizlik ve gıda ambalajları",
                    "Personal care, cleaning and grocery packaging",
                    "Упаковка средств гигиены, бытовой химии и продуктов питания",
                    "عبوات منتجات العناية الشخصية والتنظيف والمواد الغذائية",
                  )}
                />
              </div>
            </section>
            <section className="wrap section">
              <div className="between title">
                <h2>{home[0][0][l]}</h2>
                {link(
                  5,
                  t(
                    "Tüm kategoriler",
                    "All categories",
                    "Все категории",
                    "جميع الفئات",
                  ),
                )}
              </div>
              <div className="cards five">
                {groups.map((g, i) => (
                  <a href={url(5) + "?group=" + i} key={i}>
                    {image(i)}
                    <span>
                      {g[l]}
                      <ArrowUpRight />
                    </span>
                  </a>
                ))}
              </div>
            </section>
            <section className="light section">
              <div className="wrap">
                <div className="between title">
                  <h2>{home[1][0][l]}</h2>
                  {link(
                    6,
                    t(
                      "Tüm markalar",
                      "All brands",
                      "Все бренды",
                      "جميع العلامات التجارية",
                    ),
                  )}
                </div>
                <Directory names={names} l={l} kind="home" />
              </div>
            </section>
            <section className="wrap section">
              {section(2)}
              <div className="split trade">
                {[7, 8].map((i) => (
                  <a key={i} href={url(i)}>
                    {i === 7 ? <Truck /> : <Ship />}
                    {name(i)}
                    <ArrowRight />
                  </a>
                ))}
              </div>
            </section>
            <section className="light section">
              <div className="wrap split">
                <div>
                  {section(3)}
                  <ol>
                    {t(
                      "Ürün belirleme,Ambalaj kontrolü,Teklif,Yükleme ve sevkiyat",
                      "Item selection,Pack verification,Quotation,Loading and shipment",
                      "Подбор товара,Проверка упаковки,Коммерческое предложение,Погрузка и отправка",
                      "تحديد المنتج,التحقق من العبوة,عرض السعر,التحميل والشحن",
                    )
                      .split(",")
                      .map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                  </ol>
                  {link(9)}
                </div>
                {image(5)}
              </div>
            </section>
            <section className="wrap split section">
              <div>
                {section(5)}
                {link(10)}
              </div>
              {markets}
            </section>
            <section className="light section">
              <div className="wrap split about">
                {office}
                <div>
                  {section(6)}
                  {link(1)}
                </div>
              </div>
            </section>
            <section className="wrap section">
              <ShieldCheck size={36} />
              {section(7)}
              {link(4)}
            </section>
            <section className="closing">
              <div className="wrap section between">
                <h2>{home[8][0][l]}</h2>
                {actions(13, 15)}
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="light">
              <div className="wrap intro">
                <div className="crumb">
                  <a href={url(0)}>{name(0)}</a> /{" "}
                  {id >= 21 && (
                    <>
                      <a href={url(5)}>{name(5)}</a> /{" "}
                    </>
                  )}
                  {name(id)}
                </div>
                <div
                  className={
                    id >= 21 || [12, 7, 8, 9].includes(id) ? "split" : ""
                  }
                >
                  <div>
                    {legal && (
                      <div className="eyebrow">
                        {t(
                          "Taslak • Onay bekliyor",
                          "Draft • Pending approval",
                          "Проект • Ожидает утверждения",
                          "مسودة • بانتظار الاعتماد",
                        )}
                      </div>
                    )}
                    <h1>{txt(0)}</h1>
                    <p>{txt(1)}</p>
                    {id === 5 && (
                      <a className="link" href={locale(l).products}>
                        {t(
                          "Tüm ürünler",
                          "All products",
                          "Все товары",
                          "جميع المنتجات",
                        )}{" "}
                        <ArrowRight />
                      </a>
                    )}
                    {id === 12 && actions(13, 15)}
                  </div>
                  {id >= 21
                    ? image(photo(id))
                    : id === 12
                      ? office
                      : [7, 8, 9].includes(id)
                        ? image(5)
                        : null}
                </div>
              </div>
            </section>
            <div className="wrap section">
              {id === 5 ? (
                <Directory names={names} l={l} kind="cats" />
              ) : id === 6 ? (
                <>
                  <Directory names={names} l={l} kind="brands" />
                  <p>{txt(6)}</p>
                  {actions(13)}
                </>
              ) : form ? (
                <Draft l={l} id={id} products={products} />
              ) : id === 20 ? (
                <Directory names={names} l={l} kind="all" />
              ) : id >= 21 ? (
                <div className="split">
                  <div>
                    <h2>{txt(2)}</h2>
                    {!!categoryTypes.length && (
                      <a
                        className="link"
                        href={locale(l).products + "?category=" + id}
                      >
                        {t(
                          "Bu kategorideki ürünler",
                          "Products in this category",
                          "Товары этой категории",
                          "منتجات هذه الفئة",
                        )}{" "}
                        <ArrowRight />
                      </a>
                    )}
                    {txt(3)
                      .split(/[,،]\s*/)
                      .map((s) => {
                        const type = categoryTypes.find(
                          (key) => types[key as keyof typeof types]?.[l] === s,
                        );
                        return (
                          <a
                            className="row"
                            key={s}
                            href={
                              type
                                ? locale(l).products +
                                  "?category=" +
                                  id +
                                  "&type=" +
                                  encodeURIComponent(type)
                                : url(13) +
                                  "?category=" +
                                  id +
                                  "&item=" +
                                  encodeURIComponent(s)
                            }
                          >
                            {s}
                            <ArrowUpRight />
                          </a>
                        );
                      })}
                  </div>
                  <div>
                    <h2>{txt(4)}</h2>
                    <p>{txt(5)}</p>
                    {actions(13, 15)}
                  </div>
                </div>
              ) : (
                <article>
                  {rows.map(([type], i) =>
                    i < 2 || type === "Yanıt" ? null : type === "H2" ? (
                      <h2 key={i}>{txt(i)}</h2>
                    ) : type === "H3" ? (
                      id === 11 ? (
                        <details key={i}>
                          <summary>{txt(i)}</summary>
                          <p>{txt(i + 1)}</p>
                        </details>
                      ) : (
                        <h3 key={i}>{txt(i)}</h3>
                      )
                    ) : (
                      <div key={i}>
                        <p>{txt(i)}</p>
                        {id === 10 && i === 3 && markets}
                      </div>
                    ),
                  )}
                  {!legal &&
                    actions(
                      ...(id === 12 ? [14, 11] : id === 7 ? [14, 5] : [13, 5]),
                    )}
                </article>
              )}
            </div>
          </>
        )}
      </main>
      <footer>
        <div className="wrap">
          <div className="foot">
            <div>
              <a href={url(0)}>
                <img
                  src="/logo.png"
                  width="144"
                  height="46"
                  className="logo"
                  alt="ERKA"
                />
              </a>
              <p>
                {t(
                  "Uluslararası FMCG Ticareti",
                  "Global FMCG Trade",
                  "Международная торговля товарами повседневного спроса",
                  "التجارة الدولية للسلع الاستهلاكية",
                )}
              </p>
            </div>
            {[
              [5, 6, 15, 13],
              [1, 2, 3, 4],
            ].map((ids, i) => {
              const title = i
                ? t("Kurumsal", "Company", "Компания", "الشركة")
                : t("Ürünler", "Products", "Товары", "المنتجات");
              return (
                <div key={title}>
                  <div className="footWide">
                    <strong>{title}</strong>
                    {!i && (
                      <a href={locale(l).products}>
                        {t(
                          "Tüm ürünler",
                          "All products",
                          "Все товары",
                          "جميع المنتجات",
                        )}
                      </a>
                    )}
                    {footerLinks(ids)}
                  </div>
                  <details className="footSmall">
                    <summary>{title}</summary>
                    {!i && (
                      <a href={locale(l).products}>
                        {t(
                          "Tüm ürünler",
                          "All products",
                          "Все товары",
                          "جميع المنتجات",
                        )}
                      </a>
                    )}
                    {footerLinks(ids)}
                  </details>
                </div>
              );
            })}
            <div>
              <strong>{name(12)}</strong>
              <p>{city}</p>
              {footerLinks([12, 14, 11])}
            </div>
          </div>
          <div className="legal">
            <span>© {new Date().getFullYear()} ERKA</span>
            {footerLinks([16, 17, 18, 19])}
          </div>
        </div>
      </footer>
    </>
  );
}
