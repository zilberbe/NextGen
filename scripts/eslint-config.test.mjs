// Checks the shape of the ESLint config: which globals each kind of file gets, that React rules
// stay inside the mobile app, and which paths are ignored. Runs with `node --test`.

import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import { ESLint } from "eslint";

const root = path.resolve(import.meta.dirname, "..");
const eslint = new ESLint({ cwd: root });

async function undefinedNames(code, filePath) {
  const [result] = await eslint.lintText(code, { filePath });
  assert.ok(result, "ESLint returned no result");
  assert.deepEqual(
    result.messages.filter((m) => m.fatal),
    [],
    "ESLint could not lint the sample",
  );
  return result.messages
    .filter((m) => m.ruleId === "no-undef")
    .map((m) => /'(.+?)'/.exec(m.message)?.[1]);
}

describe("globals", () => {
  it("mobile app code cannot use Node-only APIs", async () => {
    const names = await undefinedNames(
      `export const a = require("fs");\nexport const b = process.env.X;\nexport const c = __dirname;\n`,
      "apps/mobile/src/sample.js",
    );
    assert.deepEqual(names.sort(), ["__dirname", "process", "require"]);
  });

  it("mobile app code has React Native's web-like globals and __DEV__", async () => {
    const names = await undefinedNames(
      `console.warn("x");\nexport const p = fetch("/x");\nsetTimeout(() => {}, 1);\nexport const d = __DEV__;\nexport const el = <div />;\n`,
      "apps/mobile/src/sample.jsx",
    );
    assert.deepEqual(names, []);
  });

  it("mobile config files at the app root run in Node", async () => {
    const names = await undefinedNames(
      `module.exports = { root: __dirname, env: process.env.X };\n`,
      "apps/mobile/babel.config.js",
    );
    assert.deepEqual(names, []);
  });

  it("scripts and server JS run in Node", async () => {
    for (const filePath of ["scripts/sample.mjs", "apps/server/sample.js"]) {
      const names = await undefinedNames(`export const x = process.env.X;\n`, filePath);
      assert.deepEqual(names, [], filePath);
    }
  });
});

describe("React rules", () => {
  const reactRules = async (filePath) => {
    const config = await eslint.calculateConfigForFile(filePath);
    // eslint-config-prettier turns some react/* rules off everywhere; only count enabled ones.
    const isOn = (entry) => ![0, "off"].includes(Array.isArray(entry) ? entry[0] : entry);
    return Object.entries(config.rules)
      .filter(([rule, entry]) => /^react(-hooks)?\//.test(rule) && isOn(entry))
      .map(([rule]) => rule);
  };

  it("apply in the mobile app", async () => {
    assert.ok((await reactRules("apps/mobile/src/sample.jsx")).length > 0);
  });

  it("do not apply outside the mobile app", async () => {
    assert.deepEqual(await reactRules("apps/server/src/sample.js"), []);
    assert.deepEqual(await reactRules("packages/core/src/sample.js"), []);
  });
});

describe("ignores", () => {
  const ignored = (filePath) => eslint.isPathIgnored(path.join(root, filePath));

  it("skips what .gitignore skips", async () => {
    for (const filePath of [
      "apps/mobile/build/out.js",
      "packages/core/dist/index.js",
      "web-build/main.js",
      "coverage/lcov.js",
      "apps/mobile/.expo/types.js",
      "apps/mobile/android/app/src/main/x.js",
    ]) {
      assert.equal(await ignored(filePath), true, filePath);
    }
  });

  it("still lints source folders named build or dist", async () => {
    for (const filePath of ["apps/mobile/src/build/screen.js", "packages/core/src/dist/x.js"]) {
      assert.equal(await ignored(filePath), false, filePath);
    }
  });
});
