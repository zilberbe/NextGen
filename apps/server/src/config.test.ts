import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.ts";

const DEFAULTS = { host: "127.0.0.1", port: 3000, logLevel: "info" };

describe("loadConfig", () => {
  it("uses defaults when nothing is set", () => {
    expect(loadConfig({})).toEqual(DEFAULTS);
  });

  it("reads the environment", () => {
    expect(loadConfig({ HOST: "0.0.0.0", PORT: "8080", LOG_LEVEL: "warn" })).toEqual({
      host: "0.0.0.0",
      port: 8080,
      logLevel: "warn",
    });
  });

  it.each(["0", "65536", "-1", "3000.5", "1e3", "abc"])("rejects PORT=%s", (port) => {
    expect(() => loadConfig({ PORT: port })).toThrow(/^PORT must be/);
  });

  it("rejects an unknown LOG_LEVEL without repeating the value", () => {
    expect(() => loadConfig({ LOG_LEVEL: "secret-value" })).toThrow(/^LOG_LEVEL must be/);
    expect(() => loadConfig({ LOG_LEVEL: "secret-value" })).not.toThrow(/secret-value/);
  });
});

describe(".env.example", () => {
  const example = parseEnv(readFileSync(new URL("../.env.example", import.meta.url), "utf8"));

  it("holds names and no values", () => {
    expect(Object.keys(example).sort()).toEqual(["HOST", "LOG_LEVEL", "PORT"]);
    expect(Object.values(example).filter((value) => value !== "")).toEqual([]);
  });

  it("works as it is when copied to .env", () => {
    expect(loadConfig(example)).toEqual(DEFAULTS);
  });
});
