import { describe, expect, it } from "vitest";

import { getXmlPlugin, resetXmlPluginCache } from "../../src/xmlPlugin";

describe("xmlPlugin", () => {
  it("loads and caches the XML plugin", async () => {
    resetXmlPluginCache();
    const first = await getXmlPlugin();
    const second = await getXmlPlugin();

    expect(first).toBe(second);
    expect(first).toHaveProperty("parsers");
  });
});
