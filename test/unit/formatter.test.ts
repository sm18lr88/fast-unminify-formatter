import { describe, expect, it } from "vitest";

import { DEFAULT_UNMINIFY_CONFIG, type EditorFormattingConfig } from "../../src/config";
import { formatSource } from "../../src/formatter";
import { getLanguageConfig } from "../../src/languages";

const editorConfig: EditorFormattingConfig = { tabWidth: 2, useTabs: false };

async function format(languageId: string, fsPath: string, source: string): Promise<string> {
  const languageConfig = getLanguageConfig({ languageId, fsPath });
  if (!languageConfig) {
    throw new Error(`missing language config for ${fsPath}`);
  }

  return formatSource({
    source,
    languageConfig,
    unminifyConfig: DEFAULT_UNMINIFY_CONFIG,
    editorConfig
  });
}

describe("formatter", () => {
  it("formats JavaScript, CSS, HTML, XML, and JSON", async () => {
    await expect(format("javascript", "sample.js", "function x(){return{a:1}}"))
      .resolves.toContain("function x() {");
    await expect(format("css", "sample.css", "body{color:red;background:white}"))
      .resolves.toContain("body {\n  color: red;");
    await expect(format("html", "sample.html", "<main><h1>Hello</h1><p>World</p></main>"))
      .resolves.toContain("<main>");
    await expect(format("xml", "sample.xml", "<root><child id=\"1\">value</child></root>"))
      .resolves.toContain("<child id=\"1\">value</child>");
    await expect(format("json", "sample.json", "{\"a\":1,\"b\":true}"))
      .resolves.toContain('"a": 1');
  });

  it("uses editor indentation options", async () => {
    const languageConfig = getLanguageConfig({ languageId: "json", fsPath: "sample.json" });
    const formatted = await formatSource({
      source: "{\"nested\":{\"value\":1}}",
      languageConfig: languageConfig!,
      unminifyConfig: { ...DEFAULT_UNMINIFY_CONFIG, printWidth: 10 },
      editorConfig: { tabWidth: 1, useTabs: true }
    });

    expect(formatted).toContain('\n\t"nested"');
  });

  it("uses the Prettier backend when configured", async () => {
    const languageConfig = getLanguageConfig({ languageId: "javascript", fsPath: "sample.js" });
    const formatted = await formatSource({
      source: "function x(){return{a:1}}",
      languageConfig: languageConfig!,
      unminifyConfig: { ...DEFAULT_UNMINIFY_CONFIG, formatterBackend: "prettier" },
      editorConfig
    });

    expect(formatted).toContain("function x() {");
  });

  it("falls back to Prettier when dprint cannot format in fallback mode", async () => {
    const languageConfig = getLanguageConfig({ languageId: "javascript", fsPath: "sample.js" });
    const formatted = await formatSource({
      source: "function x(){return{a:1}}",
      languageConfig: languageConfig!,
      unminifyConfig: { ...DEFAULT_UNMINIFY_CONFIG, formatterBackend: "prettierFallback" },
      editorConfig,
      filePath: "sample.unknown"
    });

    expect(formatted).toContain("function x() {");
  });

  it("rejects invalid syntax without producing fallback text", async () => {
    await expect(format("javascript", "bad.js", "function {"))
      .rejects.toThrow();
  });
});
