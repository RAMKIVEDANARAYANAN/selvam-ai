import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: { target: "es2022" },
  server: {
    // The design system (components/, tokens.css, fonts/) lives one level up.
    fs: { allow: [".."], deny: [".env", ".env.*"] },
    proxy: { "/api": "http://127.0.0.1:8137", "/samples": "http://127.0.0.1:8137" },
  },
});
