// ESLint flat config for the whole monorepo. Lint runs once from the root.
// React Native and Expo rules (eslint-config-expo) are added with apps/mobile in M0 item 6.

import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

const TS_FILES = ["**/*.{ts,tsx,mts,cts}"];
const MOBILE_FILES = ["apps/mobile/**/*.{js,jsx,ts,tsx}"];

// Physical-direction style keys and their logical replacements. The app runs in Hebrew (RTL)
// and English (LTR), so layout must use start/end, which React Native flips with the language.
export const PHYSICAL_STYLE_KEYS = {
  left: "start",
  right: "end",
  marginLeft: "marginStart",
  marginRight: "marginEnd",
  paddingLeft: "paddingStart",
  paddingRight: "paddingEnd",
  borderLeftWidth: "borderStartWidth",
  borderRightWidth: "borderEndWidth",
  borderLeftColor: "borderStartColor",
  borderRightColor: "borderEndColor",
  borderTopLeftRadius: "borderTopStartRadius",
  borderTopRightRadius: "borderTopEndRadius",
  borderBottomLeftRadius: "borderBottomStartRadius",
  borderBottomRightRadius: "borderBottomEndRadius",
};

// Only keys written in object literals (style objects). Destructuring such as
// `const { left, right } = useSafeAreaInsets()` and computed keys like `{ [left]: x }` are fine:
// safe-area insets and layout measurements are physical and have no start/end form.
const STYLE_KEY = "ObjectExpression > Property[computed=false]";

const rtlRestrictions = Object.entries(PHYSICAL_STYLE_KEYS).flatMap(([key, logical]) => {
  const message = `Use "${logical}" instead of "${key}" so the layout flips in RTL (Hebrew).`;
  return [
    { selector: `${STYLE_KEY} > Identifier.key[name="${key}"]`, message },
    { selector: `${STYLE_KEY} > Literal.key[value="${key}"]`, message },
  ];
});

export default defineConfig(
  {
    // Build output is scoped like .gitignore, so a source folder named build or dist is still linted.
    ignores: [
      "apps/*/dist/",
      "apps/*/build/",
      "packages/*/dist/",
      "packages/*/build/",
      "apps/mobile/android/",
      "**/coverage/",
      "**/.expo/",
      "e2e/.output/",
    ],
  },
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
  },

  js.configs.recommended,

  // Plain JS/MJS files (root scripts and config files) run in Node.
  {
    files: ["**/*.{js,mjs,cjs}"],
    languageOptions: { globals: globals.node },
  },

  // TypeScript: type-aware rules, so floating promises and unsafe `any` are caught.
  ...tseslint.configs.strictTypeChecked.map((config) => ({ ...config, files: TS_FILES })),
  ...tseslint.configs.stylisticTypeChecked.map((config) => ({ ...config, files: TS_FILES })),
  {
    files: TS_FILES,
    languageOptions: {
      parserOptions: {
        projectService: {
          // Config files (vitest.config.ts, app.config.ts, ...) are usually outside a
          // workspace's tsconfig "include"; lint them with a default project instead of failing.
          allowDefaultProject: ["*.config.ts", "apps/*/*.config.ts", "packages/*/*.config.ts"],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // React (mobile app only).
  {
    files: MOBILE_FILES,
    ...react.configs.flat.recommended,
    settings: { react: { version: "detect" } },
  },
  { files: MOBILE_FILES, ...react.configs.flat["jsx-runtime"] },
  { files: MOBILE_FILES, ...reactHooks.configs.flat["recommended-latest"] },

  // RTL: ban physical left/right style keys in the mobile app.
  {
    files: MOBILE_FILES,
    rules: { "no-restricted-syntax": ["error", ...rtlRestrictions] },
  },

  // Must stay last: turns off rules that conflict with Prettier.
  prettier,
);
