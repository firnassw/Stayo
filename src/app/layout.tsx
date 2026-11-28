import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stayo — Penginapan Kayu Jati Yogyakarta",
  description:
    "Sistem informasi pemesanan dan pengelolaan 7 kamar penginapan Stayo dekat Malioboro dan Stasiun Lempuyangan, Yogyakarta.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#FBF7EF] text-[#111111]">
        {children}
      </body>
    </html>
  );
}
