import path from "node:path";

export type SupportedLanguageId = "javascript" | "javascriptreact" | "css" | "html" | "xml" | "json";

export interface LanguageConfig {
  readonly languageId: SupportedLanguageId;
  readonly parser: "babel" | "css" | "html" | "xml" | "json";
  readonly extensions: readonly string[];
}

export interface DocumentLanguageTarget {
  readonly languageId: string;
  readonly fsPath?: string;
}

export const LANGUAGE_CONFIGS: readonly LanguageConfig[] = [
  { languageId: "javascript", parser: "babel", extensions: [".js", ".mjs", ".cjs"] },
  { languageId: "javascriptreact", parser: "babel", extensions: [".jsx"] },
  { languageId: "css", parser: "css", extensions: [".css"] },
  { languageId: "html", parser: "html", extensions: [".html", ".htm"] },
  { languageId: "xml", parser: "xml", extensions: [".xml"] },
  { languageId: "json", parser: "json", extensions: [".json"] }
];

const CONFIGS_BY_LANGUAGE_ID = new Map<string, LanguageConfig>(
  LANGUAGE_CONFIGS.map((config) => [config.languageId, config])
);

export function getLanguageConfig(document: DocumentLanguageTarget): LanguageConfig | undefined {
  const languageMatch = CONFIGS_BY_LANGUAGE_ID.get(document.languageId);
  if (languageMatch) {
    return languageMatch;
  }

  if (!document.fsPath) {
    return undefined;
  }

  const extension = path.extname(document.fsPath).toLowerCase();
  return LANGUAGE_CONFIGS.find((config) => config.extensions.includes(extension));
}

export function isSupportedLanguage(document: DocumentLanguageTarget): boolean {
  return getLanguageConfig(document) !== undefined;
}
