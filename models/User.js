
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 150
  },

  password: {
    type: String,
    required: true,
    select: false
  },

  phone: {
    type: String,
    default: "",
    maxlength: 20
  },

  role: {
    type: String,
    enum: ["customer", "admin"],
    default: "customer"
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("User", userSchema);
