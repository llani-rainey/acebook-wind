require("../mongodb_helper");

const mongoose = require("mongoose");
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
    const post = new Post({
      message: "some message",
      author: new mongoose.Types.ObjectId(),
    });

    await post.save();
    const posts = await Post.find();
    expect(posts[0].message).toEqual("some message");
    expect(posts[0].author.toString()).toEqual(authorId.toString());
  });

  it("requires an author", async () => {
    const post = new Post({ message: "post without author" });

    await expect(post.save()).rejects.toThrow(/author.*required/i);
  });

  it("rejects a post without an author", async () => {
    const post = new Post({
      message: "Hi",
    });
    await expect(post.save()).rejects.toThrow("Author is required");
  });

  it("rejects a post without a message", async () => {
    const post = new Post({
      author: new mongoose.Types.ObjectId(),
    });
    await expect(post.save()).rejects.toThrow("Message is required");
  });

  it("rejects a message over 500 characters", async () => {
    const post = new Post({
      author: new mongoose.Types.ObjectId(),
      message: "a".repeat(501),
    });
    await expect(post.save()).rejects.toThrow(
      "Message must be 500 characters or less",
    );
  });

  it("defaults likes to an empty array", () => {
    const post = new Post({
      message: "some message",
      author: new mongoose.Types.ObjectId(),
    });
    expect(post.likes).toHaveLength(0);
  });

  it("trims whitespace from the message", () => {
    const post = new Post({
      message: "   hello   ",
      author: new mongoose.Types.ObjectId(),
    });
    expect(post.message).toEqual("hello");
  });
});
