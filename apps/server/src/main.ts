import { buildApp } from "./app.ts";
import { loadConfig } from "./config.ts";

const config = loadConfig(process.env);
const app = buildApp(config);

// Finish the requests in progress before stopping.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    app.close().catch((error: unknown) => {
      app.log.error(error, "shutdown failed");
      process.exitCode = 1;
    });
  });
}

await app.listen({ host: config.host, port: config.port });
