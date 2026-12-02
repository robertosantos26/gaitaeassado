import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/gestao",
    name: "Gestão · Gaita e Assado",
    short_name: "Gaita Gestão",
    description: "Gestão de reservas do Gaita e Assado",
    start_url: "/gestao",
    scope: "/",
    display: "standalone",
    background_color: "#f4f3f1",
    theme_color: "#1c1814",
    icons: [{ src: "/images/logo.jpg", sizes: "192x192", type: "image/jpeg" }],
  };
}

