const { test, expect } = require("@playwright/test");

test.describe("E2E Protected pages", () => {
	test("redirects a logged-out visitor from /posts to login", async ({
		page,
	}) => {
		await page.goto("/posts");
		await expect(page).toHaveURL(/\/login$/);
	});

    test("redirects a logged-out visitor from /news to login", async ({
		page,
	}) => {
		await page.goto("/news");
		await expect(page).toHaveURL(/\/login$/);
	});
});
