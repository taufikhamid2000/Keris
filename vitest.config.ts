import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    // The engine assembly tests must load transforms from the current checkout.
    fsModuleCache: false,
  },
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
});
