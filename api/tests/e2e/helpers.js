const { expect } = require("@playwright/test");

const DEFAULT_USER = {
	email: "test@example.com",
	username: "testuser",
	password: "password123",
};

async function signup(page, user = DEFAULT_USER) {
	await page.goto("/signup");

	await page.getByLabel("Email:").fill(user.email);
	await page.getByLabel("Username:").fill(user.username);
	await page.getByLabel("Password:", { exact: true }).fill(user.password);
	await page
		.getByLabel("Confirm Password:", { exact: true })
		.fill(user.password);
	await page.getByRole("button", { name: "Create Account" }).click();

	await expect(page).toHaveURL(/\/login$/);
}

async function login(page, user = DEFAULT_USER) {
	await page.getByLabel("Email or username:").fill(user.username);
	await page.getByLabel("Password:", { exact: true }).fill(user.password);

	// Start listening before clicking, so we can't miss the response
	const postsLoaded = page.waitForResponse(
		(res) => res.url().endsWith("/posts") && res.request().method() === "GET",
	);

	await page.getByRole("button", { name: "Log In", exact: true }).click();
	await postsLoaded;

	await expect(page).toHaveURL(/\/posts$/);
}

async function signupAndLogin(page, user = DEFAULT_USER) {
	await signup(page, user);
	await login(page, user);
}

module.exports = { DEFAULT_USER, signup, login, signupAndLogin };
