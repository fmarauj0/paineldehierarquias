import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Nitro's `rollup:before` hook is not part of the narrow `nitro` option type
// exposed by the config wrapper, so the hook object is declared on its own and
// asserted at the boundary. The server bundle is intentionally emitted as a
// single chunk so CJS interop helpers cannot be split into cyclic SSR chunks
// that break startup in the Worker.
const singleChunkNitro = {
  hooks: {
    "rollup:before"(_nitro: unknown, config: { output?: { codeSplitting?: boolean } } | undefined) {
      if (config?.output) config.output.codeSplitting = false;
    },
  },
};

export default defineConfig({
  tanstackStart: { server: { entry: "server" } },
  nitro: singleChunkNitro as { preset?: string },
});
