
const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
  reference: {
    type: String,
    required: true,
    unique: true
  },

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },

  name: {
    type: String,
    required: true,
    maxlength: 80
  },

  email: {
    type: String,
    required: true,
    maxlength: 150
  },

  phone: {
    type: String,
    required: true,
    maxlength: 20
  },

  service: {
    type: String,
    required: true,
    maxlength: 100
  },

  budget: {
    type: String,
    default: "",
    maxlength: 80
  },

  description: {
    type: String,
    required: true,
    maxlength: 3000
  },

  timeline: {
    type: String,
    default: "",
    maxlength: 100
  },

  status: {
    type: String,
    enum: [
      "Pending",
      "Under Review",
      "In Discussion",
      "Accepted",
      "Completed",
      "Cancelled"
    ],
    default: "Pending"
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("Booking", bookingSchema);
