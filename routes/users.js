
const express = require("express");

const User = require("../models/User");
const requireAuth = require("../middleware/auth");
const { verifyCsrf } = require("../middleware/csrf");
const { profileSchema } = require("../utils/validation");

const router = express.Router();

// Get logged-in user's profile
router.get("/profile", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// Update logged-in user's profile
router.put(
  "/profile",
  requireAuth,
  verifyCsrf,
  async (req, res, next) => {
    try {
      const parsed = profileSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid profile details.",
          errors: parsed.error.flatten()
        });
      }

      const user = await User.findByIdAndUpdate(
        req.user.id,
        { $set: parsed.data },
        {
          new: true,
          runValidators: true
        }
      );

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found."
        });
      }

      res.json({
        success: true,
        message: "Profile updated successfully.",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
