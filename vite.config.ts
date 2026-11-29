import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  plugins: [
    preact(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Pilzwetter",
        short_name: "Pilzwetter",
        description: "Wann lohnt sich die Pilzsuche? Pilz-Index für die nächsten 14 Tage.",
        lang: "de",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#23402f",
        theme_color: "#23402f",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        globIgnores: ["data/**"],
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html",
        runtimeCaching: [
          {
            urlPattern: /\/data\/germany\.json$/,
            handler: "NetworkFirst",
            options: { cacheName: "deutschland", networkTimeoutSeconds: 8, expiration: { maxEntries: 2, maxAgeSeconds: 2 * 86400 } },
          },
          {
            urlPattern: /^https:\/\/api\.open-meteo\.com\//,
            handler: "NetworkFirst",
            options: { cacheName: "wetter", networkTimeoutSeconds: 8, expiration: { maxEntries: 30, maxAgeSeconds: 6 * 3600 } },
          },
        ],
      },
    }),
  ],
  test: { include: ["tests/**/*.test.ts"] },
} as any);
