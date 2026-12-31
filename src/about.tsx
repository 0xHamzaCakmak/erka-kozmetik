import {
  ArrowRight,
  Container,
  FileCheck2,
  PackageSearch,
  Truck,
} from "lucide-react";
import { locale, type Lang, cats } from "./model";

const services = [
  { icon: Truck, page: 9 },
  { icon: Container, page: 8 },
  { icon: PackageSearch, page: 13 },
  { icon: FileCheck2, page: 4 },
];

export default function About({
  l,
  rows,
  brands,
  products,
}: {
  l: Lang;
  rows: string[][];
  brands: number;
  products: number;
}) {
  const { t, url, name, products: catalogue } = locale(l);
  const copy = (i: number) => rows[i][l + 1];
  const stats = [
    ["2019", t("Kuruluş yılı", "Founded", "Год основания", "سنة التأسيس")],
    [brands, t("Marka", "Brands", "Бренды", "العلامات التجارية")],
    [
      products,
      t(
        "Katalog ürünü",
        "Catalogue products",
        "Товары в каталоге",
        "المنتجات في الكتالوج",
      ),
    ],
    [
      cats.length,
      t(
        "Ürün kategorisi",
        "Product categories",
        "Категории товаров",
        "فئات المنتجات",
      ),
    ],
  ];
  return (
    <div className="company-page">
      <section className="company-cover">
        <div className="wrap">
          <div className="company-tag">ERKA Kozmetik</div>
          <h1>{copy(0)}</h1>
          <p>{copy(1)}</p>
          <a href="#how-we-work" className="btn">
            {t(
              "Nasıl çalışıyoruz?",
              "How we work",
              "Как мы работаем",
              "آلية العمل",
            )}{" "}
            <ArrowRight />
          </a>
        </div>
      </section>
      <section
        aria-label={t(
          "Hizmetlerimiz",
          "Our services",
          "Наши услуги",
          "خدماتنا",
        )}
        className="wrap company-services"
      >
        {services.map(({ icon: Icon, page }, i) => (
          <a key={page} href={url(page)}>
            <div>
              <Icon size={30} />
              <span>0{i + 1}</span>
            </div>
            <h2>{copy(5 + i * 2)}</h2>
            <p>{copy(6 + i * 2)}</p>
            <span>
              {name(page)}
              <ArrowRight size={17} />
            </span>
          </a>
        ))}
      </section>
      <section className="light">
        <div className="wrap section company-story">
          <img
            src="/erka-warehouse.webp"
            width="1200"
            height="800"
            alt={t(
              "Paletli ürünlerin bulunduğu depo koridoru",
              "Warehouse aisle with palletised goods",
              "Проход между стеллажами с палетами на складе",
              "ممر بين رفوف البضائع المخزنة على منصات نقالة",
            )}
            loading="lazy"
          />
          <div>
            <div className="company-tag">
              {t(
                "Kurumsal profil",
                "Company profile",
                "О компании",
                "نبذة عن الشركة",
              )}
            </div>
            <h2>{copy(2)}</h2>
            <p>{copy(3)}</p>
            <p>{copy(4)}</p>
            <a href={url(3)} className="link">
              {name(3)} <ArrowRight />
            </a>
          </div>
        </div>
      </section>
      <section className="wrap section company-story company-values">
        <div>
          {[13, 15, 17].map((i) => (
            <div key={i}>
              <h2>{copy(i)}</h2>
              <p>{copy(i + 1)}</p>
            </div>
          ))}
          <a href={url(6)} className="link">
            {t(
              "Markaları inceleyin",
              "Explore brands",
              "Посмотреть бренды",
              "تصفّح العلامات التجارية",
            )}{" "}
            <ArrowRight />
          </a>
        </div>
        <img
          src="/erka-factory.webp"
          width="1200"
          height="800"
          alt={t(
            "Kişisel bakım ürünleri için otomatik dolum hattı",
            "Automated personal care bottling line",
            "Автоматическая линия розлива средств личной гигиены",
            "خط آلي لتعبئة منتجات العناية الشخصية",
          )}
          loading="lazy"
        />
      </section>
      <div className="company-numbers">
        <dl className="wrap">
          {stats.map(([count, label]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{count}</dd>
            </div>
          ))}
        </dl>
      </div>
      <section className="wrap section company-work" id="how-we-work">
        <div className="company-tag">
          {t(
            "Nasıl çalışıyoruz?",
            "How we work",
            "Как мы работаем",
            "آلية العمل",
          )}
        </div>
        <h2>{copy(19)}</h2>
        <ol>
          {[20, 22, 24, 26].map((i, j) => (
            <li key={i}>
              <span aria-hidden="true">0{j + 1}</span>
              <h3>{copy(i)}</h3>
              <p>{copy(i + 1)}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="company-cta light">
        <div className="wrap section">
          <h2>{copy(28)}</h2>
          <p>{copy(29)}</p>
          <div className="actions">
            <a className="btn" href={url(13)}>
              {name(13)}
              <ArrowRight />
            </a>
            <a className="btn outline" href={catalogue}>
              {t(
                "Ürünleri incele",
                "Explore products",
                "Перейти к товарам",
                "تصفّح المنتجات",
              )}
              <ArrowRight />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
