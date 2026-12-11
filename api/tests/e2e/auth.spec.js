const { test, expect } = require("@playwright/test");
const mongoose = require("mongoose");
const User = require("../../models/user");
const { DEFAULT_USER, signup, signupAndLogin } = require("./helpers");

test.describe("E2E Authentication", () => {
	test.beforeAll(async () => {
		await mongoose.connect(process.env.MONGODB_URL);
	});

	test.afterAll(async () => {
		await mongoose.connection.close();
	});

	test.beforeEach(async () => {
		await User.deleteMany({});
	});

	test("shows an error and stays on /login when the password is wrong", async ({
		page,
	}) => {
		await signup(page); 

		await page.getByLabel("Email or username:").fill(DEFAULT_USER.username);
		await page.getByLabel("Password:", { exact: true }).fill("wrong-password");
		await page.getByRole("button", { name: "Log In", exact: true }).click();

		await expect(page.getByRole("alert")).toBeVisible();
		await expect(page).toHaveURL(/\/login$/);

		const token = await page.evaluate(() => localStorage.getItem("token"));
		expect(token).toBeNull();
	});

	test("logging out clears the token and returns to signup", async ({
		page,
	}) => {
		await signupAndLogin(page);

		const tokenBefore = await page.evaluate(() =>
			localStorage.getItem("token"),
		);
		expect(tokenBefore).not.toBeNull();

		await page.getByRole("button", { name: "Log out" }).click();

		await expect(page).toHaveURL(/\/signup$/);

		const tokenAfter = await page.evaluate(() => localStorage.getItem("token"));
		expect(tokenAfter).toBeNull();
	});
});
