"use client";
import { useCategories } from "./catalogue";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Menu, Search, X, ChevronDown } from "lucide-react";
import { groups, locale, Lang, productUrls } from "./model";
import LanguageMenu from "./language-menu";
import Directory from "./directory";
export function Navigation({
  l,
  id,
  names,
}: {
  l: Lang;
  id: number;
  names: string[];
}) {
  const cats = useCategories();
  const { t, url, name } = locale(l);
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, set] = useState("");
  const search = t("Ara", "Search", "Поиск", "بحث"),
    menu = t("Menü", "Menu", "Меню", "القائمة");
  const sections: { title: string; page: number; children?: number[] }[] = [
    { title: t("Anasayfa", "Home", "Главная", "الرئيسية"), page: 0 },
    { title: t("Hakkımızda", "About us", "О нас", "من نحن"), page: 1 },
    { title: t("Ürünler", "Products", "Товары", "المنتجات"), page: -1 },
    { title: name(6), page: 6 },
    { title: name(5), page: 5, children: [5] },
    {
      title: t("Ticaret", "Trade", "Торговля", "التجارة"),
      page: 7,
      children: [7, 8, 9, 10],
    },
    {
      title: t("Kurumsal", "Company", "Компания", "الشركة"),
      page: 2,
      children: [2, 3, 4, 11],
    },
    { title: name(12), page: 12 },
  ];
  const direct = (page: number, title: string) => (
    <a
      key={title}
      href={page === -1 ? productUrls[l] : url(page)}
      aria-current={id === page ? "page" : undefined}
    >
      {title}
    </a>
  );
  function show(s: string) {
    set(s);
    dialog.current?.showModal();
  }
  useEffect(() => {
    if (mode === search) dialog.current?.querySelector("input")?.focus();
  }, [mode, search]);
  const list = (ids: number[]) =>
    ids.map((i) => (
      <a key={i} href={url(i)}>
        {i >= 21 ? cats[i - 21].name[l] : name(i)}
      </a>
    ));
  const quote = (
    <a className="btn" href={url(13)}>
      {name(13)}
      <ArrowRight />
    </a>
  );
  return (
    <header>
      <div className="wrap bar">
        <a href={url(0)}>
          <img
            className="logo"
            width="144"
            height="46"
            src="/logo.png"
            alt="ERKA"
          />
        </a>
        <nav aria-label={menu}>
          {sections.map(({ title, page, children }) =>
            children ? (
              <button key={title} onClick={() => show(title)}>
                {title}
                <ChevronDown size={15} />
              </button>
            ) : (
              direct(page, title)
            ),
          )}
        </nav>
        <div className="tools">
          <button
            className="wide"
            aria-label={search}
            onClick={() => show(search)}
          >
            <Search />
          </button>
          <LanguageMenu l={l} id={id} />
          <div className="wide">{quote}</div>
          <button className="hamb" aria-label={menu} onClick={() => show(menu)}>
            <Menu />
          </button>
        </div>
      </div>
      <dialog
        ref={dialog}
        aria-label={mode}
        onClose={() => set("")}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="panel">
          <div className="between">
            <h2>{mode}</h2>
            <button
              aria-label={t("Kapat", "Close", "Закрыть", "إغلاق")}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {mode === menu ? (
            <>
              {sections.map(({ title, page, children }) =>
                children ? (
                  <details key={title}>
                    <summary>{title}</summary>
                    {list(children)}
                    {page === 5 &&
                      groups.map((labels, j) => (
                        <a href={url(5) + "?group=" + j} key={labels[0]}>
                          {labels[l]}
                        </a>
                      ))}
                  </details>
                ) : (
                  direct(page, title)
                ),
              )}
              <button onClick={() => show(search)}>
                <Search />
                {search}
              </button>
              {quote}
            </>
          ) : mode === search ? (
            <Directory names={names} l={l} kind="all" />
          ) : mode === name(5) ? (
            <>
              {list([5])}
              <div className="mega">
                {groups.map((g, j) => (
                  <div key={j}>
                    <strong>{g[l]}</strong>
                    {list(cats.filter((c) => c.g === j).map((c) => c.id))}
                  </div>
                ))}
              </div>
            </>
          ) : (
            list(sections.find((a) => a.title === mode)?.children || [])
          )}
        </div>
      </dialog>
    </header>
  );
}
