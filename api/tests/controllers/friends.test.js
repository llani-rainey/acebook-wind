const request = require("supertest");
const JWT = require("jsonwebtoken");
const mongoose = require("mongoose");

const app = require("../../app");
const User = require("../../models/user");

require("../mongodb_helper");

const secret = process.env.JWT_SECRET;

function createToken(userId) {
  return JWT.sign(
    {
      sub: userId,
      iat: Math.floor(Date.now() / 1000) - 5 * 60,
      exp: Math.floor(Date.now() / 1000) + 10 * 60,
    },
    secret,
  );
}

let me;
let friend;
let other;
let token;

describe("/friends", () => {
  beforeEach(async () => {
    await User.deleteMany({});

    me = await User.create({
      email: "friend-test@test.com",
      password: "12345678",
      username: "friendtest",
    });

    friend = await User.create({
      email: "friend-one@test.com",
      password: "12345678",
      username: "friendone",
    });

    other = await User.create({
      email: "friend-two@test.com",
      password: "12345678",
      username: "friendtwo",
    });

    token = createToken(me.id);
  });

  afterEach(async () => {
    await User.deleteMany({});
  });

  // testing whether friends appear on both sides
  describe("POST /friends/:id with a valid token", () => {
    test("responds with a 201", async () => {
      const response = await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(201);
    });

    test("adds the friend to my friends list", async () => {
      await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const updatedMe = await User.findById(me.id);
      expect(updatedMe.friends.map(String)).toEqual([String(friend.id)]);
    });

    test("adds me to their friends list", async () => {
      await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const updatedFriend = await User.findById(friend.id);
      expect(updatedFriend.friends.map(String)).toEqual([String(me.id)]);
    });

    test("returns the friend's public details", async () => {
      const response = await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.body.message).toEqual("Friend added");
      expect(response.body.friend.username).toEqual("friendone");
      expect(response.body.friend.profileImage).toBe("/images/fanStock.jpg");
    });

    test("does not leak the friend's password or email", async () => {
      const response = await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.body.friend.password).toBeUndefined();
      expect(response.body.friend.email).toBeUndefined();
    });

    test("leaves a bystander's friends list untouched", async () => {
      await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const updatedOther = await User.findById(other.id);
      expect(updatedOther.friends).toHaveLength(0);
    });

    test("returns a new token", async () => {
      const response = await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const newPayload = JWT.decode(response.body.token, secret);
      const oldPayload = JWT.decode(token, secret);
      expect(newPayload.iat > oldPayload.iat).toEqual(true);
    });

    // Tests for self-adding and duplicate friends
    test("responds with a 400 when adding yourself", async () => {
      const response = await request(app)
        .post(`/friends/${me.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(400);
      expect(response.body.message).toEqual("You can't add yourself as a friend");
    });

    test("doesn't add yourself to your own friends list", async () => {
      await request(app)
        .post(`/friends/${me.id}`)
        .set("Authorization", `Bearer ${token}`);

      const updatedMe = await User.findById(me.id);
      expect(updatedMe.friends).toHaveLength(0);
    });

    test("responds with a 409 when already friends", async () => {
      await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const response = await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(409);
      expect(response.body.message).toEqual("You are already friends");
    });

    test("doesn't create a duplicate friendship", async () => {
      await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);
      await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const updatedMe = await User.findById(me.id);
      const updatedFriend = await User.findById(friend.id);
      expect(updatedMe.friends).toHaveLength(1);
      expect(updatedFriend.friends).toHaveLength(1);
    });
  });

  // tests friend removal
  describe("DELETE /friends/:id, with a valid token", () => {
    beforeEach(async () => {
      await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);
    });

    test("responds with a 200", async () => {
      const response = await request(app)
        .delete(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);
    });

    test("removes them from my friends list", async () => {
      await request(app)
        .delete(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const updatedMe = await User.findById(me.id);
      expect(updatedMe.friends).toHaveLength(0);
    });

    test("removes me from their friends list (reciprocal)", async () => {
      await request(app)
        .delete(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const updatedFriend = await User.findById(friend.id);
      expect(updatedFriend.friends).toHaveLength(0);
    });

    test("returns the removed friend's public details", async () => {
      const response = await request(app)
        .delete(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.body.message).toEqual("Friend removed");
      expect(response.body.friend.username).toEqual("friendone");
    });

    test("is idempotent when they weren't a friend", async () => {
      await request(app)
        .delete(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const response = await request(app)
        .delete(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);
    });

    test("returns a new token", async () => {
      const response = await request(app)
        .delete(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const newPayload = JWT.decode(response.body.token, secret);
      const oldPayload = JWT.decode(token, secret);
      expect(newPayload.iat > oldPayload.iat).toEqual(true);
    });
  });

  // Tests for GET requests
  describe("GET /friends, with a valid token", () => {
    test("responds with a 200", async () => {
      const response = await request(app)
        .get("/friends")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);
    });

    test("returns an empty list when there are no friends", async () => {
      const response = await request(app)
        .get("/friends")
        .set("Authorization", `Bearer ${token}`);

      expect(response.body.friends).toEqual([]);
    });

    test("returns my friends with their public details", async () => {
      await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);
      await request(app)
        .post(`/friends/${other.id}`)
        .set("Authorization", `Bearer ${token}`);

      const response = await request(app)
        .get("/friends")
        .set("Authorization", `Bearer ${token}`);

      expect(response.body.friends).toHaveLength(2);
      const usernames = response.body.friends.map((f) => f.username);
      expect(usernames).toContain("friendone");
      expect(usernames).toContain("friendtwo");
    });

    test("does not leak a friend's password or email", async () => {
      await request(app)
        .post(`/friends/${friend.id}`)
        .set("Authorization", `Bearer ${token}`);

      const response = await request(app)
        .get("/friends")
        .set("Authorization", `Bearer ${token}`);

      const returned = response.body.friends[0];
      expect(returned.password).toBeUndefined();
      expect(returned.email).toBeUndefined();
    });

    test("returns a new token", async () => {
      const response = await request(app)
        .get("/friends")
        .set("Authorization", `Bearer ${token}`);

      const newPayload = JWT.decode(response.body.token, secret);
      const oldPayload = JWT.decode(token, secret);
      expect(newPayload.iat > oldPayload.iat).toEqual(true);
    });
  });

  // tests for missing token and bad requests
  describe("when the friend id is invalid", () => {
    test("responds with a 404 for a malformed id", async () => {
      const response = await request(app)
        .post("/friends/not-an-id")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(404);
    });

    test("responds with a 404 for a valid id that doesn't exist", async () => {
      const response = await request(app)
        .post(`/friends/${new mongoose.Types.ObjectId()}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(404);
    });
  });

  describe("when the token is missing", () => {
    test("responds with a 401 on GET", async () => {
      const response = await request(app).get("/friends");
      expect(response.status).toEqual(401);
    });

    test("responds with a 401 on POST", async () => {
      const response = await request(app).post(`/friends/${friend.id}`);
      expect(response.status).toEqual(401);
    });

    test("responds with a 401 on DELETE", async () => {
      const response = await request(app).delete(`/friends/${friend.id}`);
      expect(response.status).toEqual(401);
    });

    test("does not create a friendship without a token", async () => {
      await request(app).post(`/friends/${friend.id}`);

      const updatedMe = await User.findById(me.id);
      expect(updatedMe.friends).toHaveLength(0);
    });
  });
});


