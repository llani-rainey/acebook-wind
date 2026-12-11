const { defineConfig } = require("vitest/config");
const { readFileSync } = require("node:fs");
const { parseEnv } = require("node:util");

// Load test-specific environment variables (e.g. the test database URL)
const testEnv = parseEnv(readFileSync("./.env.test", "utf8"));

module.exports = defineConfig({
  test: {
    globals: true, // Make describe, test, expect etc. available without importing
    environment: "node",
    env: testEnv,
    reporters: ["verbose"], // Give more useful output
    fileParallelism: false, // Make sure our test files run one after another
    exclude: ["tests/e2e/**"],
    forceRerunTriggers: [
      "**/app.js",
      "**/routes/**",
      "**/controllers/**",
      "**/middleware/**",
      "**/models/**",
      "**/lib/**",
    ],
  },
});
