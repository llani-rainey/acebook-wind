const express = require("express");
const router = express.Router();
const UsersController = require("../controllers/users");
const tokenChecker = require("../middleware/tokenChecker");
const { upload, validateAndSaveImage } = require("../middleware/upload");


router.post("/", UsersController.create);

router.get("/me", tokenChecker, UsersController.getMe);
router.get("/search", tokenChecker, UsersController.searchUsers);
// This must come after /me, otherwise Express will match "me" as :id
router.get("/:id", tokenChecker, UsersController.getUser);
router.patch(
  "/me/profile-image",
  tokenChecker,
  upload.single("profileImage"),
  validateAndSaveImage,
  UsersController.updateProfileImage
);

// router.get("/:id", tokenChecker, UsersController.getById);

router.patch("/me/bio", tokenChecker, UsersController.updateBio);

module.exports = router;
