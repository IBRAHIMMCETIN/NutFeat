import { defineConfig } from "vitest/config";

// Kök Vitest yapılandırması: her workspace kendi vitest.config.ts dosyasıyla bir "project" olarak çalışır.
export default defineConfig({
  test: {
    projects: ["packages/*/vitest.config.ts", "apps/*/vitest.config.{ts,mts}"],
  },
});
