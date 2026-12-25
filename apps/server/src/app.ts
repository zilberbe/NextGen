import type { operations } from "@nextgen/api-contract";
import Fastify from "fastify";
import type { Config } from "./config.ts";
import { loggerOptions, pathOf, type LogStream } from "./logger.ts";

type HealthResponse = operations["getHealth"]["responses"][200]["content"]["application/json"];

/** Builds the app without listening on a port, so tests can call it with `app.inject()`. */
export function buildApp(config: Pick<Config, "logLevel">, logStream?: LogStream) {
  const app = Fastify({ logger: loggerOptions(config.logLevel, logStream) });

  // Fastify's own handler logs the full URL, query string included. The answer has the same shape.
  app.setNotFoundHandler((request, reply) =>
    reply.code(404).send({
      message: `Route ${request.method}:${pathOf(request)} not found`,
      error: "Not Found",
      statusCode: 404,
    }),
  );

  app.get("/health", (): HealthResponse => ({ status: "ok" }));

  return app;
}
