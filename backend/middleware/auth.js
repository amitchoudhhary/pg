const { verifyToken } = require("../utils/helpers");

module.exports = function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const data = verifyToken(header.replace("Bearer ", ""));
  if (!data) return res.status(401).json({ message: "Please log in again" });
  req.ownerId = data.id;
  next();
};
