import { describe, expect, it } from "vitest";

import { createLogger, formatError } from "../../src/logging";

describe("logging", () => {
  it("writes info and warning messages to an output channel", () => {
    const lines: string[] = [];
    const logger = createLogger({ appendLine: (value) => lines.push(value) });

    logger.info("formatted file");
    logger.warn("failed", new Error("bad syntax"));

    expect(lines[0]).toBe("[info] formatted file");
    expect(lines[1]).toContain("[warn] failed Error: bad syntax");
  });

  it("formats unknown thrown values", () => {
    expect(formatError("plain failure")).toBe("plain failure");
    expect(formatError({ reason: "plain object" })).toBe("[object Object]");
  });
});
