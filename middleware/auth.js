const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const COOKIE_NAME = process.env.COOKIE_NAME || "sparsh_token";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/"
};

function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please login to continue."
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id || !mongoose.isValidObjectId(decoded.id)) {
      throw new Error("Invalid session.");
    }

    req.user = { id: decoded.id };
    next();
  } catch (error) {
    res.clearCookie(COOKIE_NAME, cookieOptions);

    return res.status(401).json({
      success: false,
      message: "Session expired. Please login again."
    });
  }
}

async function requireAdmin(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select("role");

    if (!user || user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access denied."
      });
    }

    req.user.role = user.role;
    next();
  } catch (error) {
    console.error("Admin verification error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to verify admin access."
    });
  }
}

module.exports = requireAuth;
module.exports.requireAdmin = requireAdmin;