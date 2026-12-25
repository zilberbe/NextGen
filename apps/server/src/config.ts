// Server configuration, read from environment variables only (ADR 0004). Keep .env.example in
// step with the names used here.

const LOG_LEVELS = ["fatal", "error", "warn", "info", "debug", "trace", "silent"] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export interface Config {
  host: string;
  port: number;
  logLevel: LogLevel;
}

/**
 * Reads and checks the configuration, so a mistake stops the server at startup.
 * Error messages name the variable but never repeat its value, since later ones are secrets.
 *
 * @throws Error if a variable has an invalid value.
 */
export function loadConfig(env: Readonly<Record<string, string | undefined>>): Config {
  // A copied .env.example leaves variables empty; that means "use the default".
  const read = (name: string, fallback: string): string => {
    const value = env[name]?.trim();
    return value === undefined || value === "" ? fallback : value;
  };

  const port = read("PORT", "3000");
  if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error("PORT must be a whole number from 1 to 65535");
  }

  const level = read("LOG_LEVEL", "info");
  const logLevel = LOG_LEVELS.find((known) => known === level);
  if (logLevel === undefined) {
    throw new Error(`LOG_LEVEL must be one of: ${LOG_LEVELS.join(", ")}`);
  }

  return { host: read("HOST", "127.0.0.1"), port: Number(port), logLevel };
}
