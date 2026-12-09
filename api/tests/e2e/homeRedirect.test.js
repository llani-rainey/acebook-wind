const { test, expect } = require("@playwright/test");
const mongoose = require("mongoose");
const User = require("../../models/user"); 
const Post = require("../../models/post");

async function signupAndLogin(page) {
  await page.goto("/signup");

  await page.getByLabel("Email:").fill("test@example.com");
  await page.getByLabel("Username:").fill("testuser");
  await page.getByLabel("Password:", { exact: true }).fill("password123");
  await page
    .getByLabel("Confirm Password:", { exact: true })
    .fill("password123");
  await page.getByRole("button", { name: "Create Account" }).click();

  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("Email or username:").fill("testuser");
  await page.getByLabel("Password:", { exact: true }).fill("password123");
  await page.getByRole("button", { name: "Log In", exact: true }).click();

  await expect(page).toHaveURL(/\/posts$/);
}

test.describe("E2E Homepage Redirect", () => {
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

  test("redirects an unauthenticated visitor from / to /signup", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.getByRole("heading", { name: "Signup" })).toBeVisible();
  });

  test("redirects an authenticated visitor from / to their feed", async ({
    page,
  }) => {
    await signupAndLogin(page);

    // Create a post through the UI so the feed has content to assert on
    await page.getByPlaceholder("Create post").fill("A post from the feed");
    await page.getByRole("button", { name: "Post" }).click();
    await expect(page.getByRole("article")).toContainText(
      "A post from the feed",
    );

    // The token in localStorage should send us straight back to posts
    await page.goto("/");

    await expect(page).toHaveURL(/\/posts$/);
    await expect(page.getByRole("article")).toContainText(
      "A post from the feed",
    );

    // Db check to see the user was actually created via the UI signup
    const users = await User.find();
    expect(users).toHaveLength(1);
    expect(users[0].username).toBe("testuser");
  });

  test("the signup page links to the login page", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveURL(/\/signup$/);

    // Exact match so we don't collide with the NavBar's "Log in" link
    await page
      .getByRole("link", {
        name: "Already have an account? Log in here",
        exact: true,
      })
      .click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Login" })).toBeVisible();
  });
});
