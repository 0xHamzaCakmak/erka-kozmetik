"use client";
import { useLocale } from "next-intl";
export default function Missing() {
  const tr = useLocale() === "tr";
  return (
    <main className="wrap section">
      <strong>ERKA / 404</strong>
      <h1>
        {tr ? "Aradığınız sayfayı bulamadık" : "We couldn’t find that page"}
      </h1>
      <a className="btn" href={tr ? "/tr/" : "/en/"}>
        {tr ? "Ana sayfa" : "Home"}
      </a>
    </main>
  );
}
