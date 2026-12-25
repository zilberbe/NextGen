// Checks GET /health against openapi.yaml itself, so the server cannot drift from the contract.
// The generated types cover this at compile time only.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { afterAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { buildApp } from "./app.ts";

const contractPath = fileURLToPath(import.meta.resolve("@nextgen/api-contract/openapi.yaml"));

// OpenAPI 3.1 schemas are JSON Schema 2020-12. The whole document is registered so that $refs
// resolve; it is not a schema itself, hence no strict mode and no schema validation.
const ajv = new Ajv2020({ strict: false, validateSchema: false });
ajv.addSchema(parse(readFileSync(contractPath, "utf8")) as object, "contract");
const matchesContract = ajv.compile({
  $ref: "contract#/paths/~1health/get/responses/200/content/application~1json/schema",
});

describe("GET /health", () => {
  const app = buildApp({ logLevel: "silent" });
  afterAll(() => app.close());

  it("answers without a device token, as the contract says", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toMatch(/^application\/json/);
    expect(matchesContract(response.json()), JSON.stringify(matchesContract.errors)).toBe(true);
  });

  it("is checked by a schema that rejects other answers", () => {
    expect(matchesContract({ status: "down" })).toBe(false);
    expect(matchesContract({})).toBe(false);
  });
});
