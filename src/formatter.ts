import type { Options, Plugin } from "prettier";
import * as prettier from "prettier/standalone";
import * as babelPlugin from "prettier/plugins/babel";
import * as estreePlugin from "prettier/plugins/estree";
import * as htmlPlugin from "prettier/plugins/html";
import * as postcssPlugin from "prettier/plugins/postcss";

import type { EditorFormattingConfig, UnminifyConfig } from "./config";
import { formatWithDprint } from "./dprintFormatter";
import type { LanguageConfig } from "./languages";
import { getXmlPlugin } from "./xmlPlugin";

export interface FormatSourceInput {
  readonly source: string;
  readonly languageConfig: LanguageConfig;
  readonly unminifyConfig: Pick<UnminifyConfig, "formatterBackend" | "printWidth">;
  readonly editorConfig: EditorFormattingConfig;
  readonly filePath?: string;
}

export type FormatSource = (input: FormatSourceInput) => Promise<string>;

const PRETTIER_PLUGINS: Plugin[] = [babelPlugin, estreePlugin, htmlPlugin, postcssPlugin];

export const formatSource: FormatSource = async (input) => {
  if (input.unminifyConfig.formatterBackend === "dprint") {
    return formatWithDprint(input);
  }

  if (input.unminifyConfig.formatterBackend === "prettierFallback") {
    try {
      return formatWithDprint(input);
    } catch {
      return formatWithPrettier(input);
    }
  }

  return formatWithPrettier(input);
};

async function formatWithPrettier({ source, languageConfig, unminifyConfig, editorConfig }: FormatSourceInput): Promise<string> {
  const options: Options = {
    parser: languageConfig.parser,
    plugins: PRETTIER_PLUGINS,
    printWidth: unminifyConfig.printWidth,
    tabWidth: editorConfig.tabWidth,
    useTabs: editorConfig.useTabs,
    semi: true,
    singleQuote: false,
    trailingComma: "es5",
    bracketSpacing: true
  };

  if (languageConfig.parser === "xml") {
    options.plugins = [...PRETTIER_PLUGINS, await getXmlPlugin()];
    options.xmlWhitespaceSensitivity = "ignore";
  }

  return prettier.format(source, options);
}
