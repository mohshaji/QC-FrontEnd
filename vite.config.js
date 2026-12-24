import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  server: {
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "prompt",
      includeManifestIcons: false,
      manifest: {
        name: "eQMS",
        short_name: "eQMS",
        description: "Warehouse quality control inspection app",
        theme_color: "#FFF8E0",
        background_color: "#FFF8E0",
        display: "standalone",
        scope: "/",
        start_url: "/",
        icons: [
          { src: "/192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff,woff2,webmanifest}"],
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api(?:\/|$)/],
      },
    }),
  ],
});
