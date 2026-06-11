# Fast Unminify Formatter

<img width="800" alt="image" src="https://github.com/user-attachments/assets/24ac0065-c2ee-49c7-8175-2e663864c017" />


Visual Studio Code extension that automatically pretty-prints minified JavaScript, CSS, HTML, XML, and JSON files.

The default backend is embedded Rust-based dprint WASM for faster performance. Prettier remains available as an explicit compatibility fallback. If parsing fails, the document is left unchanged and the failure is written to the `Unminify` output channel.

## Supported Languages

- JavaScript: `.js`, `.mjs`, `.cjs`, `.jsx`
- CSS: `.css`
- HTML: `.html`, `.htm`
- XML: `.xml`
- JSON: `.json`

## Settings

Automatic formatting on save is enabled by default. Disable only the save hook with:

```json
{
  "unminify.autoUnminifyOnSave": false
}
```

You can also adjust the print width:

```json
{
  "unminify.printWidth": 120
}
```

The fastest backend is enabled by default:

```json
{
  "unminify.formatterBackend": "dprint"
}
```

Use `"prettier"` for compatibility, or `"prettierFallback"` to try dprint first and fall back to Prettier when dprint cannot format a document.

Large files are skipped by default above 1024 KB. Change the guardrail with:

```json
{
  "unminify.maxFileSizeKb": 2048
}
```

Only `file` and `untitled` documents are formatted by default. Advanced users can adjust the allowed URI schemes:

```json
{
  "unminify.supportedUriSchemes": ["file", "untitled"]
}
```

Enable timing logs when profiling large files:

```json
{
  "unminify.logFormatTimings": true
}
```

## Manual Formatting

Run `Fast Unminify: Format Document` from the Command Palette to format the active file without relying on save.

Manual formatting uses the same language, URI scheme, file size, and parse-safety guardrails as save-on-format. The `unminify.autoUnminifyOnSave` setting only controls the save hook.

## Development

The production extension entry point is bundled to `dist/extension.js` with esbuild. dprint WASM plugins are copied to `dist/plugins`. The package uses a strict `files` whitelist so tests, generated VSIX files, local tool caches, and `node_modules` are not shipped.

Useful scripts:

- `pnpm run bundle` - bundle `src/extension.ts` and its modules into `dist/extension.js`, externalizing only `vscode`.
- `pnpm run typecheck` - run TypeScript checking without emitting files.
- `pnpm run lint` - run ESLint over source, tests, and build scripts.
- `pnpm run unit` - run Vitest unit tests with coverage thresholds above 85% for lines, statements, functions, and branches.
- `pnpm run e2e` - run VS Code extension-host tests for save-on-format, disabled setting, command formatting, unsupported files, invalid syntax, and oversized files.
- `pnpm run package:vsix` - compile and build `fast-unminify-formatter-0.1.0.vsix`.
- `pnpm run package:validate` - build the VSIX and verify the npm package contents.
- `pnpm test` - run lint, unit coverage, e2e, and package validation.

## Notes

This extension makes minified code readable by parsing and reprinting it. It cannot restore removed comments, original variable names, or source structure that was lost during minification.

The optimized default is dprint; Prettier is retained only as a compatibility backend.
