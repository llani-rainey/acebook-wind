const mongoose = require("mongoose");
const validator = require("validator");

const UserSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      trim: true,
      lowercase: true,
      minLength: [3, "Username must be at least 3 characters"],
      maxLength: [30, "Username must be 30 characters or fewer"],
      match: [
        /^[a-z0-9_]+$/,
        "Username can only contain letters, numbers and underscores",
      ],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: (value) => validator.isEmail(value),
        message: (failure) => `${failure.value} is not a valid email address`,
      },
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    profileImage: {
        type: String,
        trim: true,
        default: "/images/fanStock.jpg",
    },
    bio: {
        type: String,
        trim: true,
        default: "",
        maxLength: [300, "Bio must be 300 characters or less"]
    },
    interests: {
        type: String,
        trim: true,
        maxLength: [300, "Interests must be 300 characters or less"],
        default: "",
    },
    friends: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  { timestamps: true }
);

const User = mongoose.model("User", UserSchema);

module.exports = User;
