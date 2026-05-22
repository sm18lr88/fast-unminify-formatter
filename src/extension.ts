import * as vscode from "vscode";

import { getEditorFormattingConfig, getUnminifyConfig, isAutoUnminifyEnabled } from "./config";
import { decideDocumentEdit } from "./documentEdits";
import { formatSource } from "./formatter";
import { createLogger, type Logger } from "./logging";

let logger: Logger | undefined;

export function activate(context: vscode.ExtensionContext): void {
  const outputChannel = vscode.window.createOutputChannel("Unminify");
  logger = createLogger(outputChannel);
  context.subscriptions.push(outputChannel);

  context.subscriptions.push(
    vscode.workspace.onWillSaveTextDocument((event) => {
      if (!isAutoUnminifyEnabled(vscode.workspace, event.document.uri)) {
        return;
      }

      event.waitUntil(formatDocumentAsEdits(event.document));
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("unminify.formatDocument", async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        return;
      }

      const edits = await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: "Unminifying document",
          cancellable: false
        },
        () => formatDocumentAsEdits(editor.document)
      );
      if (edits.length === 0) {
        return;
      }

      await editor.edit((editBuilder) => {
        for (const edit of edits) {
          editBuilder.replace(edit.range, edit.newText);
        }
      });
    })
  );
}

export function deactivate(): void {
  logger = undefined;
}

export async function formatDocumentAsEdits(document: vscode.TextDocument): Promise<vscode.TextEdit[]> {
  const activeLogger = logger ?? createLogger({ appendLine: () => undefined });
  const decision = await decideDocumentEdit(document, {
    unminifyConfig: getUnminifyConfig(vscode.workspace, document.uri),
    editorConfig: getEditorFormattingConfig(vscode.workspace, document.uri),
    formatSource,
    logger: activeLogger
  });

  if (decision.kind === "skip") {
    return [];
  }

  return [vscode.TextEdit.replace(getFullDocumentRange(document), decision.formatted)];
}

function getFullDocumentRange(document: vscode.TextDocument): vscode.Range {
  return new vscode.Range(document.positionAt(0), document.positionAt(document.getText().length));
}
