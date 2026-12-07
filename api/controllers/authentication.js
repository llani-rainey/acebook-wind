const User = require("../models/user");
const argon2 = require("argon2");
const { generateToken } = require("../lib/token");

async function createToken(req, res) {
	const identifier = req.body.identifier;
	const password = req.body.password;

	if (!identifier || !password) {
		return res.status(400).json({ message: "Missing credentials" });
	}

	// A user can log in with either their email or their username, so we search
	// both. The schema lowercases and trims both fields, so we normalise the
	// input the same way to make the lookup case-insensitive.
	const normalised = identifier.trim().toLowerCase();

	const user = await User.findOne({
		$or: [{ email: normalised }, { username: normalised }],
	});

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