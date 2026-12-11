const request = require("supertest");
const path = require("path");
const fs = require("fs/promises");

const app = require("../../app");
const User = require("../../models/user");
const argon2 = require("argon2");
const { generateToken } = require("../../lib/token");

require("../mongodb_helper");

describe("/users", () => {
  const uploadedFiles = [];

  beforeEach(async () => {
    await User.deleteMany({});
  });

  afterAll(async () => {
    for (const filePath of uploadedFiles) {
      await fs.unlink(filePath).catch(() => {});
    }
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
        .send({ email: "hashed@email.com", password: "1234", username: "bobbie123" });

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
        .send({ password: "1234", email: "bob@example.com" });

      expect(response.statusCode).toBe(400);
    });
    test("does not create a user", async () => {
      await request(app).post("/users").send({ password: "1234", email: "bob@example.com" });

      const users = await User.find();
      expect(users.length).toEqual(0);
    });
  });

  describe("GET /users/me", () => {
    test("returns 200 and the current user without password when a valid token is provided", async () => {
      const user = await User.create({
        email: "profile@email.com",
        password: "hashedpassword123",
        username: "profileuser",
      });
      const token = generateToken(user._id);

      const response = await request(app)
        .get("/users/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.user.username).toBe("profileuser");
      expect(response.body.user.email).toBe("profile@email.com");
      expect(response.body.user.profileImage).toBe("/images/fanStock.jpg");
      expect(response.body.user.password).toBeUndefined();
    });

    test("returns 401 when no token is provided", async () => {
      const response = await request(app).get("/users/me");

      expect(response.statusCode).toBe(401);
    });
  });

  describe("PATCH /users/me/profile-image", () => {
    test("uploads a valid image, saves to /uploads, and updates profileImage", async () => {
      const user = await User.create({
        email: "avatar@email.com",
        password: "hashedpassword123",
        username: "avataruser",
      });
      const token = generateToken(user._id);

      // Minimal valid 1x1 PNG buffer
      const validPngBuffer = Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        "base64"
      );

      const response = await request(app)
        .patch("/users/me/profile-image")
        .set("Authorization", `Bearer ${token}`)
        .attach("profileImage", validPngBuffer, "avatar.png");

      expect(response.statusCode).toBe(200);
      expect(response.body.user.profileImage).toMatch(/^\/uploads\/.+\.png$/);
      expect(response.body.user.password).toBeUndefined();

      // Track file for afterAll cleanup and verify it exists on disk
      const diskPath = path.join(process.cwd(), response.body.user.profileImage);
      uploadedFiles.push(diskPath);
      const stat = await fs.stat(diskPath);
      expect(stat.isFile()).toBe(true);

      // Verify DB was updated
      const updatedUser = await User.findById(user._id);
      expect(updatedUser.profileImage).toBe(response.body.user.profileImage);
    });

    test("returns 400 when a non-image file is uploaded", async () => {
      const user = await User.create({
        email: "badfile@email.com",
        password: "hashedpassword123",
        username: "badfileuser",
      });
      const token = generateToken(user._id);

      const fakeImageBuffer = Buffer.from("not a real image");

      const response = await request(app)
        .patch("/users/me/profile-image")
        .set("Authorization", `Bearer ${token}`)
        .attach("profileImage", fakeImageBuffer, "fake.png");

      expect(response.statusCode).toBe(400);
      expect(response.body.message).toMatch(/invalid file type/i);
    });

    test("returns 400 when no file is attached", async () => {
      const user = await User.create({
        email: "nofile@email.com",
        password: "hashedpassword123",
        username: "nofileuser",
      });
      const token = generateToken(user._id);

      const response = await request(app)
        .patch("/users/me/profile-image")
        .set("Authorization", `Bearer ${token}`);

      expect(response.statusCode).toBe(400);
    });

    test("returns 401 when no token is provided", async () => {
      const response = await request(app).patch("/users/me/profile-image");

      expect(response.statusCode).toBe(401);
    });
  });

  describe("GET /users/:id", () => {
    let profileUser;
    let profileToken;

    beforeEach(async () => {
      profileUser = await User.create({
        email: "publicprofile@email.com",
        password: "hashedpassword123",
        username: "publicprofile",
        bio: "Hello, this is my bio",
        interests: "Chess, reading and coding",
      });

      profileToken = generateToken(profileUser._id);
    });

    test("returns the selected user's public profile information", async () => {
      const response = await request(app)
        .get(`/users/${profileUser._id}`)
        .set("Authorization", `Bearer ${profileToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.user.username).toBe("publicprofile");
      expect(response.body.user.bio).toBe("Hello, this is my bio");
      expect(response.body.user.interests).toBe("Chess, reading and coding");
      expect(response.body.user.password).toBeUndefined();
      expect(response.body.user.email).toBeUndefined();
    });

    test("returns 400 for an invalid user ID", async () => {
      const response = await request(app)
        .get("/users/not-a-valid-id")
        .set("Authorization", `Bearer ${profileToken}`);

      expect(response.statusCode).toBe(400);
    });

    test("returns 404 when the user does not exist", async () => {
      const missingId = new (require("mongoose").Types.ObjectId)();

      const response = await request(app)
        .get(`/users/${missingId}`)
        .set("Authorization", `Bearer ${profileToken}`);

      expect(response.statusCode).toBe(404);
    });
  });

  describe("PATCH /users/me/bio", () => {
    let bioUser;
    let bioToken;

    beforeEach(async () => {
      bioUser = await User.create({
        email: "biouser@email.com",
        password: "hashedpassword123",
        username: "biouser",
      });

      bioToken = generateToken(bioUser._id);
    });

    test("updates the logged-in user's bio", async () => {
      const response = await request(app)
        .patch("/users/me/bio")
        .set("Authorization", `Bearer ${bioToken}`)
        .send({ bio: "  My updated bio  " });

      expect(response.statusCode).toBe(200);
      expect(response.body.user.bio).toBe("My updated bio");

      const updatedUser = await User.findById(bioUser._id);
      expect(updatedUser.bio).toBe("My updated bio");
    });

    test("returns 400 when the bio is not a string", async () => {
      const response = await request(app)
        .patch("/users/me/bio")
        .set("Authorization", `Bearer ${bioToken}`)
        .send({ bio: 123 });

      expect(response.statusCode).toBe(400);
    });

    test("returns 401 without an authentication token", async () => {
      const response = await request(app)
        .patch("/users/me/bio")
        .send({ bio: "An unauthorised update" });

      expect(response.statusCode).toBe(401);
    });
  });

});

