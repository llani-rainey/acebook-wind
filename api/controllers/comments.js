const mongoose = require("mongoose");
const Comment = require("../models/comment");
const Post = require("../models/post");
const { generateToken } = require("../lib/token");

// Returns the post if :id is a valid ObjectId for an existing post,
// otherwise sends a 404 and returns null.
async function findPostOr404(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: "Post not found" });
    return null;
  }

  const post = await Post.findById(id);
  if (!post) {
    res.status(404).json({ message: "Post not found" });
    return null;
  }
  return post;
}

async function getComments(req, res) {
  const post = await findPostOr404(req, res);
  if (!post) return;

  // Oldest first, matching the { post: 1, createdAt: 1 } index.
  const comments = await Comment.find({ post: post._id })
    .sort({ createdAt: 1 })
    .populate("author", "username profileImage");

  const token = generateToken(req.user_id);
  res.status(200).json({ comments: comments, token: token });
}

async function createComment(req, res) {
  const post = await findPostOr404(req, res);
  if (!post) return;

  const comment = new Comment({
    body: req.body.body,
    author: req.user_id,
    post: post._id,
  });

  try {
    await comment.save();
  } catch (err) {
    if (err instanceof mongoose.Error.ValidationError) {
      const message = Object.values(err.errors)[0].message;
      return res.status(400).json({ message: message });
    }
    throw err;
  }

  await comment.populate("author", "username profileImage");

  const token = generateToken(req.user_id);
  res
    .status(201)
    .json({ message: "Comment created", comment: comment, token: token });
}

const CommentsController = {
  getComments: getComments,
  createComment: createComment,
};

module.exports = CommentsController;
