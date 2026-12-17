// Type tests: Vitest runs these through tsc (typecheck mode in vitest.config.ts), so a broken
// type fails `pnpm test`, not only `pnpm typecheck`.
import { describe, expectTypeOf, it } from "vitest";
import type { CardId, CardSetId } from "./index.ts";

describe("entity IDs", () => {
  it("are plain strings underneath", () => {
    expectTypeOf<CardId>().toExtend<string>();
  });

  it("cannot be swapped between entities", () => {
    expectTypeOf<CardId>().not.toEqualTypeOf<CardSetId>();
    expectTypeOf<string>().not.toExtend<CardId>();
  });
});
