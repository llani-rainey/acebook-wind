const { test, expect } = require("@playwright/test");
const mongoose = require("mongoose");
const User = require("../../models/user");
const Post = require("../../models/post");
const Comment = require("../../models/comment");
const { DEFAULT_USER, signupAndLogin } = require("./helpers");

test.describe("E2E Comments", () => {
	test.beforeAll(async () => {
		await mongoose.connect(process.env.MONGODB_URL);
	});

	test.afterAll(async () => {
		await mongoose.connection.close();
	});

	test.beforeEach(async () => {
		await User.deleteMany({});
		await Post.deleteMany({});
		await Comment.deleteMany({});
	});

	test("making a comment persists after reload", async ({ page }) => {
		await signupAndLogin(page);

		const user = await User.findOne({ email: DEFAULT_USER.email });
		await Post.create({ message: "Test Post Message", author: user._id });
		await page.reload();

		const commentInput = page.getByLabel("Write a comment");
		await commentInput.fill("Test comment");

		const submitComment = page
			.getByRole("region", { name: "Comments" })
			.getByRole("button", { name: "Comment" });

		await submitComment.click();

		const commentBody = page.locator(".comment-body");
		await expect(commentBody).toHaveText("Test comment");
		await expect(commentInput).toHaveValue("");

		await page.reload();

		await expect(commentBody).toHaveText("Test comment");
		await expect(commentInput).toHaveValue("");
	});

	test("editing your own comment", async ({ page }) => {
		await signupAndLogin(page);

		const user = await User.findOne({ email: DEFAULT_USER.email });
		const post = await Post.create({
			message: "Test Post Message",
			author: user._id,
		});

		await Comment.create({
			body: "Test comment",
			author: user._id,
			post: post._id,
		});

		await page.reload();

		const editButton = page.getByRole("button", { name: "Edit" });
		await editButton.click();

		await page.getByLabel("Edit comment").fill("Edited comment");

		const saveButton = page.getByRole("button", { name: "Save" });
		await saveButton.click();

		const commentBody = page.locator(".comment-body");
		await expect(commentBody).toContainText("Edited comment");

		await page.reload();

		await expect(commentBody).toContainText("Edited comment");
	});
});
