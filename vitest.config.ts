import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    // The engine assembly tests must load transforms from the current checkout.
    fsModuleCache: false,
    // Level and model tests do synchronous work and compete for CPU across workers.
    maxWorkers: 2,
  },
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
});
