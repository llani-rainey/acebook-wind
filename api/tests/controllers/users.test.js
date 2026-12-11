const request = require("supertest");
const path = require("path");
const fs = require("fs/promises");
const mongoose = require("mongoose");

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
      await fs.unlink(filePath).catch(() => { });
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

  // Tests for a friend's user page
  describe("GET /users/:id", () => {
    let viewer;
    let viewerToken;
    let target;

    beforeEach(async () => {
      viewer = await User.create({
        email: "viewer@email.com",
        password: "hashedpassword123",
        username: "viewer",
      });
      target = await User.create({
        email: "target@email.com",
        password: "hashedpassword123",
        username: "target",
        bio: "Keeps things moving",
        interests: "Spinning",
      });
      viewerToken = generateToken(viewer._id);
    });

    test("returns 200 and the requested user", async () => {
      const response = await request(app)
        .get(`/users/${target.id}`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.user.username).toBe("target");
      expect(response.body.user.bio).toBe("Keeps things moving");
      expect(response.body.user.interests).toBe("Spinning");
    });

    test("does not leak the password", async () => {
      const response = await request(app)
        .get(`/users/${target.id}`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.body.user.password).toBeUndefined();
    });

    test("reports isMe false and isFriend false for a stranger", async () => {
      const response = await request(app)
        .get(`/users/${target.id}`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.body.isMe).toBe(false);
      expect(response.body.isFriend).toBe(false);
    });

    test("reports isMe true when viewing your own profile", async () => {
      const response = await request(app)
        .get(`/users/${viewer.id}`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.body.isMe).toBe(true);
      expect(response.body.isFriend).toBe(false);
    });

    test("reports isFriend true once they are friends", async () => {
      await User.updateOne(
        { _id: viewer._id },
        { $addToSet: { friends: target._id } }
      );
      await User.updateOne(
        { _id: target._id },
        { $addToSet: { friends: viewer._id } }
      );

      const response = await request(app)
        .get(`/users/${target.id}`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.body.isFriend).toBe(true);
    });

    test("reports isFriend from their side of the friendship too", async () => {
      // Only the target has the viewer in their friends list
      await User.updateOne(
        { _id: target._id },
        { $addToSet: { friends: viewer._id } }
      );

      const response = await request(app)
        .get(`/users/${target.id}`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.body.isFriend).toBe(true);
    });

    test("returns 404 when the id is malformed", async () => {
      const response = await request(app)
        .get("/users/not-an-id")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.statusCode).toBe(404);
    });

    test("returns 404 when the id is valid but no such user exists", async () => {
      const response = await request(app)
        .get(`/users/${new mongoose.Types.ObjectId()}`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.statusCode).toBe(404);
    });

    test("returns 401 when no token is provided", async () => {
      const response = await request(app).get(`/users/${target.id}`);

      expect(response.statusCode).toBe(401);
    });

    test("/users/me still resolves to the current user, not a user with id 'me'", async () => {
      const response = await request(app)
        .get("/users/me")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.user.username).toBe("viewer");
      expect(response.body.isMe).toBeUndefined();
    });
  });

    // Tests for searching users
  describe("GET /users/search", () => {
    let searcher;
    let searcherToken;

    beforeEach(async () => {
      searcher = await User.create({
        email: "searcher@email.com",
        password: "hashedpassword123",
        username: "searcher",
      });
      await User.create({
        email: "debbie@email.com",
        password: "hashedpassword123",
        username: "desk_debbie",
      });
      await User.create({
        email: "terry@email.com",
        password: "hashedpassword123",
        username: "tower_terry",
      });
      searcherToken = generateToken(searcher._id);
    });

    test("returns users whose username contains the search text", async () => {
      const response = await request(app)
        .get("/users/search?q=deb")
        .set("Authorization", `Bearer ${searcherToken}`);

      expect(response.statusCode).toBe(200);
      const usernames = response.body.users.map((user) => user.username);
      expect(usernames).toEqual(["desk_debbie"]);
    });

    test("is case-insensitive", async () => {
      const response = await request(app)
        .get("/users/search?q=DEB")
        .set("Authorization", `Bearer ${searcherToken}`);

      const usernames = response.body.users.map((user) => user.username);
      expect(usernames).toEqual(["desk_debbie"]);
    });

    test("does not include the logged-in user", async () => {
      const response = await request(app)
        .get("/users/search?q=searcher")
        .set("Authorization", `Bearer ${searcherToken}`);

      expect(response.body.users).toEqual([]);
    });

    test("only returns public fields", async () => {
      const response = await request(app)
        .get("/users/search?q=deb")
        .set("Authorization", `Bearer ${searcherToken}`);

      const user = response.body.users[0];
      expect(user.username).toBe("desk_debbie");
      expect(user._id).toBeDefined();
      expect(user.email).toBeUndefined();
      expect(user.password).toBeUndefined();
    });

    test("returns an empty list when nothing matches", async () => {
      const response = await request(app)
        .get("/users/search?q=nobody")
        .set("Authorization", `Bearer ${searcherToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.users).toEqual([]);
    });

    test("returns an empty list for an empty search", async () => {
      const response = await request(app)
        .get("/users/search?q=")
        .set("Authorization", `Bearer ${searcherToken}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.users).toEqual([]);
    });

    test("treats special characters as normal text", async () => {
      const response = await request(app)
        .get("/users/search?q=.*")
        .set("Authorization", `Bearer ${searcherToken}`);

      expect(response.body.users).toEqual([]);
    });

    test("returns a new token", async () => {
      const response = await request(app)
        .get("/users/search?q=deb")
        .set("Authorization", `Bearer ${searcherToken}`);

      expect(response.body.token).toBeDefined();
    });

    test("returns 401 when no token is provided", async () => {
      const response = await request(app).get("/users/search?q=deb");

      expect(response.statusCode).toBe(401);
    });
  });

  // Tests for profile pictures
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

