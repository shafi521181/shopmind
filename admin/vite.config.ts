import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5174,
    strictPort: true,
    proxy: process.env.VITE_DEV_API_PROXY
      ? {
          "/sanctum": { target: process.env.VITE_DEV_API_PROXY, changeOrigin: false },
          "/api": { target: process.env.VITE_DEV_API_PROXY, changeOrigin: false },
        }
      : undefined,
  },
  preview: {
    host: "127.0.0.1",
    port: 4174,
    strictPort: true,
  },
});
