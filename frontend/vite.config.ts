import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "EduAble AI · Ruang Belajar Inklusif",
        short_name: "EduAble AI",
        lang: "id",
        start_url: "/",
        display: "standalone",
        theme_color: "#452b60",
        background_color: "#fcfaf6",
        icons: [192, 512].map((n) => ({
          src: "/icon-" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      workbox: {
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ["**/*.{html,js,css,png,svg,woff2,webp,wav,mp3}", "narasi-lokal/espeak-ng.data"],
        globIgnores: ["engine/**", "**/node_modules/**"],
        navigateFallbackDenylist: [/^\/api\//, /^\/commit\.txt(?:\?|$)/],
        maximumFileSizeToCacheInBytes: 3000000,
      },
    }),
  ],
  server: { proxy: { "/api": "http://127.0.0.1:8015" } },
});
