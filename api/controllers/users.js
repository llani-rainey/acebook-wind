const User = require("../models/user");

async function create(req, res) {
  const email = req.body.email;
  const password = req.body.password;
  const username = req.body.username;

  try {
    const user = new User({ email, password, username });
    await user.save();
    console.log("User created, id:", user._id.toString());
    res.status(201).json({ message: "OK" });
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: "Something went wrong" });
  }
}

const UsersController = {
  create: create,
};

module.exports = UsersController;
