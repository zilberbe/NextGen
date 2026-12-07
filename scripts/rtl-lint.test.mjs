// Proves the RTL lint rule works: physical left/right style keys fail lint in the mobile app,
// and their logical start/end replacements pass. Runs with `node --test` (no extra dependency).

import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import { ESLint } from "eslint";
import { PHYSICAL_STYLE_KEYS } from "../eslint.config.mjs";

const root = path.resolve(import.meta.dirname, "..");
const eslint = new ESLint({ cwd: root });

// A virtual path inside the mobile app; the file does not need to exist.
const MOBILE_FILE = "apps/mobile/src/rtl-lint-sample.js";
const SERVER_FILE = "apps/server/src/rtl-lint-sample.js";

async function restrictedSyntaxMessages(code, filePath) {
  const [result] = await eslint.lintText(code, { filePath });
  assert.ok(result, "ESLint returned no result");
  // A parse or config error has no ruleId; without this check the "no errors" cases would pass
  // even if ESLint never linted the code.
  assert.deepEqual(
    result.messages.filter((m) => m.fatal),
    [],
    "ESLint could not lint the sample",
  );
  return result.messages.filter((m) => m.ruleId === "no-restricted-syntax");
}

describe("RTL lint rule", () => {
  for (const [physical, logical] of Object.entries(PHYSICAL_STYLE_KEYS)) {
    it(`rejects "${physical}" and points to "${logical}"`, async () => {
      const messages = await restrictedSyntaxMessages(
        `export const style = { ${physical}: 8 };\n`,
        MOBILE_FILE,
      );
      assert.equal(messages.length, 1);
      assert.match(messages[0].message, new RegExp(`"${logical}"`));
    });

    it(`accepts "${logical}"`, async () => {
      const messages = await restrictedSyntaxMessages(
        `export const style = { ${logical}: 8 };\n`,
        MOBILE_FILE,
      );
      assert.deepEqual(messages, []);
    });
  }

  it("rejects quoted keys too", async () => {
    const messages = await restrictedSyntaxMessages(
      `export const style = { "marginLeft": 8 };\n`,
      MOBILE_FILE,
    );
    assert.equal(messages.length, 1);
  });

  it("does not flag horizontal shorthands", async () => {
    const messages = await restrictedSyntaxMessages(
      `export const style = { marginHorizontal: 8, paddingHorizontal: 4 };\n`,
      MOBILE_FILE,
    );
    assert.deepEqual(messages, []);
  });

  it("rejects keys in inline style props", async () => {
    const messages = await restrictedSyntaxMessages(
      `export const el = <View style={{ paddingRight: 4 }} />;\n`,
      "apps/mobile/src/rtl-lint-sample.jsx",
    );
    assert.equal(messages.length, 1);
  });

  it("does not flag destructuring (safe-area insets have no start/end form)", async () => {
    const messages = await restrictedSyntaxMessages(
      `const insets = { top: 0, bottom: 0 };\nexport const { left, right: r } = insets;\n`,
      MOBILE_FILE,
    );
    assert.deepEqual(messages, []);
  });

  it("does not flag computed keys", async () => {
    const messages = await restrictedSyntaxMessages(
      `const left = "a";\nexport const map = { [left]: 1 };\n`,
      MOBILE_FILE,
    );
    assert.deepEqual(messages, []);
  });

  it("only applies to the mobile app", async () => {
    const messages = await restrictedSyntaxMessages(
      `export const node = { left: null, right: null };\n`,
      SERVER_FILE,
    );
    assert.deepEqual(messages, []);
  });
});
