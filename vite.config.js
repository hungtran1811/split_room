import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: false,
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "functions/**",
    ],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/@?firebase\/functions\//.test(id)) return "firebase-functions";
          if (/node_modules\/@?firebase\//.test(id)) return "firebase";
          if (id.includes("node_modules/react")) return "react";
        },
      },
    },
  },
});
