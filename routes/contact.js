
const express = require("express");

const ContactMessage = require("../models/ContactMessage");
const { verifyCsrf } = require("../middleware/csrf");
const { contactSchema } = require("../utils/validation");

const router = express.Router();

// Submit contact message
router.post("/", verifyCsrf, async (req, res, next) => {
  try {
    const parsed = contactSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Please enter valid contact details.",
        errors: parsed.error.flatten()
      });
    }

    const contact = await ContactMessage.create(parsed.data);

    res.status(201).json({
      success: true,
      message: "Your message has been submitted successfully.",
      contactId: contact._id
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
