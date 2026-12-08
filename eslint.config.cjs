const tsPlugin = require("@typescript-eslint/eslint-plugin");
const prettierConfig = require("eslint-config-prettier");

//** @type {import("eslint").Linter.Config[]} */
module.exports = [
  {
    ignores: ["dist/", "node_modules", "coverage/", "eslint.config.cjs"],
  },
  ...tsPlugin.configs["flat/recommended"],
  prettierConfig,
  {
    files: ["**/*.ts"],
    rules: {
      // Keep the baseline strict-but-practical; tighten later per ticket.
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
];
