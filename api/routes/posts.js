const express = require("express");
const router = express.Router();
const PostsController = require("../controllers/posts");
const CommentsController = require("../controllers/comments");
const { upload, validateAndSaveImage } = require("../middleware/upload");

router.get("/", PostsController.getAllPosts);
router.post("/", upload.single("image"), validateAndSaveImage, PostsController.createPost);

router.get("/:id/comments", CommentsController.getComments);
router.post("/:id/comments", CommentsController.createComment);

module.exports = router;
