// apps/api Lambda paketleri: esbuild ile tek dosyalık ESM bundle (Node.js 22, ARM64).
import { build } from "esbuild";

const entryPoints = {
  api: "src/handlers/api.ts",
  "seed-foods": "src/scripts/seed-foods.ts",
  "dev-server": "src/scripts/dev-server.ts",
};

await build({
  entryPoints,
  outdir: "dist",
  entryNames: "[name]/index",
  outExtension: { ".js": ".mjs" },
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  minify: true,
  sourcemap: true,
  legalComments: "none",
  // Bazı CJS bağımlılıkları için ESM içinde require/__dirname köprüsü.
  banner: {
    js: [
      "import { createRequire as __nfCreateRequire } from 'node:module';",
      "import { fileURLToPath as __nfFileURLToPath } from 'node:url';",
      "import { dirname as __nfDirname } from 'node:path';",
      "const require = __nfCreateRequire(import.meta.url);",
      "const __filename = __nfFileURLToPath(import.meta.url);",
      "const __dirname = __nfDirname(__filename);",
    ].join("\n"),
  },
  logLevel: "info",
});
