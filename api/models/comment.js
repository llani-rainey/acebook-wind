const mongoose = require("mongoose");
const { Schema } = mongoose;

const CommentSchema = new mongoose.Schema(
	{
		body: {
			type: String,
			required: true,
			trim: true,
			maxlength: [500, "Comment cannot be longer than 500 characters"],
		},
		author: { type: Schema.Types.ObjectId, ref: "User", required: true },
		post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
		likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
	},
	{ timestamps: true },
);

// Create index to speed up fetching all comments for a given post.
// Sorted by post first, then createdAt ascending (oldest first), so
// Comment.find({ post: id }).sort({ createdAt: 1 }) can use the index
// for both the lookup and the sort.
CommentSchema.index({ post: 1, createdAt: 1 });

module.exports = mongoose.model("Comment", CommentSchema);
