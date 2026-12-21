import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "../style.css";
import "./admin.css";
export const metadata = {
  title: "ERKA • Yönetim",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
