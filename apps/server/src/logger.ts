// Logging rules from ADR 0004: request bodies never reach the logs. They hold the student's
// material and later her profile. The same goes for headers (the device token) and query strings.
import type { FastifyLoggerOptions, FastifyRequest } from "fastify";
import type { LogLevel } from "./config.ts";

/** Where log lines go. Tests pass their own to read what was logged. */
export interface LogStream {
  write(line: string): void;
}

/** The request's path without the query string. */
export const pathOf = (request: FastifyRequest): string => request.url.replace(/\?.*$/s, "");

// Only these fields of a request are logged, so a new field has to be added on purpose.
function requestFields(request: FastifyRequest) {
  return { method: request.method, url: pathOf(request) };
}

// The default error serializer copies every property of the error, and libraries attach things
// like the body that failed to parse. Only these fields are logged.
function errorFields(error: Error & { code?: unknown; statusCode?: unknown }) {
  return {
    type: error.name,
    message: error.message,
    stack: error.stack ?? "",
    code: error.code,
    statusCode: error.statusCode,
  };
}

export function loggerOptions(level: LogLevel, stream?: LogStream) {
  return {
    level,
    // A safety net for code that logs a body by hand, such as log.info({ body }).
    redact: { paths: ["body", "*.body", "headers", "*.headers"], remove: true },
    serializers: { req: requestFields, err: errorFields },
    ...(stream && { stream }),
  } satisfies FastifyLoggerOptions & { redact: unknown };
}
