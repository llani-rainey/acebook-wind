const express = require("express");
const router = express.Router();
const PostsController = require("../controllers/posts");
const { upload, validateAndSaveImage } = require("../middleware/upload");

router.get("/", PostsController.getAllPosts);
router.post("/", upload.single("image"), validateAndSaveImage, PostsController.createPost);

module.exports = router;
