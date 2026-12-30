import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SSUP — Sudan Independence Day Celebration & General Assembly 2027",
  description:
    "Official event registration, interactive auditorium seat reservation, digital QR ticket, and check-in system for the Sudanese Students Union in Pakistan and its Associations (SSUP).",
  icons: {
    icon: "/assets/ssup-logo.png",
    apple: "/assets/ssup-logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B2240",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${inter.variable} ${playfair.variable} ${ibmArabic.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans bg-ivory text-navy antialiased min-h-screen flex flex-col">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
