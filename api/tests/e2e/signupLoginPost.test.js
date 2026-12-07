const { test, expect } = require("@playwright/test");
const mongoose = require("mongoose");
const User = require("../../models/user");
const Post = require("../../models/post");

// The Playwright process connects to the test database directly so it can
// reset state between tests. The API server connects to the same database
// because it is started with `npm run start:test` (see playwright.config.js).
//
// The browser itself is pointed at the frontend dev server (see `use.baseURL`
// in playwright.config.js), so this drives the real React UI end to end.
test.describe("E2E Signup, Login, and Post Creation", () => {
  test.beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URL);
  });

  test.afterAll(async () => {
    await mongoose.connection.close();
  });

  // Wipe state before every test rather than after, so a failed test doesn't
  // leave the database dirty for the next run.
  test.beforeEach(async () => {
    await User.deleteMany({});
    await Post.deleteMany({});
  });

  test("should signup, login, create post, and view post", async ({ page }) => {
    // 1. Signup through the UI
    await page.goto("/signup");

    await page.getByLabel("Email:").fill("test@example.com");
    await page.getByLabel("Username:").fill("testuser");
    await page.getByLabel("Password:").fill("password123");
    await page.getByRole("button", { name: "Submit" }).click();

    // SignupPage navigates to /login on success
    await expect(page).toHaveURL(/\/login$/);

    // 2. Login through the UI
    await page.getByLabel("Email:").fill("test@example.com");
    await page.getByLabel("Username:").fill("testuser");
    await page.getByLabel("Password:").fill("password123");
    await page.getByRole("button", { name: "Submit" }).click();

    // LoginPage stores the token and navigates to /posts on success
    await expect(page).toHaveURL(/\/posts$/);

    // 3. Create a post
    await page.getByPlaceholder("Create post").fill("This is a test post");
    await page.getByRole("button", { name: "Post" }).click();

    // 4. The post is rendered in the feed
    const post = page.getByRole("article");
    await expect(post).toHaveCount(1);
    await expect(post).toHaveText("This is a test post");

    // 5. Sanity check that it really landed in the test database
    const posts = await Post.find();
    expect(posts).toHaveLength(1);
    expect(posts[0].message).toBe("This is a test post");
  });
});
