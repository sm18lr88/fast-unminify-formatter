import type { Plugin } from "prettier";

let xmlPluginPromise: Promise<Plugin> | undefined;

export function getXmlPlugin(): Promise<Plugin> {
  xmlPluginPromise ??= import("@prettier/plugin-xml").then((plugin) => plugin.default ?? plugin);
  return xmlPluginPromise;
}

export function resetXmlPluginCache(): void {
  xmlPluginPromise = undefined;
}
