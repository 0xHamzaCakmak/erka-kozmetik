"use client";
import { useLocale } from "next-intl";
import { languageIndex } from "../../languages";
import { locale } from "../../model";
import LanguageMenu from "../../language-menu";
export default function Missing() {
  const l = languageIndex(useLocale()) ?? 1;
  const { name, url } = locale(l);
  return (
    <main className="wrap section">
      <div className="between">
        <strong>ERKA / 404</strong>
        <LanguageMenu l={l} id={20} />
      </div>
      <h1>{name(20)}</h1>
      <a className="btn" href={url(0)}>
        {name(0)}
      </a>
    </main>
  );
}
