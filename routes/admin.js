
const express = require("express");
const mongoose = require("mongoose");

const User = require("../models/User");
const Booking = require("../models/Booking");
const ContactMessage = require("../models/ContactMessage");
const Offer = require("../models/Offer");

const requireAuth = require("../middleware/auth");
const { requireAdmin } = require("../middleware/auth");
const { verifyCsrf } = require("../middleware/csrf");

const router = express.Router();

const BOOKING_STATUSES = [
  "Pending",
  "Under Review",
  "In Discussion",
  "Accepted",
  "Completed",
  "Cancelled"
];

// All admin routes require authentication and admin role.
router.use(requireAuth, requireAdmin);

// Protect every data-changing request with CSRF verification.
router.use((req, res, next) => {
  if (["POST", "PATCH", "PUT", "DELETE"].includes(req.method)) {
    return verifyCsrf(req, res, next);
  }

  next();
});

// ==========================================
// ADMIN OVERVIEW
// ==========================================

router.get("/overview", async (req, res) => {
  try {
    const [
      totalUsers,
      totalBookings,
      totalMessages,
      activeOffers,
      bookingStatuses
    ] = await Promise.all([
      User.countDocuments(),
      Booking.countDocuments(),
      ContactMessage.countDocuments(),
      Offer.countDocuments({ active: true }),
      Booking.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    res.json({
      success: true,
      overview: {
        totalUsers,
        totalBookings,
        totalMessages,
        activeOffers,
        bookingStatuses
      }
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load admin overview."
    });
  }
});

// ==========================================
// USERS MANAGEMENT
// ==========================================

router.get("/users", async (req, res) => {
  try {
    const users = await User.find()
      .select("name email phone role createdAt")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({
      success: true,
      users
    });
  } catch (error) {
    console.error("Admin users error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load users."
    });
  }
});

// ==========================================
// BOOKINGS MANAGEMENT
// ==========================================

router.get("/bookings", async (req, res) => {
  try {
    const filter = {};

    if (req.query.status) {
      if (!BOOKING_STATUSES.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status."
        });
      }

      filter.status = req.query.status;
    }

    const bookings = await Booking.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({
      success: true,
      bookings
    });
  } catch (error) {
    console.error("Admin bookings error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load bookings."
    });
  }
});

router.patch("/bookings/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID."
      });
    }

    if (!BOOKING_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status."
      });
    }

    const booking = await Booking.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true, runValidators: true }
    );

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found."
      });
    }

    res.json({
      success: true,
      message: "Booking status updated.",
      booking
    });
  } catch (error) {
    console.error("Booking update error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update booking."
    });
  }
});

// ==========================================
// CUSTOMER MESSAGES
// ==========================================

router.get("/messages", async (req, res) => {
  try {
    const messages = await ContactMessage.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({
      success: true,
      messages
    });
  } catch (error) {
    console.error("Admin messages error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load messages."
    });
  }
});

router.delete("/messages/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID."
      });
    }

    const message = await ContactMessage.findByIdAndDelete(
      req.params.id
    );

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found."
      });
    }

    res.json({
      success: true,
      message: "Message deleted successfully."
    });
  } catch (error) {
    console.error("Message deletion error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to delete message."
    });
  }
});

// ==========================================
// OFFERS MANAGEMENT
// ==========================================

router.get("/offers", async (req, res) => {
  try {
    const offers = await Offer.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({
      success: true,
      offers
    });
  } catch (error) {
    console.error("Admin offers error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load offers."
    });
  }
});

router.post("/offers", async (req, res) => {
  try {
    const {
      title,
      description = "",
      discountPercentage,
      active = true,
      expiresAt = null
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid offer title is required."
      });
    }

    const discount = Number(discountPercentage);

    if (
      !Number.isFinite(discount) ||
      discount < 0 ||
      discount > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Discount must be between 0 and 100."
      });
    }

    const offer = await Offer.create({
      title: title.trim(),
      description,
      discountPercentage: discount,
      active: Boolean(active),
      expiresAt: expiresAt || null
    });

    res.status(201).json({
      success: true,
      message: "Offer created successfully.",
      offer
    });
  } catch (error) {
    console.error("Offer creation error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to create offer."
    });
  }
});

router.patch("/offers/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid offer ID."
      });
    }

    const allowedFields = [
      "title",
      "description",
      "discountPercentage",
      "active",
      "expiresAt"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided."
      });
    }

    if (updates.title !== undefined) {
      if (
        typeof updates.title !== "string" ||
        !updates.title.trim() ||
        updates.title.trim().length > 120
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid offer title."
        });
      }

      updates.title = updates.title.trim();
    }

    if (updates.discountPercentage !== undefined) {
      const discount = Number(updates.discountPercentage);

      if (
        !Number.isFinite(discount) ||
        discount < 0 ||
        discount > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Discount must be between 0 and 100."
        });
      }

      updates.discountPercentage = discount;
    }

    const offer = await Offer.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: "Offer not found."
      });
    }

    res.json({
      success: true,
      message: "Offer updated successfully.",
      offer
    });
  } catch (error) {
    console.error("Offer update error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update offer."
    });
  }
});

router.delete("/offers/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid offer ID."
      });
    }

    const offer = await Offer.findByIdAndDelete(req.params.id);

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: "Offer not found."
      });
    }

    res.json({
      success: true,
      message: "Offer deleted successfully."
    });
  } catch (error) {
    console.error("Offer deletion error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to delete offer."
    });
  }
});

module.exports = router;
