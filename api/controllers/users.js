const User = require("../models/user");
const argon2 = require("argon2");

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

const UsersController = {
  create: create,
};

module.exports = UsersController;
