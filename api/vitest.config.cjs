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
		coverage: {
			// Only measure application code. This is an allow-list, so tests/,
			// db/seed.js and index.js are left out automatically.
			include: [
				"app.js",
				"controllers/**/*.js",
				"models/**/*.js",
				"middleware/**/*.js",
				"lib/**/*.js",
				"routes/**/*.js",
			],
			reporter: ["text", "html"],
		},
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
