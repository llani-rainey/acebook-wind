const express = require("express");
const router = express.Router();
const FriendsController = require("../controllers/friends");

router.get("/", FriendsController.getFriends);
router.post("/:id", FriendsController.addFriend);
router.delete("/:id", FriendsController.removeFriend);

module.exports = router;