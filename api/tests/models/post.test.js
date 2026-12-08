require("../mongodb_helper");
const mongoose = require("mongoose")
const Post = require("../../models/post");

describe("Post model", () => {
  beforeEach(async () => {
    await Post.deleteMany({});
  });

  it("has a message", () => {
    const post = new Post({ message: "some message" });
    expect(post.message).toEqual("some message");
  });

  it("can list all posts", async () => {
    const posts = await Post.find();
    expect(posts).toEqual([]);
  });

  it("can save a post", async () => {
    const authorId = new mongoose.Types.ObjectId();
    const post = new Post({ message: "some message", author: authorId });

    await post.save();
    const posts = await Post.find();
    expect(posts[0].message).toEqual("some message");
    expect(posts[0].author.toString()).toEqual(authorId.toString());
  });

  it("requires an author", async () => {
    const post = new Post({ message: "post without author" });

    await expect(post.save()).rejects.toThrow(/author.*required/i);
  });
});
