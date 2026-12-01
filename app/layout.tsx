import type { Metadata } from "next";
import { Montserrat, Source_Sans_3, Young_Serif, Playfair_Display } from "next/font/google";
import "./globals.css";

const titulo = Montserrat({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--f-titulo",
  display: "swap",
});
// Títulos: Young Serif (serifada de traço quente). O "&" usa Playfair Display itálico.
const display = Young_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--f-display",
  display: "swap",
});
const ampersand = Playfair_Display({
  subsets: ["latin"],
  style: ["italic"],
  weight: ["700"],
  variable: "--f-e",
  display: "swap",
});
const texto = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--f-texto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gaita e Assado | Experiência Gaúcha",
  description:
    "Uma experiência gaúcha com fogo de chão, rodízio e música tradicional ao vivo. Sábados, domingos e feriados, das 11:30h às 15h, em Bento Gonçalves.",
  icons: { icon: "/images/logo.jpg", shortcut: "/images/logo.jpg", apple: "/images/logo.jpg" },
  openGraph: {
    title: "Gaita e Assado | Experiência Gaúcha",
    description: "Experiência gaúcha, fogo de chão e música tradicional ao vivo em Bento Gonçalves.",
    images: ["/images/gaucho-costela.webp"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable} ${display.variable} ${ampersand.variable}`}>
      <body>{children}</body>
    </html>
  );
}

