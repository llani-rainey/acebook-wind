const mongoose = require("mongoose");
const Post = require("../models/post");
const Comment = require("../models/comment");
const { generateToken } = require("../lib/token");

async function getAllPosts(req, res) {
	const posts = await Post.find()
		.populate("author", "username profileImage")
		.sort({ _id: -1 });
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
		res.status(400).json({ message: "Post could not be created" });
	}
}

async function toggleLike(req, res) {
	const id = req.params.id;

	if (!mongoose.Types.ObjectId.isValid(id)) {
		return res.status(400).json({ message: "Not a valid id" });
	}

	const post = await Post.findById(id);

	if (!post) {
		return res.status(404).json({ message: "Post could not be found" });
	}

	const alreadyLiked = post.likes.some(
		(likeId) => likeId.toString() === req.user_id,
	);

	if (alreadyLiked) {
		post.likes.pull(req.user_id);
	} else {
		post.likes.addToSet(req.user_id);
	}

	await post.save();
	await post.populate("author", "username profileImage");

	const newToken = generateToken(req.user_id);
	res.status(200).json({ post: post, token: newToken });
};

async function deletePost(req, res) {
  // requireOwner has already found the post and checked ownership (req.doc)
  await req.doc.deleteOne();
  // also remove every comment that belongs to this post, so none are left pointing at nothing
  await Comment.deleteMany({ post: req.doc._id });

  const newToken = generateToken(req.user_id);
  res.status(200).json({ message: "Post deleted", token: newToken });
}

async function updatePost(req, res) {
  req.doc.message = req.body.message;

  try {
    await req.doc.save(); // message is required by the schema, so an empty one makes save() throw a ValidationError → 400
  } catch (err) {
    return res.status(400).json({ message: "Post could not be updated" });
  }

  const newToken = generateToken(req.user_id);
  res.status(200).json({ message: "Post updated", token: newToken });
}

async function getUserPosts(req, res) {
  const { userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: "Not a valid user ID" });
  }

  try {
    const posts = await Post.find({ author: userId })
      .populate("author", "username profileImage")
      .sort({ createdAt: -1 })
      .limit(3);

    return res.status(200).json({ posts });
  } catch (err) {
    console.error("Error retrieving user posts:", err);
    return res.status(500).json({
      message: "Unable to retrieve user posts",
    });
  }
}

const PostsController = {
	getAllPosts: getAllPosts,
	createPost: createPost,
  deletePost: deletePost,
  updatePost: updatePost,
	toggleLike: toggleLike,
	getUserPosts: getUserPosts,
};

module.exports = PostsController;
