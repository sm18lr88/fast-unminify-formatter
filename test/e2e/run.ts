import path from "node:path";
import fs from "node:fs/promises";
import os from "node:os";

import { runTests } from "@vscode/test-electron";

async function main(): Promise<void> {
  const repositoryRoot = path.resolve(__dirname, "../../..");
  const extensionDevelopmentPath = await extensionPathWithoutSpaces(repositoryRoot);
  const extensionTestsPath = path.join(extensionDevelopmentPath, "out", "test", "e2e", "suite", "index");
  const workspacePath = path.resolve(__dirname, "workspace");

  await runTests({
    extensionDevelopmentPath,
    extensionTestsPath,
    launchArgs: [workspacePath]
  });
}

async function extensionPathWithoutSpaces(repositoryRoot: string): Promise<string> {
  if (!repositoryRoot.includes(" ")) {
    return repositoryRoot;
  }

  const linkPath = path.join(os.tmpdir(), "unminify-extension-dev");
  await fs.rm(linkPath, { force: true, recursive: true });
  await fs.symlink(repositoryRoot, linkPath, "junction");
  return linkPath;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
