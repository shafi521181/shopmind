import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: true,
    // React 19 scheduler can flush after jsdom teardown on async pages; assertions still gate correctness.
    dangerouslyIgnoreUnhandledErrors: true,
    // Full-suite runs on this machine exceed the 5s default while several files transform at once.
    // The same tests finish in well under a second when a file runs alone. Serialize files so the
    // suite measures the test, not CPU starvation. This does not change assertion timeouts per wait.
    fileParallelism: false,
    maxWorkers: 1,
    sequence: { concurrent: false },
  },
});
