
const express = require("express");
const mongoose = require("mongoose");

const User = require("../models/User");
const Booking = require("../models/Booking");
const ContactMessage = require("../models/ContactMessage");
const Offer = require("../models/Offer");

const requireAuth = require("../middleware/auth");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

const BOOKING_STATUSES = [
  "Pending",
  "Under Review",
  "In Discussion",
  "Accepted",
  "Completed",
  "Cancelled"
];

// All routes below require admin authentication.
router.use(requireAuth, requireAdmin);


// 1. Dashboard overview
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
    res.status(500).json({
      success: false,
      message: "Unable to load dashboard overview."
    });
  }
});


// 2. Get all users
router.get("/users", async (req, res) => {
  try {
    const users = await User.find()
      .select("name email phone role createdAt")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to load users."
    });
  }
});


// 3. Get all bookings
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
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({
      success: true,
      count: bookings.length,
      bookings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to load bookings."
    });
  }
});


// 4. Update booking status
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
    res.status(500).json({
      success: false,
      message: "Unable to update booking."
    });
  }
});


// 5. Get customer messages
router.get("/messages", async (req, res) => {
  try {
    const messages = await ContactMessage.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({
      success: true,
      count: messages.length,
      messages
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to load messages."
    });
  }
});


// 6. Delete customer message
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
      message: "Customer message deleted."
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to delete message."
    });
  }
});


// 7. Get all offers
router.get("/offers", async (req, res) => {
  try {
    const offers = await Offer.find()
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: offers.length,
      offers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to load offers."
    });
  }
});


// 8. Create offer
router.post("/offers", async (req, res) => {
  try {
    const {
      title,
      description,
      discountPercentage,
      active,
      expiresAt
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof discountPercentage !== "number" ||
      !Number.isFinite(discountPercentage) ||
      discountPercentage < 0 ||
      discountPercentage > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid title and discount percentage are required."
      });
    }

    const offer = await Offer.create({
      title: title.trim(),
      description,
      discountPercentage,
      ...(typeof active === "boolean" ? { active } : {}),
      ...(expiresAt !== undefined ? { expiresAt } : {})
    });

    res.status(201).json({
      success: true,
      message: "Offer created successfully.",
      offer
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "Unable to create offer."
    });
  }
});


// 9. Edit offer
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
    res.status(400).json({
      success: false,
      message: error.message || "Unable to update offer."
    });
  }
});


// 10. Delete offer
router.delete("/offers/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid offer ID."
      });
    }

    const offer = await Offer.findByIdAndDelete(
      req.params.id
    );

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
    res.status(500).json({
      success: false,
      message: "Unable to delete offer."
    });
  }
});

module.exports = router;
