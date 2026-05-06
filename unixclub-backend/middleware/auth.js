const jwt     = require("jsonwebtoken");
const Student = require("../models/Student");

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }
  if (!token) return res.status(401).json({ success: false, message: "Not authorized" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.student   = await Student.findById(decoded.id);
    if (!req.student) return res.status(401).json({ success: false, message: "Student not found" });
    next();
  } catch {
    res.status(401).json({ success: false, message: "Token invalid or expired" });
  }
};

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

module.exports = { protect, signToken };