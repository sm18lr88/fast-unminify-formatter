import { maxFileSizeBytes, type EditorFormattingConfig, type UnminifyConfig } from "./config";
import type { FormatSource } from "./formatter";
import { getLanguageConfig, type LanguageConfig } from "./languages";
import type { Logger } from "./logging";

export interface DocumentSnapshot {
  readonly uri: {
    readonly scheme: string;
    readonly fsPath: string;
    toString(): string;
  };
  readonly languageId: string;
  getText(): string;
}

export interface FormatDocumentContext {
  readonly unminifyConfig: UnminifyConfig;
  readonly editorConfig: EditorFormattingConfig;
  readonly formatSource: FormatSource;
  readonly logger: Logger;
}

export type EditDecision =
  | { readonly kind: "replace"; readonly formatted: string; readonly languageConfig: LanguageConfig }
  | { readonly kind: "skip"; readonly reason: EditSkipReason };

export type EditSkipReason =
  | "empty"
  | "unsupported-scheme"
  | "unsupported-language"
  | "oversized"
  | "unchanged"
  | "format-error";

export async function decideDocumentEdit(document: DocumentSnapshot, context: FormatDocumentContext): Promise<EditDecision> {
  const source = document.getText();
  const documentLabel = document.uri.toString();

  if (source.trim().length === 0) {
    return { kind: "skip", reason: "empty" };
  }

  if (!context.unminifyConfig.supportedUriSchemes.includes(document.uri.scheme.toLowerCase())) {
    context.logger.info(`Skipped ${documentLabel}: unsupported URI scheme '${document.uri.scheme}'.`);
    return { kind: "skip", reason: "unsupported-scheme" };
  }

  const languageConfig = getLanguageConfig({ languageId: document.languageId, fsPath: document.uri.fsPath });
  if (!languageConfig) {
    context.logger.info(`Skipped ${documentLabel}: unsupported language '${document.languageId}'.`);
    return { kind: "skip", reason: "unsupported-language" };
  }

  if (Buffer.byteLength(source, "utf8") > maxFileSizeBytes(context.unminifyConfig)) {
    context.logger.info(`Skipped ${documentLabel}: file is larger than ${context.unminifyConfig.maxFileSizeKb} KB.`);
    return { kind: "skip", reason: "oversized" };
  }

  let formatted: string;
  try {
    const startedAt = performance.now();
    formatted = await context.formatSource({
      source,
      languageConfig,
      unminifyConfig: context.unminifyConfig,
      editorConfig: context.editorConfig,
      filePath: document.uri.fsPath
    });
    if (context.unminifyConfig.logFormatTimings) {
      const elapsedMs = Math.round(performance.now() - startedAt);
      context.logger.info(`Formatted ${documentLabel} with ${context.unminifyConfig.formatterBackend} in ${elapsedMs} ms.`);
    }
  } catch (error) {
    context.logger.warn(`Could not format ${documentLabel}; leaving document unchanged.`, error);
    return { kind: "skip", reason: "format-error" };
  }

  if (formatted === source) {
    return { kind: "skip", reason: "unchanged" };
  }

  return { kind: "replace", formatted, languageConfig };
}
