const { defineConfig } = require("@playwright/test");
const { readFileSync } = require("node:fs");
const { parseEnv } = require("node:util");

// Load the test environment variables into THIS process (the Playwright test
// runner), so that test files can connect to the test database directly.
// This mirrors what vitest.config.cjs does with `env: testEnv`.
const testEnv = parseEnv(readFileSync("./.env.test", "utf8"));
Object.assign(process.env, testEnv);

// ---------------------------------------------------------------------------
// All browser (Playwright) tests for the whole project live here in api/,
// NOT in frontend/. The frontend has no Playwright config or dependency.
//
// This is deliberate: the tests drive the React UI in a real browser, but they
// also need Mongoose to reset the test database between tests and to assert
// that data actually persisted. Those models live in api/models, so keeping
// the tests here avoids reaching across packages into ../api/models.
//
// The browser is pointed at the frontend dev server (see `use.baseURL` below),
// which in turn talks to the API at VITE_BACKEND_URL.
// ---------------------------------------------------------------------------
module.exports = defineConfig({
  // Only browser tests live here. The Vitest suites in tests/controllers,
  // tests/models and tests/lib are never looked at.
  testDir: "./tests/e2e",
  timeout: 30_000,
  expect: { timeout: 5_000 },

  // All the e2e tests share one test database, so they must not run
  // concurrently or they'll wipe each other's data mid-test.
  fullyParallel: false,
  workers: 1,

  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",

  use: {
    // The frontend dev server. The browser drives the React UI, which in turn
    // talks to the API at VITE_BACKEND_URL.
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },

  projects: [
    {
      name: "chromium",
      use: { ...require("@playwright/test").devices["Desktop Chrome"] },
    },
  ],

  // Start the API (and the frontend) before the tests run.
  // `start:test` loads .env.test, so the API talks to `acebook_test`
  // rather than the development `acebook` database.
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
