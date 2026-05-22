import path from "node:path";
import fs from "node:fs/promises";
import os from "node:os";
import { spawn } from "node:child_process";

import { downloadAndUnzipVSCode, SilentReporter } from "@vscode/test-electron";

async function main(): Promise<void> {
  const repositoryRoot = path.resolve(__dirname, "../../..");
  const extensionDevelopmentPath = await extensionPathWithoutSpaces(repositoryRoot);
  const extensionTestsPath = path.join(extensionDevelopmentPath, "out", "test", "e2e", "suite", "index");
  const workspacePath = path.resolve(__dirname, "workspace");
  const executablePath = await downloadAndUnzipVSCode({ reporter: new SilentReporter() });
  const profileRoot = await fs.mkdtemp(path.join(os.tmpdir(), "unminify-vscode-profile-"));

  await runVSCodeTests(executablePath, [
    workspacePath,
    "--no-sandbox",
    "--disable-gpu-sandbox",
    "--disable-updates",
    "--disable-workspace-trust",
    "--skip-welcome",
    "--skip-release-notes",
    `--user-data-dir=${path.join(profileRoot, "user-data")}`,
    `--extensions-dir=${path.join(profileRoot, "extensions")}`,
    `--extensionDevelopmentPath=${extensionDevelopmentPath}`,
    `--extensionTestsPath=${extensionTestsPath}`
  ]);
}

async function runVSCodeTests(executablePath: string, args: readonly string[]): Promise<void> {
  const child = spawn(executablePath, args, { env: process.env, stdio: "inherit", windowsHide: true });

  await new Promise<void>((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`VS Code tests failed with code ${code ?? "unknown"} and signal ${signal ?? "unknown"}.`));
    });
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
