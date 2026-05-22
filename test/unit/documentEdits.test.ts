import { describe, expect, it, vi } from "vitest";

import { DEFAULT_UNMINIFY_CONFIG, type EditorFormattingConfig, type UnminifyConfig } from "../../src/config";
import { decideDocumentEdit, type DocumentSnapshot } from "../../src/documentEdits";
import type { FormatSource } from "../../src/formatter";
import type { Logger } from "../../src/logging";

const editorConfig: EditorFormattingConfig = { tabWidth: 2, useTabs: false };

function document(source: string, overrides: Partial<DocumentSnapshot> = {}): DocumentSnapshot {
  return {
    languageId: "javascript",
    uri: {
      scheme: "file",
      fsPath: "C:/tmp/file.js",
      toString: () => "file:///C:/tmp/file.js"
    },
    getText: () => source,
    ...overrides
  };
}

function logger(): Logger & { infos: string[]; warnings: string[] } {
  const infos: string[] = [];
  const warnings: string[] = [];
  return {
    infos,
    warnings,
    info: (message) => infos.push(message),
    warn: (message, error) => warnings.push(`${message} ${String(error)}`)
  };
}

function config(overrides: Partial<UnminifyConfig> = {}): UnminifyConfig {
  return { ...DEFAULT_UNMINIFY_CONFIG, ...overrides };
}

async function decide(
  source: string,
  options: {
    document?: Partial<DocumentSnapshot>;
    unminifyConfig?: Partial<UnminifyConfig>;
    formatSource?: FormatSource;
    logger?: Logger;
  } = {}
) {
  return decideDocumentEdit(document(source, options.document), {
    unminifyConfig: config(options.unminifyConfig),
    editorConfig,
    formatSource: options.formatSource ?? (async ({ source: input }) => `${input}\n`),
    logger: options.logger ?? logger()
  });
}

describe("documentEdits", () => {
  it("skips empty documents", async () => {
    await expect(decide("   \n")).resolves.toEqual({ kind: "skip", reason: "empty" });
  });

  it("skips unsupported URI schemes", async () => {
    const testLogger = logger();
    await expect(
      decide("const x=1", {
        document: { uri: { scheme: "readonly", fsPath: "C:/tmp/file.js", toString: () => "readonly:///file.js" } },
        logger: testLogger
      })
    ).resolves.toEqual({ kind: "skip", reason: "unsupported-scheme" });
    expect(testLogger.infos[0]).toContain("unsupported URI scheme");
  });

  it("skips unsupported languages", async () => {
    await expect(
      decide("hello", { document: { languageId: "plaintext", uri: { scheme: "file", fsPath: "C:/tmp/file.txt", toString: () => "file:///file.txt" } } })
    ).resolves.toEqual({ kind: "skip", reason: "unsupported-language" });
  });

  it("skips oversized documents before formatting", async () => {
    const formatSource = vi.fn<FormatSource>(async () => "formatted");
    await expect(decide("x".repeat(2048), { unminifyConfig: { maxFileSizeKb: 1 }, formatSource }))
      .resolves.toEqual({ kind: "skip", reason: "oversized" });
    expect(formatSource).not.toHaveBeenCalled();
  });

  it("skips unchanged formatter output", async () => {
    await expect(decide("const x = 1;", { formatSource: async ({ source }) => source }))
      .resolves.toEqual({ kind: "skip", reason: "unchanged" });
  });

  it("returns a replace decision when formatted output changes", async () => {
    const result = await decide("const x=1", { formatSource: async () => "const x = 1;\n" });

    expect(result.kind).toBe("replace");
    if (result.kind === "replace") {
      expect(result.formatted).toBe("const x = 1;\n");
      expect(result.languageConfig.parser).toBe("babel");
    }
  });

  it("logs timing details when profiling is enabled", async () => {
    const testLogger = logger();
    await decide("const x=1", {
      logger: testLogger,
      unminifyConfig: { logFormatTimings: true },
      formatSource: async () => "const x = 1;\n"
    });

    expect(testLogger.infos.some((message) => message.includes("with dprint in"))).toBe(true);
  });

  it("logs formatter failures and leaves the document unchanged", async () => {
    const testLogger = logger();
    await expect(
      decide("function {", {
        logger: testLogger,
        formatSource: async () => {
          throw new Error("parse failed");
        }
      })
    ).resolves.toEqual({ kind: "skip", reason: "format-error" });
    expect(testLogger.warnings[0]).toContain("leaving document unchanged");
  });
});
