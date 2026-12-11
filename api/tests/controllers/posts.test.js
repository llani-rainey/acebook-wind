const request = require("supertest");
const JWT = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");

const app = require("../../app");
const Post = require("../../models/post");
const User = require("../../models/user");
const Comment = require("../../models/comment");
const { isLength } = require("validator");
const mongoose = require("mongoose");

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

let token;
let user;
let userId;

describe("/posts", () => {
  beforeEach(async () => {
    await User.deleteMany({});
    await Post.deleteMany({});
    await Comment.deleteMany({});

    user = new User({
      email: "post-test@test.com",
      password: "12345678",
      username: "posttest",
      profileImage: "/uploads/posttest-avatar.png",
    });

    await user.save();
    userId = user._id;
    await Post.deleteMany({});

    token = createToken(user.id);
  });

  afterEach(async () => {
    const posts = await Post.find();
    for (const post of posts) {
      const imgPath = post.imageUrl || post.image;
      if (imgPath) {
        const fullPath = path.join(process.cwd(), imgPath);
        if (fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
        }
      }
    }
    await User.deleteMany({});
    await Post.deleteMany({});
  });

  describe("POST, when a valid token is present", () => {
    test("responds with a 201", async () => {
      const response = await request(app)
        .post("/posts")
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "Hello World!" });
      expect(response.status).toEqual(201);
    });

    test("creates a new post", async () => {
      await request(app)
        .post("/posts")
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "Hello World!!" });

      const posts = await Post.find();
      expect(posts.length).toEqual(1);
      expect(posts[0].message).toEqual("Hello World!!");
    });

    test("returns a new token", async () => {
      const testApp = request(app);
      const response = await testApp
        .post("/posts")
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "hello world" });

      const newToken = response.body.token;
      const newTokenDecoded = JWT.decode(newToken, process.env.JWT_SECRET);
      const oldTokenDecoded = JWT.decode(token, process.env.JWT_SECRET);

      // iat stands for issued at
      expect(newTokenDecoded.iat > oldTokenDecoded.iat).toEqual(true);
    });

    test("sets the logged-in user as the author", async () => {
      await request(app)
        .post("/posts")
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "Hello World!!" });

      const posts = await Post.find();
      expect(posts[0].author.toString()).toEqual(userId.toString());
    });

    test("ignores an author sent in the request body", async () => {
      const otherUserId = new mongoose.Types.ObjectId();

      await request(app)
        .post("/posts")
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "Hello World!!", author: otherUserId });

      const posts = await Post.find();
      expect(posts[0].author.toString()).toEqual(userId.toString());
    });

    test("creates a post with a valid image attachment", async () => {
      const validPngBuffer = Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        "base64",
      );
      const response = await request(app)
        .post("/posts")
        .set("Authorization", `Bearer ${token}`)
        .field("message", "Post with photo")
        .attach("image", validPngBuffer, {
          filename: "test-photo.png",
          contentType: "image/png",
        });

      expect(response.status).toEqual(201);

      const posts = await Post.find();
      expect(posts.length).toEqual(1);
      expect(posts[0].message).toEqual("Post with photo");

      // Check that the image path was saved (adjust property name if needed)
      const savedImagePath = posts[0].imageUrl || posts[0].image;
      expect(savedImagePath).toMatch(/^\/uploads\/\d+-\d+\.png$/);
    });

    test("creates a post with a valid GIF attachment", async () => {
      const fakeGifBuffer = Buffer.from("GIF89a");

      const response = await request(app)
        .post("/posts")
        .set("Authorization", `Bearer ${token}`)
        .field("message", "Post with gif")
        .attach("image", fakeGifBuffer, {
          filename: "funny.gif",
          contentType: "image/gif",
        });

      expect(response.status).toEqual(201);

      const posts = await Post.find();
      expect(posts.length).toEqual(1);
      const savedImagePath = posts[0].imageUrl || posts[0].image;
      expect(savedImagePath).toMatch(/^\/uploads\/\d+-\d+\.gif$/);
    });

    test("rejects non-image files and does not create a post", async () => {
      const fakeTextBuffer = Buffer.from("not an image");

      const response = await request(app)
        .post("/posts")
        .set("Authorization", `Bearer ${token}`)
        .field("message", "Invalid file post")
        .attach("image", fakeTextBuffer, {
          filename: "malicious.pdf",
          contentType: "application/pdf",
        });

      expect(response.status).toEqual(400);

      const posts = await Post.find();
      expect(posts.length).toEqual(0);
    });
  });

  describe("POST, when token is missing", () => {
    test("responds with a 401", async () => {
      const response = await request(app)
        .post("/posts")
        .send({ message: "hello again world" });

      expect(response.status).toEqual(401);
    });

    test("a post is not created", async () => {
      const response = await request(app)
        .post("/posts")
        .send({ message: "hello again world" });

      const posts = await Post.find();
      expect(posts.length).toEqual(0);
    });

    test("a token is not returned", async () => {
      const response = await request(app)
        .post("/posts")
        .send({ message: "hello again world" });

      expect(response.body.token).toEqual(undefined);
    });
  });

  describe("POST, when the message is empty", () => {
    test("responds with a 400", async () => {
      const response = await request(app)
        .post("/posts")
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "" });

      expect(response.status).toEqual(400);
    });

    test("does not create a post", async () => {
      await request(app)
        .post("/posts")
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "" });

      const posts = await Post.find();
      expect(posts.length).toEqual(0);
    });
  });

  describe("GET, when token is present", () => {
    test("the response code is 200", async () => {
      const post1 = new Post({
        message: "I love all my children equally",
        author: userId,
      });
      const post2 = new Post({
        message: "I've never cared for GOB",
        author: userId,
      });

      await post1.save();
      await post2.save();

      const response = await request(app)
        .get("/posts")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);
    });

    test("returns every post in the collection", async () => {
      const post1 = new Post({ message: "howdy!", author: userId });
      const post2 = new Post({ message: "hola!", author: userId });

      await post1.save();
      await post2.save();

      const response = await request(app)
        .get("/posts")
        .set("Authorization", `Bearer ${token}`);

      const posts = response.body.posts;
      const messages = posts.map((p) => p.message);
      expect(messages).toContain("howdy!");
      expect(messages).toContain("hola!");

      expect(posts[0].author.username).toEqual("posttest");
      expect(posts[0].author.profileImage).toEqual(
        "/uploads/posttest-avatar.png",
      );
      expect(posts[0].author.password).toBeUndefined();
      expect(posts[0].author.email).toBeUndefined();
    });

    test("returns a new token", async () => {
      const post1 = new Post({ message: "First Post!", author: userId });
      const post2 = new Post({ message: "Second Post!", author: userId });

      await post1.save();
      await post2.save();

      const response = await request(app)
        .get("/posts")
        .set("Authorization", `Bearer ${token}`);

      const newToken = response.body.token;
      const newTokenDecoded = JWT.decode(newToken, process.env.JWT_SECRET);
      const oldTokenDecoded = JWT.decode(token, process.env.JWT_SECRET);

      // iat stands for issued at
      expect(newTokenDecoded.iat > oldTokenDecoded.iat).toEqual(true);
    });
  });

  describe("GET, when token is missing", () => {
    test("the response code is 401", async () => {
      const post1 = new Post({ message: "howdy!", author: userId });
      const post2 = new Post({ message: "hola!", author: userId });

      await post1.save();
      await post2.save();

      const response = await request(app).get("/posts");

      expect(response.status).toEqual(401);
    });

    test("returns no posts", async () => {
      const post1 = new Post({ message: "howdy!", author: userId });
      const post2 = new Post({ message: "hola!", author: userId });
      await post1.save();
      await post2.save();

      const response = await request(app).get("/posts");

      expect(response.body.posts).toEqual(undefined);
    });

    test("does not return a new token", async () => {
      const post1 = new Post({ message: "howdy!", author: userId });
      const post2 = new Post({ message: "hola!", author: userId });
      await post1.save();
      await post2.save();

      const response = await request(app).get("/posts");

      expect(response.body.token).toEqual(undefined);
    });
  });
  describe("DELETE /posts/:id", () => {
    test("lets the author delete their own post (200)", async () => {
      const post = new Post({ message: "test", author: userId });
      await post.save();
      expect(await Post.countDocuments()).toEqual(1);

      const response = await request(app)
        .delete(`/posts/${post.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);
      expect(await Post.countDocuments()).toEqual(0);
    });

    test("deletes the post's comments too (200)", async () => {
      const post = new Post({ message: "test", author: userId });
      await post.save();
      const comment = new Comment({
        body: "nice fan",
        author: userId,
        post: post._id,
      });
      await comment.save();
      expect(await Comment.countDocuments()).toEqual(1);

      const response = await request(app)
        .delete(`/posts/${post.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);
      expect(await Comment.countDocuments()).toEqual(0);
    });

    test("leaves comments on other posts alone (200)", async () => {
      const postToDelete = new Post({ message: "delete me", author: userId });
      await postToDelete.save();
      const otherPost = new Post({ message: "keep me", author: userId });
      await otherPost.save();
      await new Comment({
        body: "bye",
        author: userId,
        post: postToDelete._id,
      }).save();
      await new Comment({
        body: "stay",
        author: userId,
        post: otherPost._id,
      }).save();
      expect(await Comment.countDocuments()).toEqual(2);

      const response = await request(app)
        .delete(`/posts/${postToDelete.id}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);
      // only the other post's comment survives, so this would fail with deleteMany({})
      const remaining = await Comment.find();
      expect(remaining.length).toEqual(1);
      expect(remaining[0].body).toEqual("stay");
    });

    test("responds with a 401 when not logged in", async () => {
      const post = new Post({ message: "test", author: userId });
      await post.save();

      // no Authorization header, so tokenChecker rejects it before requireOwner runs
      const response = await request(app).delete(`/posts/${post.id}`);

      expect(response.status).toEqual(401);
      expect(await Post.countDocuments()).toEqual(1);
    });

    test("responds with a 404 when the post id is invalid", async () => {
      // not a valid MongoDB id shape, so it's rejected before any DB lookup
      const response = await request(app)
        .delete("/posts/not-a-real-id")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(404);
    });

    test("responds with a 404 when trying to delete a post that doesn't exist", async () => {
      // a random valid-shaped id that was never saved, so no post has it
      // valid shape so it gets past the id check and reaches the "does it exist?" lookup
      // only need a value for the URL; saving anything would make the post exist
      const missingId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .delete(`/posts/${missingId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(404);
    });

    test("responds with a 403 when trying to delete someone else's post", async () => {
      const post = new Post({ message: "test", author: userId });
      await post.save();
      expect(await Post.countDocuments()).toEqual(1);
      const otherUser = new User({
        email: "otherUser@test.com",
        password: "12345678",
        username: "otherUser",
      });
      await otherUser.save();
      const otherToken = createToken(otherUser.id);

      const response = await request(app)
        .delete(`/posts/${post.id}`)
        .set("Authorization", `Bearer ${otherToken}`);

      expect(response.status).toEqual(403);
      expect(await Post.countDocuments()).toEqual(1);
    });
  });

  describe("PATCH /posts/:id", () => {
    // success first, then failures in the order the checks run
    test("lets the author edit their own post (200)", async () => {
      const post = new Post({ message: "nice fan", author: userId });
      await post.save();

      const response = await request(app)
        .patch(`/posts/${post.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "This is my edited message" });

      expect(response.status).toEqual(200);
      // re-fetch: `post` above is the test's old copy, the server changed the DB copy
      const updatedPost = await Post.findById(post.id);
      expect(updatedPost.message).toEqual("This is my edited message");
    });

    test("ignores an author sent in the request body (200)", async () => {
      const post = new Post({ message: "nice fan", author: userId });
      await post.save();
      const otherUser = new User({
        email: "otherUser@test.com",
        password: "12345678",
        username: "otherUser",
      });
      await otherUser.save();

      // the author tries to sneak a different author in alongside the edit
      const response = await request(app)
        .patch(`/posts/${post.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "edited", author: otherUser.id });

      expect(response.status).toEqual(200);
      const updatedPost = await Post.findById(post.id);
      expect(updatedPost.message).toEqual("edited");
      expect(updatedPost.author.toString()).toEqual(user.id);
    });

    // tokenChecker
    test("responds with a 401 when not logged in", async () => {
      const post = new Post({ message: "original", author: userId });
      await post.save();

      const response = await request(app)
        .patch(`/posts/${post.id}`) // no use of set for authorization as they aren't logged in
        .send({ message: "edited" });

      expect(response.status).toEqual(401);
      const unchangedPost = await Post.findById(post.id);
      expect(unchangedPost.message).toEqual("original");
    });

    // gate 1 - low cost string check i.e isn't a valid doc id shape
    test("responds with a 404 when the post id is invalid", async () => {
      const response = await request(app)
        .patch("/posts/not_a_real_id_shape")
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "edited" });

      expect(response.status).toEqual(404);
    });

    // gate 2
    test("responds with a 404 when trying to edit a post that doesn't exist", async () => {
      const fakeDocId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .patch(`/posts/${fakeDocId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "test" });

      expect(response.status).toEqual(404);
    });

    // gate 3
    test("responds with a 403 when trying to edit someone else's post", async () => {
      const post = new Post({ author: userId, message: "original"});
      await post.save();
      const otherUser = new User({
        email: "otherUser@test.com",
        password: "12345678",
        username: "otherUser",
      });
      await otherUser.save();
      const otherToken = createToken(otherUser.id);

      const response = await request(app)
        .patch(`/posts/${post.id}`)
        .set("Authorization", `Bearer ${otherToken}`)
        .send({ message: "attempt to edit someone else's post hehe" });

      expect(response.status).toEqual(403);
      const unchangedPost = await Post.findById(post.id);
      expect(unchangedPost.message).toEqual("original");
    });

    // updatePost
    test("responds with a 400 when the message is empty", async () => {
      const post = new Post({ message: "original", author: userId });
      await post.save();

      const response = await request(app)
        .patch(`/posts/${post.id}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ message: "" });

      expect(response.status).toEqual(400);
      const unchangedPost = await Post.findById(post.id);
      expect(unchangedPost.message).toEqual("original");
    });
  });

  describe("PATCH /posts/:id/like, when a valid token is present", () => {
    test("adds the user's like when the post is not yet liked", async () => {
      const post = new Post({ message: "Like me!", author: userId });
      await post.save();

      const response = await request(app)
        .patch(`/posts/${post.id}/like`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);

      const updatedPost = await Post.findById(post.id);
      expect(updatedPost.likes.map((id) => id.toString())).toContain(
        userId.toString(),
      );
    });

    test("removes the user's like when the post is already liked", async () => {
      const post = new Post({
        message: "Unlike me!",
        author: userId,
        likes: [userId],
      });
      await post.save();

      const response = await request(app)
        .patch(`/posts/${post.id}/like`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(200);

      const updatedPost = await Post.findById(post.id);
      expect(updatedPost.likes.map((id) => id.toString())).not.toContain(
        userId.toString(),
      );
    });

    test("responds with a 404 when the post does not exist", async () => {
      const missingId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .patch(`/posts/${missingId}/like`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(404);
    });

    test("responds with a 400 when the post id is not a valid id", async () => {
      const response = await request(app)
        .patch("/posts/not-a-valid-id/like")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toEqual(400);
    });

    test("responds with a 401 when no token is provided", async () => {
      const post = new Post({ message: "Protected post", author: userId });
      await post.save();

      // No token set
      const response = await request(app).patch(`/posts/${post.id}/like`);

      expect(response.status).toEqual(401);

      const unchangedPost = await Post.findById(post.id);
      expect(unchangedPost.likes).toHaveLength(0);
    });

    it("returns the post with the author populated after a like", async () => {
      const post = new Post({ message: "Like me!", author: userId });
      await post.save();

      const res = await request(app)
        .patch(`/posts/${post.id}/like`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);

      // Populated = an object, not just an ID string
      expect(typeof res.body.post.author).toBe("object");
      expect(res.body.post.author._id).toBe(userId.toString());
    });
  });
  
  
	describe("GET /posts/user/:userId", () => {
		test("returns only the three newest posts belonging to the requested user", async () => {
		const otherUser = await User.create({
			email: "otheruser@email.com",
			password: "12345678",
			username: "otheruser",
		});

		const dates = [
			new Date("2026-12-01T10:00:00Z"),
			new Date("2026-12-02T10:00:00Z"),
			new Date("2026-12-03T10:00:00Z"),
			new Date("2026-12-04T10:00:00Z"),
		];

		await Post.create([
			{ message: "Oldest post", author: userId, createdAt: dates[0] },
			{ message: "Second post", author: userId, createdAt: dates[1] },
			{ message: "Third post", author: userId, createdAt: dates[2] },
			{ message: "Newest post", author: userId, createdAt: dates[3] },
			{ message: "Other user's post", author: otherUser._id },
		]);

		const response = await request(app)
			.get(`/posts/user/${userId}`)
			.set("Authorization", `Bearer ${token}`);

		expect(response.status).toBe(200);

		const messages = response.body.posts.map(post => post.message);

		expect(messages).toEqual([
			"Newest post",
			"Third post",
			"Second post",
		]);

		expect(response.body.posts).toHaveLength(3);
		expect(response.body.posts[0].author.username).toBe("posttest");
		});

		test("returns an empty array when the user has no posts", async () => {
		const response = await request(app)
			.get(`/posts/user/${userId}`)
			.set("Authorization", `Bearer ${token}`);

		expect(response.status).toBe(200);
		expect(response.body.posts).toEqual([]);
		});

		test("returns 400 for an invalid user ID", async () => {
		const response = await request(app)
			.get("/posts/user/not-a-valid-id")
			.set("Authorization", `Bearer ${token}`);

		expect(response.status).toBe(400);
		});

		test("returns 401 without an authentication token", async () => {
		const response = await request(app)
			.get(`/posts/user/${userId}`);

		expect(response.status).toBe(401);
		});
	});
});
