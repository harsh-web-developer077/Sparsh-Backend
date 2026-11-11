
const express = require("express");

const Offer = require("../models/Offer");

const router = express.Router();

// Get active offers
router.get("/", async (req, res, next) => {
  try {
    const now = new Date();

    const offers = await Offer.find({
      active: true,
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: now } }
      ]
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: offers.length,
      offers
    });
  } catch (error) {
    next(error);
  }
});

// Create an offer (admin only)
router.post("/", async (req, res, next) => {
  try {
    const adminKey = process.env.ADMIN_API_KEY;

    if (!adminKey || req.get("X-Admin-Key") !== adminKey) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied."
      });
    }

    const { title, description, discountPercentage, expiresAt } = req.body;

    if (
      typeof title !== "string" ||
      title.trim().length < 3 ||
      title.trim().length > 120 ||
      typeof discountPercentage !== "number" ||
      !Number.isFinite(discountPercentage) ||
      discountPercentage < 0 ||
      discountPercentage > 100 ||
      (description !== undefined &&
        (typeof description !== "string" || description.length > 1000)) ||
      (expiresAt !== undefined &&
        expiresAt !== null &&
        !Number.isFinite(Date.parse(expiresAt)))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid offer details."
      });
    }

    const offer = await Offer.create({
      title: title.trim(),
      description: description || "",
      discountPercentage,
      expiresAt: expiresAt || null
    });

    res.status(201).json({
      success: true,
      message: "Offer created successfully.",
      offer
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
