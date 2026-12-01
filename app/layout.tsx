import type { Metadata } from "next";
import { Montserrat, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const titulo = Montserrat({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--f-titulo",
  display: "swap",
});
const texto = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--f-texto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Experiência Gaúcha | Gaita e Assado",
  description:
    "Uma experiência gaúcha com fogo de chão, rodízio e música tradicional ao vivo. Sábados, domingos e feriados a partir das 11:30h, em Bento Gonçalves.",
  icons: { icon: "/images/logo.jpg", shortcut: "/images/logo.jpg", apple: "/images/logo.jpg" },
  openGraph: {
    title: "Experiência Gaúcha | Gaita e Assado",
    description: "Experiência gaúcha, fogo de chão e música tradicional ao vivo em Bento Gonçalves.",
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

