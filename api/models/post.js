const mongoose = require("mongoose");

const PostSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
      maxLength: [500, "Message must be 500 characters or less"],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Author is required"],
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    imageUrl: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true },
);


const Post = mongoose.model("Post", PostSchema);

module.exports = Post;
