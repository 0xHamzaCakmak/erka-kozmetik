import { codes, languageIndex } from "../../languages";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "../style.css";
import "../products.css";
import "../about.css";
import "../languages.css";
import { NextIntlClientProvider } from "../../intl";
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const lang = codes[languageIndex(locale) ?? 1];
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <body>
        <NextIntlClientProvider
          locale={lang}
          messages={{}}
          timeZone="Europe/Istanbul"
        >
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
