
const mongoose = require("mongoose");

const contactMessageSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80
  },

  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    maxlength: 150
  },

  phone: {
    type: String,
    default: "",
    maxlength: 20
  },

  subject: {
    type: String,
    default: "",
    maxlength: 150
  },

  message: {
    type: String,
    required: true,
    maxlength: 3000
  }
}, {
  timestamps: true
});

module.exports = mongoose.model(
  "ContactMessage",
  contactMessageSchema
);
