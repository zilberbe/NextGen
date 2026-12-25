// ADR 0004: server logs never contain request bodies. Each test sends a marker through a
// different route into the logs and checks that it does not come out.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "./app.ts";

const SECRET = "Noa-private-marker";

describe("logger", () => {
  let logs: string;
  let app: ReturnType<typeof buildApp>;

  beforeEach(() => {
    logs = "";
    app = buildApp({ logLevel: "trace" }, { write: (line) => (logs += line) });
  });
  afterEach(() => app.close());

  it("logs the method and path, but not the body, headers or query string", async () => {
    app.post("/echo", () => ({ ok: true }));
    const response = await app.inject({
      method: "POST",
      url: `/echo?q=${SECRET}`,
      headers: { authorization: `Bearer ${SECRET}` },
      payload: { name: SECRET },
    });

    expect(response.statusCode).toBe(200);
    expect(logs).toContain('"method":"POST"');
    expect(logs).toContain('"url":"/echo"');
    expect(logs).not.toContain(SECRET);
  });

  it("does not log a body that is not valid JSON", async () => {
    app.post("/echo", () => ({ ok: true }));
    const response = await app.inject({
      method: "POST",
      url: "/echo",
      headers: { "content-type": "application/json" },
      payload: `${SECRET} {`,
    });

    expect(response.statusCode).toBe(400);
    expect(logs).toContain('"statusCode":400');
    expect(logs).not.toContain(SECRET);
  });

  it("does not log a body that fails validation", async () => {
    const schema = { body: { type: "object", properties: { grade: { type: "integer" } } } };
    app.post("/grade", { schema }, () => ({ ok: true }));
    const response = await app.inject({
      method: "POST",
      url: "/grade",
      payload: { grade: SECRET },
    });

    expect(response.statusCode).toBe(400);
    expect(logs).not.toContain(SECRET);
  });

  it("does not log extra properties that a library attaches to an error", async () => {
    app.get("/fail", () => {
      throw Object.assign(new Error("extraction failed"), { input: SECRET });
    });
    await app.inject({ method: "GET", url: "/fail" });

    expect(logs).toContain("extraction failed");
    expect(logs).not.toContain(SECRET);
  });

  it("drops a body or headers that code logs by hand", () => {
    app.log.info({ body: SECRET, headers: { authorization: SECRET } }, "by hand");
    app.log.info({ upload: { body: { text: SECRET } } }, "by hand, nested");

    expect(logs).toContain("by hand, nested");
    expect(logs).not.toContain(SECRET);
  });

  it.each([
    ["an unknown path", "/nope", 404],
    ["a malformed path", "/%zz", 400],
  ])("does not log the query string of %s", async (_name, path, status) => {
    const response = await app.inject({ method: "GET", url: `${path}?name=${SECRET}` });

    expect(response.statusCode).toBe(status);
    expect(logs).not.toContain(SECRET);
  });
});
