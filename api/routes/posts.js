const express = require("express");
const router = express.Router();
const PostsController = require("../controllers/posts");
const CommentsController = require("../controllers/comments");
const { upload, validateAndSaveImage } = require("../middleware/upload");
const requireOwner = require("../middleware/requireOwner");
const Post = require("../models/post");

router.get("/", PostsController.getAllPosts);
router.post(
  "/",
  upload.single("image"),
  validateAndSaveImage,
  PostsController.createPost,
);

router.get("/user/:userId", PostsController.getUserPosts);

router.patch("/:id/like", PostsController.toggleLike);
router.delete("/:id", requireOwner(Post), PostsController.deletePost);
router.patch("/:id", requireOwner(Post), PostsController.updatePost);

router.get("/:id/comments", CommentsController.getComments);
router.post("/:id/comments", CommentsController.createComment);
router.patch("/:id/comments/:commentId", CommentsController.updateComment);
router.delete("/:id/comments/:commentId", CommentsController.deleteComment);
router.patch(
	"/:id/comments/:commentId/like",
	CommentsController.toggleCommentLike,
);

module.exports = router;
