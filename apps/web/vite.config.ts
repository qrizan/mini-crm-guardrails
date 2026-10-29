import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Keeps the SPA and the API on one origin in dev (ADR-0004), so
      // the session cookie never has to cross an origin. 3000 is the
      // API's default port (apps/api's PORT); update this if that
      // default ever changes.
      "/api": {
        target: "http://127.0.0.1:3000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  test: {
    // Temporary: no tests exist yet. Remove when the first test lands.
    passWithNoTests: true,
  },
});
