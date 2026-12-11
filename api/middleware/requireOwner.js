const mongoose = require("mongoose");

// Middleware factory: builds a middleware that only lets a document's owner through.
//   Model      – the Mongoose model to look up, e.g. Post or Comment
//   ownerField – the field on the document holding the allowed user's id (default "author"),
//                e.g. requireOwner(FriendRequest, "recipient") so only the recipient can accept
// Usage: router.delete("/:id", requireOwner(Post), PostsController.deletePost);
// On success, the found document is attached as req.doc for the controller to use.
function requireOwner(Model, ownerField = "author") {
  return async (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Not found" });
    }

    const doc = await Model.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: "Not found" });
    }

    // The owner field is an ObjectId but req.user_id is a string, so convert before comparing.
    if (doc[ownerField].toString() !== req.user_id) {
      return res
        .status(403)
        .json({ message: "You can only alter your own content" });
    }

    req.doc = doc;
    next();
  };
}

module.exports = requireOwner;
