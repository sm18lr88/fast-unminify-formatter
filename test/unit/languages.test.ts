import { describe, expect, it } from "vitest";

import { getLanguageConfig, isSupportedLanguage } from "../../src/languages";

describe("languages", () => {
  it.each([
    ["javascript", "file:///sample.unknown", "babel"],
    ["javascriptreact", "file:///sample.unknown", "babel"],
    ["css", "file:///sample.unknown", "css"],
    ["html", "file:///sample.unknown", "html"],
    ["xml", "file:///sample.unknown", "xml"],
    ["json", "file:///sample.unknown", "json"]
  ])("matches language id %s", (languageId, fsPath, parser) => {
    expect(getLanguageConfig({ languageId, fsPath })?.parser).toBe(parser);
  });

  it.each([
    ["plaintext", "C:/tmp/script.js", "babel"],
    ["plaintext", "C:/tmp/component.jsx", "babel"],
    ["plaintext", "C:/tmp/styles.css", "css"],
    ["plaintext", "C:/tmp/index.htm", "html"],
    ["plaintext", "C:/tmp/index.html", "html"],
    ["plaintext", "C:/tmp/feed.xml", "xml"],
    ["plaintext", "C:/tmp/data.json", "json"]
  ])("falls back from %s to extension %s", (languageId, fsPath, parser) => {
    expect(getLanguageConfig({ languageId, fsPath })?.parser).toBe(parser);
  });

  it("does not support unrelated languages or extensions", () => {
    expect(getLanguageConfig({ languageId: "typescript", fsPath: "C:/tmp/file.ts" })).toBeUndefined();
    expect(getLanguageConfig({ languageId: "plaintext", fsPath: "C:/tmp/file.txt" })).toBeUndefined();
    expect(getLanguageConfig({ languageId: "plaintext" })).toBeUndefined();
    expect(isSupportedLanguage({ languageId: "json", fsPath: "C:/tmp/file.txt" })).toBe(true);
  });
});
