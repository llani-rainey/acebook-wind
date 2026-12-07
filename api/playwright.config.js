const { defineConfig } = require("@playwright/test");
const { readFileSync } = require("node:fs");
const { parseEnv } = require("node:util");

// Loads the test env variables into playwright, so we can directly
// connect to Mongoose.
// This mirrors what vitest.config.cjs does with 'env: testEnv'.
const testEnv = parseEnv(readFileSync("./.env.test", "utf8"));
Object.assign(process.env, testEnv);

// All Playwright tests for the whole project live in api, not in frontend. 
// Frontend has no Playwright config or dependency.
//
// This is because we need to directly call Mongoose to reset the test database 
// between tests and to assert that data actually persisted. 
// Those models live in api/models, so keeping the tests here avoids 
// reaching across folders into ../api/models

module.exports = defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },

  projects: [
    {
      name: "chromium",
      use: { ...require("@playwright/test").devices["Desktop Chrome"] },
    },
  ],

  // This starts the API and the frontend before the tests run.
  // start:test loads .env.test, so the API talks to acebook_test
  // rather than the development acebook db
  webServer: [
    {
      command: "npm run start:test",
      url: "http://localhost:3000/posts",
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "npm run dev --prefix ../frontend",
      url: "http://localhost:5173",
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
