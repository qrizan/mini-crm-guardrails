import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    // Temporary: no tests exist yet. Remove when the first test lands.
    passWithNoTests: true,
  },
});
