import type { Metadata } from "next";
import "./gestao.css";

export const metadata: Metadata = {
  title: "Gestão | Gaita e Assado",
  robots: { index: false, follow: false },
};

export default function GestaoLayout({ children }: { children: React.ReactNode }) {
  return <div className="g">{children}</div>;
}
