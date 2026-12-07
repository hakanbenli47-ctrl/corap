import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Futbol Fetih Çarkı 2026/27",
  description:
    "Çarkı çevir, rakibini seç, maçı simüle et, haritayı fethet. 2026/27 sezonu güncel kadrolarla futbol fetih oyunu.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#08111e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
