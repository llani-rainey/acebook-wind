const request = require("supertest");
const JWT = require("jsonwebtoken");
const mongoose = require("mongoose");

const app = require("../../app");
const Post = require("../../models/post");
const User = require("../../models/user");
const Comment = require("../../models/comment");

require("../mongodb_helper");

const secret = process.env.JWT_SECRET;

function createToken(userId) {
  return JWT.sign(
    {
      sub: userId,
      iat: Math.floor(Date.now() / 1000) - 5 * 60,
      exp: Math.floor(Date.now() / 1000) + 10 * 60,
    },
    secret
  );
}

describe("/posts/:id/comments", () => {
  let user;
  let token;
  let post;

  beforeEach(async () => {
    await User.deleteMany({});
    await Post.deleteMany({});
    await Comment.deleteMany({});

    user = await new User({
      email: "comment-test@test.com",
      password: "12345678",
      username: "commenttest",
    }).save();
    token = createToken(user.id);
    post = await new Post({
      message: "A post to comment on",
      author: user._id,
    }).save();
  });

  afterAll(async () => {
    await User.deleteMany({});
    await Post.deleteMany({});
    await Comment.deleteMany({});
  });

  describe("POST, when a valid token is present", () => {
    test("responds with a 201 and creates the comment", async () => {
      const response = await request(app)
        .post(`/posts/${post.id}/comments`)
        .set("Authorization", `Bearer ${token}`)
        .send({ body: "Nice post!" });

      expect(response.status).toEqual(201);

      const comments = await Comment.find();
      expect(comments.length).toEqual(1);
      expect(comments[0].body).toEqual("Nice post!");
      expect(comments[0].post.toString()).toEqual(post.id);
    });

    test("sets the author to the logged in user", async () => {
      const response = await request(app)
        .post(`/posts/${post.id}/comments`)
        .set("Authorization", `Bearer ${token}`)
        .send({ body: "Nice post!" });

      const comments = await Comment.find();
      expect(comments[0].author.toString()).toEqual(user.id);
      expect(response.body.comment.author.username).toEqual("commenttest");
    });

    test("ignores an author supplied in the request body", async () => {
      const otherId = new mongoose.Types.ObjectId();
      await request(app)
        .post(`/posts/${post.id}/comments`)
        .set("Authorization", `Bearer ${token}`)
        .send({ body: "Sneaky", author: otherId });

      const comments = await Comment.find();
      expect(comments[0].author.toString()).toEqual(user.id);
    });

    test("returns a new token", async () => {
      const response = await request(app)
        .post(`/posts/${post.id}/comments`)
        .set("Authorization", `Bearer ${token}`)
        .send({ body: "Nice post!" });

      const newPayload = JWT.decode(response.body.token, secret);
      const oldPayload = JWT.decode(token, secret);
      expect(newPayload.iat > oldPayload.iat).toEqual(true);
    });

    test("responds with a 400 when the body is empty", async () => {
      const response = await request(app)
        .post(`/posts/${post.id}/comments`)
        .set("Authorization", `Bearer ${token}`)
        .send({ body: "   " });

      expect(response.status).toEqual(400);
      expect(await Comment.countDocuments()).toEqual(0);
    });

    test("responds with a 400 and message when the body is too long", async () => {
      const response = await request(app)
        .post(`/posts/${post.id}/comments`)
        .set("Authorization", `Bearer ${token}`)
        .send({ body: "a".repeat(501) });

      expect(response.status).toEqual(400);
      expect(response.body.message).toEqual(
        "Comment cannot be longer than 500 characters"
      );
    });

    test("responds with a 404 when the post does not exist", async () => {
      const missingId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .post(`/posts/${missingId}/comments`)
        .set("Authorization", `Bearer ${token}`)
        .send({ body: "Hello?" });

      expect(response.status).toEqual(404);
      expect(await Comment.countDocuments()).toEqual(0);
    });

    test("responds with a 404 when the post id is invalid", async () => {
      const response = await request(app)
        .post(`/posts/not-an-id/comments`)
        .set("Authorization", `Bearer ${token}`)
        .send({ body: "Hello?" });

      expect(response.status).toEqual(404);
    });
  });

  describe("POST, when token is missing", () => {
    test("responds with a 401 and does not create a comment", async () => {
      const response = await request(app)
        .post(`/posts/${post.id}/comments`)
        .send({ body: "Nice post!" });

      expect(response.status).toEqual(401);
      expect(await Comment.countDocuments()).toEqual(0);
    });
  });

  describe("GET, when a valid token is present", () => {
    test("returns the post's comments oldest first with author usernames", async () => {
      await new Comment({
        body: "First",
        author: user._id,
        post: post._id,
        createdAt: new Date("2026-01-01"),
      }).save();
      await new Comment({
        body: "Second",
        author: user._id,
        post: post._id,
        createdAt: new Date("2026-01-02"),
      }).save();

      const response = await request(app)
        .get(`/posts/${post.id}/comments`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);
      const bodies = response.body.comments.map((c) => c.body);
      expect(bodies).toEqual(["First", "Second"]);
      expect(response.body.comments[0].author.username).toEqual("commenttest");
    });

    test("does not leak the author's password or email", async () => {
      await new Comment({ body: "Hi", author: user._id, post: post._id }).save();

      const response = await request(app)
        .get(`/posts/${post.id}/comments`)
        .set("Authorization", `Bearer ${token}`);

      const author = response.body.comments[0].author;
      expect(author.password).toBeUndefined();
      expect(author.email).toBeUndefined();
    });

    test("only returns comments for that post", async () => {
      const otherPost = await new Post({
        message: "Other",
        author: user._id,
      }).save();
      await new Comment({ body: "Mine", author: user._id, post: post._id }).save();
      await new Comment({
        body: "Not mine",
        author: user._id,
        post: otherPost._id,
      }).save();

      const response = await request(app)
        .get(`/posts/${post.id}/comments`)
        .set("Authorization", `Bearer ${token}`);

      const bodies = response.body.comments.map((c) => c.body);
      expect(bodies).toEqual(["Mine"]);
    });

    test("returns a new token", async () => {
      const response = await request(app)
        .get(`/posts/${post.id}/comments`)
        .set("Authorization", `Bearer ${token}`);

      const newPayload = JWT.decode(response.body.token, secret);
      const oldPayload = JWT.decode(token, secret);
      expect(newPayload.iat > oldPayload.iat).toEqual(true);
    });

    test("responds with a 404 when the post does not exist", async () => {
      const missingId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/posts/${missingId}/comments`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(404);
    });
  });

  describe("GET, when token is missing", () => {
    test("responds with a 401", async () => {
      const response = await request(app).get(`/posts/${post.id}/comments`);

      expect(response.status).toEqual(401);
    });
  });

  describe("editing and deleting", () => {
    let comment;
    let otherUser;
    let otherToken;

    beforeEach(async () => {
      comment = await new Comment({
        body: "Original",
        author: user._id,
        post: post._id,
      }).save();
      otherUser = await new User({
        email: "other-commenter@test.com",
        password: "12345678",
        username: "othercommenter",
      }).save();
      otherToken = createToken(otherUser.id);
    });

    describe("PATCH /posts/:id/comments/:commentId", () => {
      test("lets the author edit their comment", async () => {
        const response = await request(app)
          .patch(`/posts/${post.id}/comments/${comment.id}`)
          .set("Authorization", `Bearer ${token}`)
          .send({ body: "Edited" });

        expect(response.status).toEqual(200);
        expect(response.body.comment.body).toEqual("Edited");
        expect(response.body.comment.author.username).toEqual("commenttest");
        expect((await Comment.findById(comment.id)).body).toEqual("Edited");
      });

      test("returns a new token", async () => {
        const response = await request(app)
          .patch(`/posts/${post.id}/comments/${comment.id}`)
          .set("Authorization", `Bearer ${token}`)
          .send({ body: "Edited" });

        const newPayload = JWT.decode(response.body.token, secret);
        const oldPayload = JWT.decode(token, secret);
        expect(newPayload.iat > oldPayload.iat).toEqual(true);
      });

      test("responds with a 403 when editing someone else's comment", async () => {
        const response = await request(app)
          .patch(`/posts/${post.id}/comments/${comment.id}`)
          .set("Authorization", `Bearer ${otherToken}`)
          .send({ body: "Hijacked" });

        expect(response.status).toEqual(403);
        expect((await Comment.findById(comment.id)).body).toEqual("Original");
      });

      test("responds with a 400 when the new body is blank", async () => {
        const response = await request(app)
          .patch(`/posts/${post.id}/comments/${comment.id}`)
          .set("Authorization", `Bearer ${token}`)
          .send({ body: "   " });

        expect(response.status).toEqual(400);
        expect((await Comment.findById(comment.id)).body).toEqual("Original");
      });

      test("responds with a 400 and message when the new body is too long", async () => {
        const response = await request(app)
          .patch(`/posts/${post.id}/comments/${comment.id}`)
          .set("Authorization", `Bearer ${token}`)
          .send({ body: "a".repeat(501) });

        expect(response.status).toEqual(400);
        expect(response.body.message).toEqual(
          "Comment cannot be longer than 500 characters"
        );
      });

      test("responds with a 404 when the comment belongs to a different post", async () => {
        const otherPost = await new Post({
          message: "Other",
          author: user._id,
        }).save();

        const response = await request(app)
          .patch(`/posts/${otherPost.id}/comments/${comment.id}`)
          .set("Authorization", `Bearer ${token}`)
          .send({ body: "Edited" });

        expect(response.status).toEqual(404);
      });

      test("responds with a 404 when the comment id is invalid", async () => {
        const response = await request(app)
          .patch(`/posts/${post.id}/comments/not-an-id`)
          .set("Authorization", `Bearer ${token}`)
          .send({ body: "Edited" });

        expect(response.status).toEqual(404);
      });

      test("responds with a 401 when the token is missing", async () => {
        const response = await request(app)
          .patch(`/posts/${post.id}/comments/${comment.id}`)
          .send({ body: "Edited" });

        expect(response.status).toEqual(401);
        expect((await Comment.findById(comment.id)).body).toEqual("Original");
      });
    });

    describe("DELETE /posts/:id/comments/:commentId", () => {
      test("lets the author delete their comment", async () => {
        const response = await request(app)
          .delete(`/posts/${post.id}/comments/${comment.id}`)
          .set("Authorization", `Bearer ${token}`);

        expect(response.status).toEqual(200);
        expect(await Comment.countDocuments()).toEqual(0);
      });

      test("returns a new token", async () => {
        const response = await request(app)
          .delete(`/posts/${post.id}/comments/${comment.id}`)
          .set("Authorization", `Bearer ${token}`);

        const newPayload = JWT.decode(response.body.token, secret);
        const oldPayload = JWT.decode(token, secret);
        expect(newPayload.iat > oldPayload.iat).toEqual(true);
      });

      test("responds with a 403 when deleting someone else's comment", async () => {
        const response = await request(app)
          .delete(`/posts/${post.id}/comments/${comment.id}`)
          .set("Authorization", `Bearer ${otherToken}`);

        expect(response.status).toEqual(403);
        expect(await Comment.countDocuments()).toEqual(1);
      });

      test("responds with a 404 when the comment does not exist", async () => {
        const missingId = new mongoose.Types.ObjectId();
        const response = await request(app)
          .delete(`/posts/${post.id}/comments/${missingId}`)
          .set("Authorization", `Bearer ${token}`);

        expect(response.status).toEqual(404);
      });

      test("responds with a 401 when the token is missing", async () => {
        const response = await request(app).delete(
          `/posts/${post.id}/comments/${comment.id}`
        );

        expect(response.status).toEqual(401);
        expect(await Comment.countDocuments()).toEqual(1);
      });
    });
  });

  describe("PATCH /posts/:id/comments/:commentId/like", () => {
    let comment;
    let liker;
    let likerToken;

    beforeEach(async () => {
      comment = await Comment.create({
        body: "Like me",
        author: user._id,
        post: post._id,
      });
      liker = await User.create({
        email: "liker@test.com",
        password: "12345678",
        username: "liker",
      });
      likerToken = createToken(liker.id);
    });

    test("adds the user's like when the comment is not yet liked", async () => {
      const response = await request(app)
        .patch(`/posts/${post.id}/comments/${comment.id}/like`)
        .set("Authorization", `Bearer ${likerToken}`);

      expect(response.status).toEqual(200);
      expect(response.body.comment.likes).toEqual([liker.id]);

      const saved = await Comment.findById(comment.id);
      expect(saved.likes.map(String)).toEqual([liker.id]);
    });

    test("removes the user's like when the comment is already liked", async () => {
      await Comment.updateOne({ _id: comment._id }, { likes: [liker._id] });

      const response = await request(app)
        .patch(`/posts/${post.id}/comments/${comment.id}/like`)
        .set("Authorization", `Bearer ${likerToken}`);

      expect(response.status).toEqual(200);
      expect(response.body.comment.likes).toEqual([]);
    });

    test("only counts each user's like once", async () => {
      await request(app)
        .patch(`/posts/${post.id}/comments/${comment.id}/like`)
        .set("Authorization", `Bearer ${likerToken}`);
      await request(app)
        .patch(`/posts/${post.id}/comments/${comment.id}/like`)
        .set("Authorization", `Bearer ${token}`);

      const saved = await Comment.findById(comment.id);
      expect(saved.likes.map(String).sort()).toEqual(
        [liker.id, user.id].sort(),
      );
    });

    test("lets users like their own comments", async () => {
      const response = await request(app)
        .patch(`/posts/${post.id}/comments/${comment.id}/like`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);
      expect(response.body.comment.likes).toEqual([user.id]);
    });

    test("does not mark the comment as edited", async () => {
      const before = await Comment.findById(comment.id);

      await request(app)
        .patch(`/posts/${post.id}/comments/${comment.id}/like`)
        .set("Authorization", `Bearer ${likerToken}`);

      const after = await Comment.findById(comment.id);
      expect(after.updatedAt.getTime()).toEqual(before.updatedAt.getTime());
    });

    test("returns the comment with its author populated", async () => {
      const response = await request(app)
        .patch(`/posts/${post.id}/comments/${comment.id}/like`)
        .set("Authorization", `Bearer ${likerToken}`);

      expect(response.body.comment.author.username).toEqual(user.username);
      expect(response.body.comment.author.password).toBeUndefined();
    });

    test("returns a new token", async () => {
      const response = await request(app)
        .patch(`/posts/${post.id}/comments/${comment.id}/like`)
        .set("Authorization", `Bearer ${likerToken}`);

      const newPayload = JWT.decode(response.body.token, secret);
      const oldPayload = JWT.decode(likerToken, secret);
      expect(newPayload.iat > oldPayload.iat).toEqual(true);
    });

    test("responds with a 404 when the comment does not exist", async () => {
      const missingId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .patch(`/posts/${post.id}/comments/${missingId}/like`)
        .set("Authorization", `Bearer ${likerToken}`);

      expect(response.status).toEqual(404);
    });

    test("responds with a 404 when the comment belongs to a different post", async () => {
      const otherPost = await Post.create({ message: "Other", author: user._id });
      const response = await request(app)
        .patch(`/posts/${otherPost.id}/comments/${comment.id}/like`)
        .set("Authorization", `Bearer ${likerToken}`);

      expect(response.status).toEqual(404);
      const saved = await Comment.findById(comment.id);
      expect(saved.likes).toHaveLength(0);
    });

    test("responds with a 404 when an id is not valid", async () => {
      const response = await request(app)
        .patch(`/posts/${post.id}/comments/not-an-id/like`)
        .set("Authorization", `Bearer ${likerToken}`);

      expect(response.status).toEqual(404);
    });

    test("responds with a 401 when the token is missing", async () => {
      const response = await request(app).patch(
        `/posts/${post.id}/comments/${comment.id}/like`,
      );

      expect(response.status).toEqual(401);
      const saved = await Comment.findById(comment.id);
      expect(saved.likes).toHaveLength(0);
    });
  });
});
