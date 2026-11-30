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
  title: "Gaita e Assado | Rodízio gaúcho de fogo de chão",
  description:
    "Costela e carnes assadas na brasa, com corte à mesa. Faça sua reserva online no Gaita e Assado.",
  icons: { icon: "/images/logo.jpg", shortcut: "/images/logo.jpg", apple: "/images/logo.jpg" },
  openGraph: {
    title: "Gaita e Assado",
    description: "Rodízio gaúcho de fogo de chão. Faça sua reserva online.",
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

