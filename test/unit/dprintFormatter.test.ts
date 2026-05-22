import { describe, expect, it } from "vitest";

import { DEFAULT_UNMINIFY_CONFIG, type EditorFormattingConfig } from "../../src/config";
import { formatWithDprint, resetDprintContextCache } from "../../src/dprintFormatter";
import { getLanguageConfig } from "../../src/languages";

const editorConfig: EditorFormattingConfig = { tabWidth: 2, useTabs: false };

function language(languageId: string, fsPath: string) {
  const languageConfig = getLanguageConfig({ languageId, fsPath });
  if (!languageConfig) {
    throw new Error(`missing language config for ${fsPath}`);
  }
  return languageConfig;
}

describe("dprintFormatter", () => {
  it("formats every supported language through embedded WASM plugins", () => {
    resetDprintContextCache();

    expect(formatWithDprint({
      source: "function x(){return{a:1}}",
      languageConfig: language("javascript", "sample.js"),
      unminifyConfig: DEFAULT_UNMINIFY_CONFIG,
      editorConfig,
      filePath: "sample.js"
    })).toContain("function x() {");

    expect(formatWithDprint({
      source: "body{color:red}",
      languageConfig: language("css", "sample.css"),
      unminifyConfig: DEFAULT_UNMINIFY_CONFIG,
      editorConfig,
      filePath: "sample.css"
    })).toContain("body {");

    expect(formatWithDprint({
      source: "{\"a\":1}",
      languageConfig: language("json", "sample.json"),
      unminifyConfig: DEFAULT_UNMINIFY_CONFIG,
      editorConfig,
      filePath: "sample.json"
    })).toContain('"a": 1');

    expect(formatWithDprint({
      source: "<main><h1>Hello</h1><p>World</p></main>",
      languageConfig: language("html", "sample.html"),
      unminifyConfig: DEFAULT_UNMINIFY_CONFIG,
      editorConfig,
      filePath: "sample.html"
    })).toContain("<main>");

    expect(formatWithDprint({
      source: "<root><child id=\"1\">value</child><child id=\"2\">value</child></root>",
      languageConfig: language("xml", "sample.xml"),
      unminifyConfig: DEFAULT_UNMINIFY_CONFIG,
      editorConfig,
      filePath: "sample.xml"
    })).toContain('<child id="1">value</child>');
  });

  it("falls back to synthetic file names when needed", () => {
    expect(formatWithDprint({
      source: "function x(){return 1}",
      languageConfig: language("javascript", "sample.js"),
      unminifyConfig: DEFAULT_UNMINIFY_CONFIG,
      editorConfig,
      filePath: "sample.unknown"
    })).toContain("function x()");
  });
});
