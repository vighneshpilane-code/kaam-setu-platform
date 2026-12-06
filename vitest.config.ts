import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    globals: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      reportsDirectory: "./coverage",
      include: ["src/lib/**", "src/app/api/**", "src/actions/**"],
      exclude: [
        "src/**/*.test.ts",
        "src/lib/supabase/**",
        "src/lib/workers/image-processor.worker.ts",
        "src/lib/web/**",
        "src/lib/demo/seed*.ts",
        "src/lib/types.ts",
      ],
    },
  },
  esbuild: {
    jsx: "automatic",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
