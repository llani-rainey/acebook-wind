const request = require("supertest");

const app = require("../../app");
const User = require("../../models/user");
const argon2 = require("argon2");

require("../mongodb_helper");

describe("/users", () => {
  beforeEach(async () => {
    await User.deleteMany({});
  });

  describe("POST, when email, username and password are provided", () => {
    test("the response code is 201", async () => {
      const response = await request(app)
        .post("/users")
        .send({ email: "poppy@email.com", password: "1234", username: "shrimponthebarbie" });

      expect(response.statusCode).toBe(201);
    });

    test("a user is created", async () => {
      await request(app)
        .post("/users")
        .send({ email: "scarconstt@email.com", password: "1234", username: "crikeymate" });

      const newUser = await User.findOne({ email: "scarconstt@email.com" });
      expect(newUser.username).toBe("crikeymate");
    });

    test("the passwords are stored as a hash", async () => {
      await request(app)
        .post("/users")
        .send({ email: "hashed@email.com", password: "1234", username: "bobbie123"});

      const users = await User.find();
      const user = users[users.length - 1];

      const result = await argon2.verify(user.password, "1234");
      expect(result).toBe(true)
    });
  });

  describe("POST, when password is missing", () => {
    test("response code is 400", async () => {
      const response = await request(app)
        .post("/users")
        .send({ email: "skye@email.com", username: "Bobbie" });

      expect(response.statusCode).toBe(400);
    });

    test("does not create a user", async () => {
      await request(app).post("/users").send({ email: "skye@email.com", username: "skye" });

      const users = await User.find();
      expect(users.length).toEqual(0);
    });
  });

  describe("POST, when email is missing", () => {
    test("response code is 400", async () => {
      const response = await request(app)
        .post("/users")
        .send({ username: "Bobbie", password: "1234" });

      expect(response.statusCode).toBe(400);
    });

    test("does not create a user", async () => {
      await request(app).post("/users").send({ username: "treeman", password: "1234" });

      const users = await User.find();
      expect(users.length).toEqual(0);
    });
  });

  describe("POST, when username is missing", () => {
    test("response code is 400", async () => {
        const response = await request(app)
        .post("/users")
        .send({ password: "1234", email: "bob@example.com"});

        expect(response.statusCode).toBe(400);
    });
    test("does not create a user", async () => {
        await request(app).post("/users").send({ password: "1234", email: "bob@example.com" });

        const users = await User.find();
        expect(users.length).toEqual(0);
    });
  });
});

