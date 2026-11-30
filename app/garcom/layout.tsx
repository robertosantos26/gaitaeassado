import type { Metadata } from "next";
import "../gestao/gestao.css";

export const metadata: Metadata = {
  title: "Garçons | Gaita e Assado",
  robots: { index: false, follow: false },
};

export default function GarcomLayout({ children }: { children: React.ReactNode }) {
  return <div className="g g-garcom-root">{children}</div>;
}

