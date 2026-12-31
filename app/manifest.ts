import type { MetadataRoute } from "next";

/** Nome e ícone usados quando alguém põe o site na tela inicial do celular. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Monatiza",
    short_name: "Monatiza",
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#000000",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
