export interface WorkspaceConfigurationLike {
  get<T>(section: string, defaultValue: T): T;
}

export interface ConfigurationProviderLike {
  getConfiguration(section: "unminify" | "editor", scope?: unknown): WorkspaceConfigurationLike;
}

export interface UnminifyConfig {
  readonly autoUnminifyOnSave: boolean;
  readonly formatterBackend: FormatterBackend;
  readonly printWidth: number;
  readonly maxFileSizeKb: number;
  readonly supportedUriSchemes: readonly string[];
  readonly logFormatTimings: boolean;
}

export type FormatterBackend = "dprint" | "prettier" | "prettierFallback";

export interface EditorFormattingConfig {
  readonly tabWidth: number;
  readonly useTabs: boolean;
}

export const DEFAULT_UNMINIFY_CONFIG: UnminifyConfig = {
  autoUnminifyOnSave: true,
  formatterBackend: "dprint",
  printWidth: 120,
  maxFileSizeKb: 1024,
  supportedUriSchemes: ["file", "untitled"],
  logFormatTimings: false
};

export const DEFAULT_EDITOR_FORMATTING_CONFIG: EditorFormattingConfig = {
  tabWidth: 4,
  useTabs: false
};

export function getUnminifyConfig(provider: ConfigurationProviderLike, scope?: unknown): UnminifyConfig {
  const config = provider.getConfiguration("unminify", scope);
  return {
    autoUnminifyOnSave: config.get("autoUnminifyOnSave", DEFAULT_UNMINIFY_CONFIG.autoUnminifyOnSave),
    formatterBackend: normalizeFormatterBackend(config.get("formatterBackend", DEFAULT_UNMINIFY_CONFIG.formatterBackend)),
    printWidth: normalizePositiveNumber(config.get("printWidth", DEFAULT_UNMINIFY_CONFIG.printWidth), DEFAULT_UNMINIFY_CONFIG.printWidth),
    maxFileSizeKb: normalizePositiveNumber(
      config.get("maxFileSizeKb", DEFAULT_UNMINIFY_CONFIG.maxFileSizeKb),
      DEFAULT_UNMINIFY_CONFIG.maxFileSizeKb
    ),
    supportedUriSchemes: normalizeSupportedUriSchemes(
      config.get("supportedUriSchemes", [...DEFAULT_UNMINIFY_CONFIG.supportedUriSchemes])
    ),
    logFormatTimings: config.get("logFormatTimings", DEFAULT_UNMINIFY_CONFIG.logFormatTimings)
  };
}

export function getEditorFormattingConfig(provider: ConfigurationProviderLike, scope?: unknown): EditorFormattingConfig {
  const config = provider.getConfiguration("editor", scope);
  return {
    tabWidth: normalizeTabSize(config.get("tabSize", DEFAULT_EDITOR_FORMATTING_CONFIG.tabWidth)),
    useTabs: config.get("insertSpaces", !DEFAULT_EDITOR_FORMATTING_CONFIG.useTabs) === false
  };
}

export function isAutoUnminifyEnabled(provider: ConfigurationProviderLike, scope?: unknown): boolean {
  return getUnminifyConfig(provider, scope).autoUnminifyOnSave;
}

export function maxFileSizeBytes(config: Pick<UnminifyConfig, "maxFileSizeKb">): number {
  return config.maxFileSizeKb * 1024;
}

export function normalizeTabSize(tabSize: unknown): number {
  return normalizePositiveNumber(tabSize, DEFAULT_EDITOR_FORMATTING_CONFIG.tabWidth);
}

function normalizePositiveNumber(value: unknown, fallback: number): number {
  const numberValue = typeof value === "number" ? value : Number.parseInt(String(value), 10);
  return Number.isFinite(numberValue) && numberValue > 0 ? numberValue : fallback;
}

function normalizeSupportedUriSchemes(value: unknown): readonly string[] {
  if (!Array.isArray(value)) {
    return DEFAULT_UNMINIFY_CONFIG.supportedUriSchemes;
  }

  const schemes = value
    .filter((scheme): scheme is string => typeof scheme === "string")
    .map((scheme) => scheme.trim().toLowerCase())
    .filter((scheme) => scheme.length > 0);

  return schemes.length > 0 ? Array.from(new Set(schemes)) : DEFAULT_UNMINIFY_CONFIG.supportedUriSchemes;
}

function normalizeFormatterBackend(value: unknown): FormatterBackend {
  return value === "dprint" || value === "prettier" || value === "prettierFallback"
    ? value
    : DEFAULT_UNMINIFY_CONFIG.formatterBackend;
}
