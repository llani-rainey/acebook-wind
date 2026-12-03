const User = require("../models/user");
const argon2 = require("argon2");
const { generateToken } = require("../lib/token");

async function createToken(req, res) {
  const email = req.body.email;
  const password = req.body.password;

  const user = await User.findOne({ email });
  if (!user) {
    console.log("Auth Error: User not found");
    return res.status(401).json({ message: "User not found" });
  }

  const passwordMatches = await argon2.verify(user.password, password);
  if (!passwordMatches) {
    console.log("Auth Error: Passwords do not match");
    return res.status(401).json({ message: "Password incorrect" });
  }

  const token = generateToken(user.id);
  return res.status(201).json({ token, message: "OK" });
}

const AuthenticationController = {
  createToken,
};

module.exports = AuthenticationController;