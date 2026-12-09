const { test, expect } = require("@playwright/test");
const mongoose = require("mongoose");
const User = require("../../models/user");
const Post = require("../../models/post");

test.describe("E2E Signup, Login, and Post Creation", () => {
  test.beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URL);
  });

  test.afterAll(async () => {
    await mongoose.connection.close();
  });

  // Wipes state before every test rather than after, so a failed test doesn't
  // leave behind entries for the next run
  test.beforeEach(async () => {
    await User.deleteMany({});
    await Post.deleteMany({});
  });

  test("should signup, login, create post, and view post", async ({ page }) => {
    // 1. Signup through the UI
    await page.goto("/signup");

    await page.getByLabel("Email:").fill("test@example.com");
    await page.getByLabel("Username:").fill("testuser");
    await page.getByLabel("Password:", { exact: true }).fill("password123");
    await page
      .getByLabel("Confirm Password:", { exact: true })
      .fill("password123");
    await page.getByRole("button", { name: "Create Account" }).click();

    // SignupPage navigates to /login on success
    await expect(page).toHaveURL(/\/login$/);

    // 2. Login. We log in with the username rather than the email to cover
    // the identifier box accepting either.
    await page.getByLabel("Email or username:").fill("testuser");
    await page.getByLabel("Password:", { exact: true }).fill("password123");
    await page.getByRole("button", { name: "Log In", exact: true }).click();

    // LoginPage navigates to /posts on success
    await expect(page).toHaveURL(/\/posts$/);

    // 3. Create a post
    await page.getByPlaceholder("Create post").fill("This is a test post");
    await page.getByRole("button", { name: "Post" }).click();

    // 4. The post is rendered in the feed
    const post = page.getByRole("article");
    await expect(post).toHaveCount(1);
    await expect(post).toContainText("This is a test post");

    // 5. Db check to see if it updated
    const posts = await Post.find();
    expect(posts).toHaveLength(1);
    expect(posts[0].message).toBe("This is a test post");
  });
});
