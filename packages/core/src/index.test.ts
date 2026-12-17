import { describe, expectTypeOf, it } from "vitest";
import type { CardId, CardSetId } from "./index";

describe("entity IDs", () => {
  it("are strings at runtime", () => {
    expectTypeOf<CardId>().toExtend<string>();
  });

  it("cannot be swapped between entities", () => {
    expectTypeOf<CardId>().not.toEqualTypeOf<CardSetId>();
    expectTypeOf<string>().not.toExtend<CardId>();
  });
});
