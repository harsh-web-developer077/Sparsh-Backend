
const mongoose = require("mongoose");

const offerSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },

  description: {
    type: String,
    default: "",
    maxlength: 1000
  },

  discountPercentage: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },

  active: {
    type: Boolean,
    default: true
  },

  expiresAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("Offer", offerSchema);
