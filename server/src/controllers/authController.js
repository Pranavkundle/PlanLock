const User = require("../models/User");
const { signToken } = require("../middleware/auth");
const { asyncHandler } = require("../utils/asyncHandler");
const { HttpError } = require("../utils/httpError");

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    throw new HttpError(400, "Name, email and password are required");
  }
  if (password.length < 8) {
    throw new HttpError(400, "Password must be at least 8 characters");
  }
  const allowedRoles = ["engineer", "reviewer"];
  const resolvedRole = allowedRoles.includes(role) ? role : "engineer";

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new HttpError(409, "Email already registered");

  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    passwordHash: await User.hashPassword(password),
    role: resolvedRole,
  });

  res.status(201).json({ user: user.toPublic(), token: signToken(user) });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new HttpError(400, "Email and password are required");

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await user.comparePassword(password))) {
    throw new HttpError(401, "Invalid email or password");
  }

  res.json({ user: user.toPublic(), token: signToken(user) });
});

const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toPublic() });
});

module.exports = { register, login, me };
