import { describe, expect, it } from "vitest";

import {
  DEFAULT_UNMINIFY_CONFIG,
  getEditorFormattingConfig,
  getUnminifyConfig,
  isAutoUnminifyEnabled,
  maxFileSizeBytes,
  normalizeTabSize,
  type ConfigurationProviderLike
} from "../../src/config";

function provider(values: Record<string, Record<string, unknown>> = {}): ConfigurationProviderLike {
  return {
    getConfiguration(section) {
      return {
        get(key, defaultValue) {
          return (values[section]?.[key] as never) ?? defaultValue;
        }
      };
    }
  };
}

describe("config", () => {
  it("returns production defaults", () => {
    expect(getUnminifyConfig(provider())).toEqual(DEFAULT_UNMINIFY_CONFIG);
    expect(isAutoUnminifyEnabled(provider())).toBe(true);
  });

  it("reads and normalizes unminify settings", () => {
    const config = getUnminifyConfig(
      provider({
        unminify: {
          autoUnminifyOnSave: false,
          formatterBackend: "prettierFallback",
          printWidth: "100",
          maxFileSizeKb: "2",
          supportedUriSchemes: ["FILE", "", "untitled", "file"],
          logFormatTimings: true
        }
      })
    );

    expect(config).toEqual({
      autoUnminifyOnSave: false,
      formatterBackend: "prettierFallback",
      printWidth: 100,
      maxFileSizeKb: 2,
      supportedUriSchemes: ["file", "untitled"],
      logFormatTimings: true
    });
    expect(maxFileSizeBytes(config)).toBe(2048);
  });

  it("falls back from invalid numeric and URI settings", () => {
    const config = getUnminifyConfig(
      provider({
        unminify: {
          printWidth: 0,
          formatterBackend: "unknown",
          maxFileSizeKb: Number.NaN,
          supportedUriSchemes: []
        }
      })
    );

    expect(config.printWidth).toBe(DEFAULT_UNMINIFY_CONFIG.printWidth);
    expect(config.formatterBackend).toBe(DEFAULT_UNMINIFY_CONFIG.formatterBackend);
    expect(config.maxFileSizeKb).toBe(DEFAULT_UNMINIFY_CONFIG.maxFileSizeKb);
    expect(config.supportedUriSchemes).toEqual(DEFAULT_UNMINIFY_CONFIG.supportedUriSchemes);
  });

  it("falls back when supported URI schemes is not an array", () => {
    expect(
      getUnminifyConfig(
        provider({
          unminify: {
            supportedUriSchemes: "file"
          }
        })
      ).supportedUriSchemes
    ).toEqual(DEFAULT_UNMINIFY_CONFIG.supportedUriSchemes);
  });

  it("reads editor tab settings", () => {
    expect(
      getEditorFormattingConfig(
        provider({
          editor: {
            tabSize: "2",
            insertSpaces: false
          }
        })
      )
    ).toEqual({ tabWidth: 2, useTabs: true });
    expect(normalizeTabSize("not-a-number")).toBe(4);
  });
});
