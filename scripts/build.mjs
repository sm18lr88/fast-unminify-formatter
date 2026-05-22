import esbuild from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";

const requireFromHere = createRequire(import.meta.url);

await fs.rm("dist", { force: true, recursive: true });
await fs.mkdir("dist/plugins", { recursive: true });

await esbuild.build({
  entryPoints: ["src/extension.ts"],
  bundle: true,
  external: ["vscode"],
  define: {
    "import.meta.url": "import_meta_url"
  },
  banner: {
    js: "const import_meta_url = require('url').pathToFileURL(__filename).href;"
  },
  format: "cjs",
  platform: "node",
  target: "node20",
  outfile: "dist/extension.js",
  sourcemap: false,
  sourcesContent: false,
  logLevel: "info"
});

await Promise.all([
  copyPlugin("@dprint/typescript/plugin.wasm", "typescript.wasm"),
  copyPlugin("@dprint/json/plugin.wasm", "json.wasm"),
  copyPlugin("dprint-plugin-malva/plugin.wasm", "malva.wasm"),
  copyPlugin("dprint-plugin-markup/plugin.wasm", "markup.wasm")
]);

async function copyPlugin(packageSpecifier, fileName) {
  await fs.copyFile(requireFromHere.resolve(packageSpecifier), path.join("dist", "plugins", fileName));
}
