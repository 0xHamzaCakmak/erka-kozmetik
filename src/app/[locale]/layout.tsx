import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "../style.css";
import "../products.css";
import "../about.css";
import { NextIntlClientProvider } from "../../intl";
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <html lang={locale === "tr" ? "tr" : "en"}>
      <body>
        <NextIntlClientProvider
          locale={locale}
          messages={{}}
          timeZone="Europe/Istanbul"
        >
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
