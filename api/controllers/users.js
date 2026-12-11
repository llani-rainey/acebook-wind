const User = require("../models/user");
const mongoose = require("mongoose");
const argon2 = require("argon2");
const { generateToken } = require("../lib/token");

async function create(req, res) {
  const email = req.body.email;
  const password = req.body.password;
  const username = req.body.username;

  if (!email || !username || !password) {
    return res
      .status(400)
      .json({ message: "Please fill in your email, username and password" });
  }

  try {
    const hashedPassword = await argon2.hash(password);
    const user = new User({ email, password: hashedPassword, username });
    await user.save();
    console.log("User created, id:", user._id.toString());
    res.status(201).json({ message: "OK" });
  } catch (err) {
    console.error(err);

    // Breaks one of the schema's rules, e.g. username too short
    if (err.name === "ValidationError") {
      const firstError = Object.values(err.errors)[0];
      return res.status(400).json({ message: firstError.message });
    }

    // Email or username already taken
    if (err.code === 11000) {
      const field = err.keyPattern.email ? "email" : "username";
      return res
        .status(409)
        .json({ message: `That ${field} is already taken` });
    }

    res.status(500).json({ message: "Something went wrong, please try again" });
  }
}

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user_id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json({ user });
  } catch (err) {
    res.status(500).json({ message: "Error retrieving profile", error: err.message });
  }
};

// Loads any user's profile for the /profile/:id page.
// added friends to the select list, as the friend function requires this available.
// In practice this is not a privacy risk, given People You May Know is built off this
// anyway.
const getUser = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "User not found" });
    }

    const user = await User.findById(req.params.id).select("username profileImage bio interests friends");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMe = user._id.toString() === req.user_id;
    const isFriend = user.friends.some(
      (id) => id.toString() === req.user_id
    );

    res.status(200).json({ user, isMe, isFriend });
  } catch (err) {
    res.status(500).json({ message: "Error retrieving profile", error: err.message });
  }
};

// Finds users whose username contains the search text, for the Friends page search.
const searchUsers = async (req, res) => {
  const query = (req.query.q || "").trim();
  const token = generateToken(req.user_id);

  if (!query) {
    return res.status(200).json({ users: [], token });
  }

  // Escape special characters so "." or "*" are searched as normal text
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  try {
    const users = await User.find({
      username: { $regex: escapedQuery, $options: "i" },
      _id: { $ne: req.user_id },
    })
      .select("username profileImage")
      .sort({ username: 1 })
      .limit(20);

    res.status(200).json({ users, token });
  } catch (err) {
    res.status(500).json({ message: "Something went wrong, please try again" });
  }
};

const updateProfileImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No valid image file uploaded" });
    }

    const imagePath = `/uploads/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user_id,
      { profileImage: imagePath },
      { new: true }
    ).select("-password");

    res.status(200).json({ message: "Profile image updated", user });
  } catch (err) {
    res.status(500).json({ message: "Failed to update profile image", error: err.message });
  }
};

const getById = async (req, res) => {
  const { id } = req.params;

  // Validate the supplied MongoDB ObjectId
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      message: "Invalid user ID",
    });
  }

  try {
    // Only retrieve fields intended to be publicly visible
    const user = await User.findById(id)
      .select("username profileImage bio interests");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({ user });

  } catch (err) {
    console.error("Error retrieving user profile:", err);

    return res.status(500).json({
      message: "Error retrieving profile",
    });
  }
};

const updateBio = async (req, res) => {
  const { bio } = req.body;

  if (typeof bio !== "string") {
    return res.status(400).json({
      message: "Bio must be a string",
    });
  }

  try {
    const user = await User.findById(req.user_id).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    user.bio = bio.trim();
    await user.save();

    return res.status(200).json({
      message: "Bio updated successfully",
      user,
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({
        message: err.message,
      });
    }

    console.error("Error updating bio:", err);

    return res.status(500).json({
      message: "Failed to update bio",
    });
  }
};


const UsersController = {
  create: create,
  getMe: getMe,
  getUser: getUser,
  searchUsers: searchUsers,
  updateProfileImage: updateProfileImage,
  getById: getById,
  updateBio: updateBio,
};

module.exports = UsersController;
