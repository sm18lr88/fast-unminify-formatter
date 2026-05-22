import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/unit/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/**/*.ts"],
      exclude: ["src/extension.ts"],
      thresholds: {
        lines: 86,
        statements: 86,
        functions: 86,
        branches: 86
      }
    }
  }
});
