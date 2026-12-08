const app = require("../../app");
const supertest = require("supertest");
require("../mongodb_helper");
const User = require("../../models/user");
const argon2 = require("argon2");

describe("/tokens", () => {
  beforeAll(async () => {
    const hashedPassword = await argon2.hash("12345678")
    const user = new User({
      email: "auth-test@test.com",
      username: "authtest",
      password: hashedPassword,
    });

    // We need to use `await` so that the "beforeAll" setup function waits for
    // the asynchronous user.save() to be done before exiting.
    // Otherwise, the tests below could run without the user actually being
    // saved, causing tests to fail inconsistently.
    await user.save();
  });

  afterAll(async () => {
    await User.deleteMany({});
  });

  describe("when the identifier is an email", () => {
    test("returns a token when credentials are valid", async () => {
      const testApp = supertest(app);
      const response = await testApp
        .post("/tokens")
        .send({ identifier: "auth-test@test.com", password: "12345678" });

      expect(response.status).toEqual(201);
      expect(response.body.token).not.toEqual(undefined);
      expect(response.body.message).toEqual("OK");
    });

    test("doesn't return a token when the user doesn't exist", async () => {
      const testApp = supertest(app);
      const response = await testApp
        .post("/tokens")
        .send({ identifier: "non-existent@test.com", password: "1234" });

      expect(response.status).toEqual(401);
      expect(response.body.token).toEqual(undefined);
      expect(response.body.message).toEqual("User not found");
    });

    test("doesn't return a token when the wrong password is given", async () => {
      const testApp = supertest(app);
      const response = await testApp
        .post("/tokens")
        .send({ identifier: "auth-test@test.com", password: "1234" });

      expect(response.status).toEqual(401);
      expect(response.body.token).toEqual(undefined);
      expect(response.body.message).toEqual("Password incorrect");
    });
  });

  describe("when the identifier is a username", () => {
    test("returns a token when credentials are valid", async () => {
      const testApp = supertest(app);
      const response = await testApp
        .post("/tokens")
        .send({ identifier: "authtest", password: "12345678" });

      expect(response.status).toEqual(201);
      expect(response.body.token).not.toEqual(undefined);
      expect(response.body.message).toEqual("OK");
    });

    test("doesn't return a token when the wrong password is given", async () => {
      const testApp = supertest(app);
      const response = await testApp
        .post("/tokens")
        .send({ identifier: "authtest", password: "1234" });

      expect(response.status).toEqual(401);
      expect(response.body.token).toEqual(undefined);
      expect(response.body.message).toEqual("Password incorrect");
    });
  });

  describe("when the identifier is case-insensitive", () => {
    test("matches an email entered in capitals", async () => {
      const testApp = supertest(app);
      const response = await testApp
        .post("/tokens")
        .send({ identifier: "AUTH-TEST@test.com", password: "12345678" });

      expect(response.status).toEqual(201);
      expect(response.body.token).not.toEqual(undefined);
    });

    test("matches a username entered in capitals", async () => {
      const testApp = supertest(app);
      const response = await testApp
        .post("/tokens")
        .send({ identifier: "AuthTest", password: "12345678" });

      expect(response.status).toEqual(201);
      expect(response.body.token).not.toEqual(undefined);
    });

    test("matches an email with surrounding whitespace", async () => {
      const testApp = supertest(app);
      const response = await testApp
        .post("/tokens")
        .send({ identifier: "  auth-test@test.com  ", password: "12345678" });

      expect(response.status).toEqual(201);
      expect(response.body.token).not.toEqual(undefined);
    });
  });

  describe("when credentials are missing", () => {
    test("responds with a 400 when the identifier is missing", async () => {
      const testApp = supertest(app);
      const response = await testApp
        .post("/tokens")
        .send({ password: "12345678" });

      expect(response.status).toEqual(400);
      expect(response.body.message).toEqual("Missing credentials");
    });

    test("responds with a 400 when the password is missing", async () => {
      const testApp = supertest(app);
      const response = await testApp
        .post("/tokens")
        .send({ identifier: "auth-test@test.com" });

      expect(response.status).toEqual(400);
      expect(response.body.message).toEqual("Missing credentials");
    });
  });
});