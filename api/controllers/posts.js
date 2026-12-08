const Post = require("../models/post");
const { generateToken } = require("../lib/token");

async function getAllPosts(req, res) {
  const posts = await Post.find()
    .populate("author", "username profileImage")
    .sort({_id: -1});
  const token = generateToken(req.user_id);
  res.status(200).json({ posts: posts, token: token });
}

async function createPost(req, res) {
  try {
    const post = new Post({
      message: req.body.message,
      imageUrl: req.file ? `/uploads/${req.file.filename}` : null,
      author: req.user_id,
    });
    await post.save();
    await post.populate("author", "username profileImage");


    const newToken = generateToken(req.user_id);
    res.status(201).json({ message: "Post created", token: newToken });
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: "Post could not be created" })
  } 
}

const PostsController = {
  getAllPosts: getAllPosts,
  createPost: createPost,
};

module.exports = PostsController;
