import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    server: "src/server.ts",
    seed: "src/seed/seed.ts",
  },
  format: ["esm"],
  target: "node20",
  platform: "node",
  outDir: "dist",
  sourcemap: true,
  bundle: true,
  clean: true,
});
