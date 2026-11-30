import type { Metadata } from "next";
import { Bricolage_Grotesque, Newsreader } from "next/font/google";
import "./globals.css";

const titulo = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--f-titulo",
  display: "swap",
});
const texto = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--f-texto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gaita e Assado | Rodízio gaúcho de fogo de chão",
  description:
    "Costela e carnes assadas na brasa, com corte à mesa. Reserve sua mesa online no Gaita e Assado.",
  openGraph: {
    title: "Gaita e Assado",
    description: "Rodízio gaúcho de fogo de chão. Reserve sua mesa online.",
    images: ["/images/gaucho-costela.webp"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
