import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import * as vscode from "vscode";

const workspaceRoot = path.join(os.tmpdir(), "unminify-vscode-e2e");

suite("Unminify extension", () => {
  suiteSetup(async () => {
    await fs.rm(workspaceRoot, { force: true, recursive: true });
    await fs.mkdir(workspaceRoot, { recursive: true });
    const extension = vscode.extensions.getExtension("local.fast-unminify-formatter");
    assert.ok(extension, "Unminify extension should be discoverable in the extension host");
    await extension.activate();
  });

  setup(async () => {
    await updateUnminifySetting("autoUnminifyOnSave", true);
    await updateUnminifySetting("formatterBackend", "dprint");
    await updateUnminifySetting("maxFileSizeKb", 1024);
    await updateUnminifySetting("supportedUriSchemes", ["file", "untitled"]);
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  });

  teardown(async () => {
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  });

  test("formats JavaScript, CSS, HTML, XML, and JSON on save", async () => {
    const cases = [
      { file: "script.js", source: "function x(){return{a:1}}", expected: "function x() {" },
      { file: "style.css", source: "body{color:red;background:white}", expected: "body {" },
      { file: "index.html", source: "<main><h1>Hello</h1><p>World</p></main>", expected: "<main>" },
      { file: "feed.xml", source: "<root><child id=\"1\">value</child></root>", expected: "<child id=\"1\">value</child>" },
      { file: "data.json", source: "{\"a\":1,\"b\":true}", expected: '"a": 1' }
    ];

    for (const testCase of cases) {
      const document = await openDirtyDocument(testCase.file, testCase.source);
      assert.equal(await document.save(), true, testCase.file);
      assert.match(document.getText(), /\n/, testCase.file);
      assert.ok(document.getText().includes(testCase.expected), testCase.file);
    }
  });

  test("does not format on save when auto-unminify is disabled", async () => {
    await updateUnminifySetting("autoUnminifyOnSave", false);
    const source = "function x(){return{a:1}}";
    const document = await openDirtyDocument("disabled.js", source);

    assert.equal(await document.save(), true);
    assert.equal(document.getText(), source);
  });

  test("formats the active document through the command", async () => {
    const document = await openDirtyDocument("command.json", "{\"a\":1}");

    await vscode.commands.executeCommand("unminify.formatDocument");

    assert.ok(document.getText().includes('"a": 1'));
    assert.match(document.getText(), /\n/);
  });

  test("can use the Prettier compatibility backend", async () => {
    await updateUnminifySetting("formatterBackend", "prettier");
    const document = await openDirtyDocument("prettier.js", "function x(){return{a:1}}");

    assert.equal(await document.save(), true);
    assert.ok(document.getText().includes("function x() {"));
  });

  test("leaves unsupported file types unchanged", async () => {
    const source = "hello    world";
    const document = await openDirtyDocument("notes.txt", source);

    assert.equal(await document.save(), true);
    assert.equal(document.getText(), source);
  });

  test("leaves invalid syntax unchanged", async () => {
    const source = "function {";
    const document = await openDirtyDocument("invalid.js", source);

    assert.equal(await document.save(), true);
    assert.equal(document.getText(), source);
  });

  test("leaves oversized supported files unchanged", async () => {
    await updateUnminifySetting("maxFileSizeKb", 1);
    const source = `const value={data:"${"x".repeat(1500)}"};`;
    const document = await openDirtyDocument("oversized.js", source);

    assert.equal(await document.save(), true);
    assert.equal(document.getText(), source);
  });
});

async function openDirtyDocument(fileName: string, source: string): Promise<vscode.TextDocument> {
  const uri = vscode.Uri.file(path.join(workspaceRoot, `${Date.now()}-${fileName}`));
  await fs.writeFile(uri.fsPath, "", "utf8");
  const document = await vscode.workspace.openTextDocument(uri);
  await vscode.window.showTextDocument(document);
  const edit = new vscode.WorkspaceEdit();
  edit.insert(uri, new vscode.Position(0, 0), source);
  assert.equal(await vscode.workspace.applyEdit(edit), true);
  return document;
}

async function updateUnminifySetting(key: string, value: unknown): Promise<void> {
  await vscode.workspace.getConfiguration("unminify").update(key, value, vscode.ConfigurationTarget.Global);
}
