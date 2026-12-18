import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// /api is proxied to the FastAPI server so the session cookie is same-origin in dev and in `vite preview`.
// API_PORT lets several dev servers run side by side (each with its own API + database).
const api = { "/api": { target: `http://localhost:${process.env.API_PORT ?? 8000}`, changeOrigin: false } };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: api },
  preview: { port: 4173, proxy: api },
  build: { chunkSizeWarningLimit: 900 },
});
