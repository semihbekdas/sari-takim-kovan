import { Agent } from "node:http";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Geliştirmede `/api` istekleri backend'e (uvicorn, 8000) yönlendirilir.
// Tarayıcı açısından frontend ve API aynı adreste olur: çerez ve CORS sorunu çıkmaz (ADR-007).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        // Bağlantıyı yanıtı okuduktan sonra Vite kapatır. Varsayılan ayarda yanıtı gönderen backend
        // kapatıyordu; Windows'ta yanıt okunmadan bağlantı kopabiliyordu (ECONNRESET, #103).
        agent: new Agent({ keepAlive: false }),
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    // `npm run test:coverage`: Kaynak kodun tamamı ölçülür (hiçbir dosya hariç tutulmaz).
    // lcov raporu SonarQube'a gönderilir; eşiklerin altına düşen kapsam CI'ı kırmızı yapar.
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      reporter: ["text", "lcov"],
      thresholds: { lines: 95, branches: 90, functions: 95, statements: 95 },
    },
  },
});
