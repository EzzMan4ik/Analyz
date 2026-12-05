import { Unbounded, Manrope } from "next/font/google";
import "./globals.css";
import "./report.css";
import Sprite from "@/components/sprite";
import SiteHeader from "@/components/site-header";
import AuthProvider from "@/components/auth-provider";
import SiteFooter from "@/components/site-footer";

// Next.js скачивает шрифты при сборке и раздаёт их с нашего же домена (CSP: font-src 'self')
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin", "cyrillic"] });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin", "cyrillic"] });

export const metadata = {
  title: { default: "GamerAnalyzer", template: "%s · GamerAnalyzer" },
  description: "Разбор матчей Dota 2 и CS 2: ошибки с минутами, сильные стороны и план тренировок.",
};

export const viewport = { themeColor: "#06050c" };

export default function RootLayout({ children }) {
  return (
    <html lang="ru" className={`${unbounded.variable} ${manrope.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <Sprite />
        <AuthProvider>
          <SiteHeader />
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10">{children}</main>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
