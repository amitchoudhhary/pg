const router = require("express").Router();
const Owner = require("../models/Owner");
const auth = require("../middleware/auth");
const { hashPassword, verifyPassword, signToken } = require("../utils/helpers");

const publicOwner = (o) => ({ id: o._id, name: o.name, email: o.email, propertyName: o.propertyName });

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, propertyName } = req.body;
    if (!name || !email || !password || !propertyName)
      return res.status(400).json({ message: "All fields are required" });
    if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
    if (await Owner.findOne({ email: email.toLowerCase() }))
      return res.status(409).json({ message: "Email already registered" });

    const owner = await Owner.create({ name, email, propertyName, passwordHash: hashPassword(password) });
    res.status(201).json({ token: signToken({ id: owner._id }), owner: publicOwner(owner) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const owner = await Owner.findOne({ email: String(email || "").toLowerCase() });
    if (!owner || !verifyPassword(password || "", owner.passwordHash))
      return res.status(401).json({ message: "Wrong email or password" });
    res.json({ token: signToken({ id: owner._id }), owner: publicOwner(owner) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/me", auth, async (req, res) => {
  const owner = await Owner.findById(req.ownerId);
  if (!owner) return res.status(401).json({ message: "Account not found" });
  res.json({ owner: publicOwner(owner) });
});

module.exports = router;
