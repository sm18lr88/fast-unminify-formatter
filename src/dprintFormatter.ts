import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

import { createContext, type FormatterContext } from "@dprint/formatter";

import type { EditorFormattingConfig, UnminifyConfig } from "./config";
import type { LanguageConfig } from "./languages";

interface DprintContextCacheKey {
  readonly printWidth: number;
  readonly tabWidth: number;
  readonly useTabs: boolean;
}

export interface DprintFormatInput {
  readonly source: string;
  readonly languageConfig: LanguageConfig;
  readonly unminifyConfig: Pick<UnminifyConfig, "printWidth">;
  readonly editorConfig: EditorFormattingConfig;
  readonly filePath?: string;
}

const requireFromHere = createRequire(__filename);

let cachedContext: FormatterContext | undefined;
let cachedContextKey: string | undefined;

export function formatWithDprint(input: DprintFormatInput): string {
  const context = getDprintContext({
    printWidth: input.unminifyConfig.printWidth,
    tabWidth: input.editorConfig.tabWidth,
    useTabs: input.editorConfig.useTabs
  });

  return context.formatText({
    filePath: getDprintFilePath(input.languageConfig, input.filePath),
    fileText: input.source
  });
}

export function resetDprintContextCache(): void {
  cachedContext = undefined;
  cachedContextKey = undefined;
}

function getDprintContext(key: DprintContextCacheKey): FormatterContext {
  const serializedKey = JSON.stringify(key);
  if (cachedContext && cachedContextKey === serializedKey) {
    return cachedContext;
  }

  const context = createContext({
    lineWidth: key.printWidth,
    indentWidth: key.tabWidth,
    useTabs: key.useTabs
  });

  context.addPlugin(readPlugin("typescript.wasm", "@dprint/typescript/plugin.wasm"), {
    semiColons: "always"
  });
  context.addPlugin(readPlugin("json.wasm", "@dprint/json/plugin.wasm"));
  context.addPlugin(readPlugin("malva.wasm", "dprint-plugin-malva/plugin.wasm"));
  context.addPlugin(readPlugin("markup.wasm", "dprint-plugin-markup/plugin.wasm"));

  cachedContext = context;
  cachedContextKey = serializedKey;
  return context;
}

function readPlugin(distFileName: string, packageSpecifier: string): Buffer {
  const bundledPath = path.join(__dirname, "plugins", distFileName);
  if (fs.existsSync(bundledPath)) {
    return fs.readFileSync(bundledPath);
  }

  return fs.readFileSync(requireFromHere.resolve(packageSpecifier));
}

function getDprintFilePath(languageConfig: LanguageConfig, filePath: string | undefined): string {
  if (filePath && languageConfig.extensions.some((extension) => filePath.toLowerCase().endsWith(extension))) {
    return filePath;
  }

  return `unminify${languageConfig.extensions[0]}`;
}
