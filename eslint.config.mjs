import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      ".codegraph/**",
      ".sisyphus/**",
      ".vscode-test/**",
      "coverage/**",
      "dist/**",
      "node_modules/**",
      "out/**",
      "unminify/**",
      "unpkg.com/**",
      "*.tgz",
      "*.vsix"
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module"
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error"
    }
  }
);
