import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // The machine's own zone is set far from Israel (UTC+14), so code that reads the device's
    // zone instead of the one it was given fails the day-boundary tests.
    env: { TZ: "Pacific/Kiritimati" },
    // Type tests (*.test-d.ts) are checked by tsc and reported as tests.
    typecheck: {
      enabled: true,
      include: ["src/**/*.test-d.ts"],
    },
  },
});
