const { test, expect } = require("@playwright/test");
const mongoose = require("mongoose");
const User = require("../../models/user");
const Post = require("../../models/post");
const { DEFAULT_USER, signupAndLogin } = require("./helpers");

test.describe("E2E Like post", () => {
	test.beforeAll(async () => {
		await mongoose.connect(process.env.MONGODB_URL);
	});

	test.afterAll(async () => {
		await mongoose.connection.close();
	});

	test.beforeEach(async () => {
		await User.deleteMany({});
		await Post.deleteMany({});
	});

	test("liking a post persists after reload", async ({ page }) => {
		await signupAndLogin(page);

		const user = await User.findOne({ email: DEFAULT_USER.email });
		await Post.create({ message: "Test Message", author: user._id });
		await page.reload();

		const likeButton = page.getByRole("button", { name: "Like post" });
		await expect(likeButton).toHaveAttribute("aria-label", "Like post");

		const likeCounter = page.locator(".like-counter");
		await expect(likeCounter).toHaveCount(0);

		await likeButton.click();
		await expect(likeButton).toHaveAttribute("aria-label", "Unlike post");
		await expect(likeCounter).toHaveText("1");

		await page.reload();

		await expect(likeButton).toHaveAttribute("aria-label", "Unlike post");
		await expect(likeCounter).toHaveText("1");
	});
});
