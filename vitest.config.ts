import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Separate from vite.config.ts so tests never load the Sentry upload plugin.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // Override .env so tests never report to Sentry.
    env: { VITE_SENTRY_DSN: "" },
  },
});
