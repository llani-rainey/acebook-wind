const { defineConfig } = require("@playwright/test");
const { readFileSync } = require("node:fs");
const { parseEnv } = require("node:util");

const testEnv = parseEnv(readFileSync("./.env.test", "utf8"));
Object.assign(process.env, testEnv);

// Safety guard: the E2E tests delete data, so refuse to run unless we are
// pointed at a database whose name ends in "_test".
const mongoUrl = process.env.MONGODB_URL;
if (!mongoUrl) {
	throw new Error("E2E aborted: MONGODB_URL is not set in .env.test");
}
const dbName = new URL(mongoUrl).pathname.slice(1); // "/acebook_test" -> "acebook_test"
if (!dbName.endsWith("_test")) {
	throw new Error(
		`E2E aborted: "${dbName}" doesn't look like a test database. ` +
			`Check MONGODB_URL in .env.test.`,
	);
}

// Dev servers use 3000 (API) and 5173 (frontend). E2E uses its own ports
// so both can run at the same time.
const API_PORT = 3100;
const FRONTEND_PORT = 5174;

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
		baseURL: `http://localhost:${FRONTEND_PORT}`,
		trace: "on-first-retry",
	},

	projects: [
		{
			name: "chromium",
			use: { ...require("@playwright/test").devices["Desktop Chrome"] },
		},
	],

	webServer: [
		{
			command: "npm run start:test",
			url: `http://localhost:${API_PORT}/posts`,
			env: { PORT: String(API_PORT) },
			timeout: 120_000,
			reuseExistingServer: false,
		},
		{
			command: `npm run dev --prefix ../frontend -- --port ${FRONTEND_PORT} --strictPort`,
			url: `http://localhost:${FRONTEND_PORT}`,
			// Overrides frontend/.env, which points at the dev API on 3000
			env: { VITE_BACKEND_URL: `http://localhost:${API_PORT}` },
			timeout: 120_000,
			reuseExistingServer: false,
		},
	],
});
