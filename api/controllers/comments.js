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

// Returns the comment if :commentId is a comment on :id written by the
// logged in user. Otherwise sends a 404 (no such comment on this post) or
// 403 (someone else's comment) and returns null.
async function findOwnCommentOr404(req, res) {
  const { id, commentId } = req.params;
  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(commentId)) {
    res.status(404).json({ message: "Comment not found" });
    return null;
  }

  const comment = await Comment.findOne({ _id: commentId, post: id });
  if (!comment) {
    res.status(404).json({ message: "Comment not found" });
    return null;
  }

  if (comment.author.toString() !== req.user_id) {
    res.status(403).json({ message: "You can only change your own comments" });
    return null;
  }
  return comment;
}

async function updateComment(req, res) {
  const comment = await findOwnCommentOr404(req, res);
  if (!comment) return;

  comment.body = req.body.body;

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
    .status(200)
    .json({ message: "Comment updated", comment: comment, token: token });
}

async function deleteComment(req, res) {
  const comment = await findOwnCommentOr404(req, res);
  if (!comment) return;

  await comment.deleteOne();

  const token = generateToken(req.user_id);
  res.status(200).json({ message: "Comment deleted", token: token });
}

async function toggleCommentLike(req, res) {
  const { id, commentId } = req.params;
  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(commentId)) {
    return res.status(404).json({ message: "Comment not found" });
  }

  const comment = await Comment.findOne({ _id: commentId, post: id });
  if (!comment) {
    return res.status(404).json({ message: "Comment not found" });
  }

  const alreadyLiked = comment.likes.some(
    (likeId) => likeId.toString() === req.user_id,
  );

  // $addToSet means a user can only ever appear once in likes.
  // timestamps: false stops a like from changing updatedAt, which would
  // otherwise make the comment show as "(edited)".
  const updated = await Comment.findOneAndUpdate(
    { _id: comment._id },
    alreadyLiked
      ? { $pull: { likes: req.user_id } }
      : { $addToSet: { likes: req.user_id } },
    { new: true, timestamps: false },
  ).populate("author", "username profileImage");

  const token = generateToken(req.user_id);
  res.status(200).json({ comment: updated, token: token });
}

const CommentsController = {
  getComments: getComments,
  createComment: createComment,
  updateComment: updateComment,
  deleteComment: deleteComment,
  toggleCommentLike: toggleCommentLike,
};

module.exports = CommentsController;
