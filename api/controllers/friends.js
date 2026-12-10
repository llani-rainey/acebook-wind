const User = require("../models/user");
const mongoose = require("mongoose");
const { generateToken } = require("../lib/token");

// Fields sent back for other users
const PUBLIC_FIELDS = "username profileImage";

// Mirrors findPostOr404 in controllers/comments.js.
async function findUserOr404(id, res) {
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ message: "User not found" });
    return null;
  }

  const user = await User.findById(id).select(PUBLIC_FIELDS);
  if (!user) {
    res.status(404).json({ message: "User not found" });
    return null;
  }

  return user;
}

// Takes the object ids from public_fields and swaps with the actual user objects
async function getFriends(req, res) {
  const user = await User.findById(req.user_id).populate("friends", PUBLIC_FIELDS);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const token = generateToken(req.user_id);
  res.status(200).json({ friends: user.friends, token });
}

// Checks if the user exists
// Checks if it is yourself (and returns 400)
// Checks if you exist (in case you for some reason delete your user mid request)
// Checks if already friends
async function addFriend(req, res) {
  const friend = await findUserOr404(req.params.id, res);
  if (!friend) return;

  if (friend._id.toString() === req.user_id) {
    return res.status(400).json({ message: "You can't add yourself as a friend" });
  }

  const me = await User.findById(req.user_id);
  if (!me) {
    return res.status(404).json({ message: "User not found" });
  }

  if (me.friends.some((id) => id.toString() === friend._id.toString())) {
    const token = generateToken(req.user_id);
    return res.status(409).json({ message: "You are already friends", friend, token });
  }

  // $addToSet is apparently better than save() because it doesn't rewrite 
  // the entire document back. And if two simulanious "add friend" requests
  // were sent at the same time, it would stop duplicate friends being added 
  // to the friend array (even if the above code fails).
  await Promise.all([
    User.updateOne({ _id: me._id }, { $addToSet: { friends: friend._id } }),
    User.updateOne({ _id: friend._id }, { $addToSet: { friends: me._id } }),
  ]);

  const token = generateToken(req.user_id);
  res.status(201).json({ message: "Friend added", friend, token });
}

async function removeFriend(req, res) {
  const friend = await findUserOr404(req.params.id, res);
  if (!friend) return;

  // $pull is harmless if it fails, so removing yourself has no effect, just
  // a failsafe. 
  await Promise.all([
    User.updateOne({ _id: req.user_id }, { $pull: { friends: friend._id } }),
    User.updateOne({ _id: friend._id }, { $pull: { friends: req.user_id } }),
  ]);

  const token = generateToken(req.user_id);
  res.status(200).json({ message: "Friend removed", friend, token });
}

const FriendsController = {
  getFriends: getFriends,
  addFriend: addFriend,
  removeFriend: removeFriend,
};

module.exports = FriendsController;
