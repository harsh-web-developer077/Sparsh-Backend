
const express = require("express");
const crypto = require("crypto");

const Booking = require("../models/Booking");
const User = require("../models/User");

const requireAuth = require("../middleware/auth");
const { verifyCsrf } = require("../middleware/csrf");
const { bookingSchema } = require("../utils/validation");

const router = express.Router();

// Create a new booking
router.post(
  "/",
  requireAuth,
  verifyCsrf,
  async (req, res, next) => {
    try {
      const parsed = bookingSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking details.",
          errors: parsed.error.flatten()
        });
      }

      const user = await User.findById(req.user.id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found."
        });
      }

      const reference =
        "SP-" + crypto.randomBytes(5).toString("hex").toUpperCase();

      const booking = await Booking.create({
        ...parsed.data,
        user: user._id,
        reference
      });

      res.status(201).json({
        success: true,
        message: "Booking submitted successfully.",
        booking
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get only the logged-in user's bookings
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const bookings = await Booking.find({
      user: req.user.id
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: bookings.length,
      bookings
    });
  } catch (error) {
    next(error);
  }
});

// Get one booking belonging to the logged-in user
router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found."
      });
    }

    res.json({
      success: true,
      booking
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID."
      });
    }

    next(error);
  }
});

module.exports = router;
