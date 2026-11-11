
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const User = require("../models/User");
const PasswordResetToken = require("../models/PasswordResetToken");

const requireAuth = require("../middleware/auth");
const {
  issueCsrfToken,
  verifyCsrf
} = require("../middleware/csrf");

const {
  signupSchema,
  loginSchema,
  resetRequestSchema,
  resetPasswordSchema
} = require("../utils/validation");

const {
  sendPasswordResetEmail
} = require("../services/mailer");

const router = express.Router();

const COOKIE_NAME = process.env.COOKIE_NAME || "sparsh_token";
const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/"
};

// Obtain a CSRF token before sending protected POST requests.
router.get("/csrf", issueCsrfToken, (req, res) => {
  res.json({
    success: true,
    csrfToken: req.csrfToken
  });
});
// Register
router.post("/register", verifyCsrf, async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration details.",
        errors: parsed.error.flatten()
      });
    }

    const { name, email, password, phone } = parsed.data;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone
    });

    const token = jwt.sign(
      { id: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie(COOKIE_NAME, token, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully.",
    user: {
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role
}
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    next(error);
  }
});

// Login
router.post("/login", verifyCsrf, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login details."
      });
    }

    const { email, password } = parsed.data;

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Incorrect email or password."
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Incorrect email or password."
      });
    }

    const token = jwt.sign(
      { id: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie(COOKIE_NAME, token, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
      success: true,
      message: "Login successful.",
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
});


// Current logged-in user
router.get("/me", requireAuth, async (req, res, next) => {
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
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
});


// Logout
router.post("/logout", verifyCsrf, (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);

  res.json({
    success: true,
    message: "Logged out successfully."
  });
});

// Forgot password
router.post("/forgot-password", verifyCsrf, async (req, res, next) => {
  try {
    const parsed = resetRequestSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address."
      });
    }

    const genericMessage =
      "If an account exists for this email, password reset instructions will be sent.";

    const user = await User.findOne({
      email: parsed.data.email
    });

    if (!user) {
      return res.json({
        success: true,
        message: genericMessage
      });
    }

    const token = crypto.randomBytes(32).toString("hex");

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await PasswordResetToken.deleteMany({
      user: user._id
    });

    await PasswordResetToken.create({
      user: user._id,
      tokenHash,
      expiresAt
    });

    const frontendOrigin = process.env.FRONTEND_ORIGIN
      .split(",")[0]
      .trim();

    const resetLink =
      `${frontendOrigin}/reset-password.html?token=${token}`;

    try {
      await sendPasswordResetEmail(user.email, resetLink);
    } catch (mailError) {
      await PasswordResetToken.deleteMany({
        user: user._id
      });

      console.error(
        "Password reset email could not be sent:",
        mailError.message
      );
    }

    return res.json({
      success: true,
      message: genericMessage
    });
  } catch (error) {
    next(error);
  }
});

// Reset password
router.post("/reset-password", verifyCsrf, async (req, res, next) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid reset details."
      });
    }

    const { token, password } = parsed.data;

    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const resetRecord = await PasswordResetToken.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() }
    });

    if (!resetRecord) {
      return res.status(400).json({
        success: false,
        message: "Reset link is invalid or expired."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.findByIdAndUpdate(
      resetRecord.user,
      { password: hashedPassword },
      { new: true }
    );

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Reset link is invalid or expired."
      });
    }

    await PasswordResetToken.deleteMany({
      user: user._id
    });

    res.clearCookie(COOKIE_NAME, cookieOptions);

    res.json({
      success: true,
      message: "Password reset successfully. Please login again."
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
