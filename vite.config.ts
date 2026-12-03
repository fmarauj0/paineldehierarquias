
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  nitro: {
    // Prevent CJS interop helpers from being split into cyclic SSR chunks in the Worker.
    // The server bundle is intentionally emitted as a single chunk for reliable startup.
    hooks: {
      "rollup:before"(_nitro, config) {
        if (config?.output) {
          config.output.codeSplitting = false;
        }
      },
    },
  },
});
