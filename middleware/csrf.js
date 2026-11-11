const crypto = require("crypto");

const isProduction = process.env.NODE_ENV === "production";

const csrfCookieOptions = {
  httpOnly: false,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/"
};

function issueCsrfToken(req, res, next) {
  const token = crypto.randomBytes(32).toString("hex");

  res.cookie("sparsh_csrf", token, {
    ...csrfCookieOptions,
    maxAge: 24 * 60 * 60 * 1000
  });

  // Keep the newly generated token available to the route.
  req.csrfToken = token;
  next();
}

function verifyCsrf(req, res, next) {
  const cookieToken = req.cookies?.sparsh_csrf;
  const headerToken = req.get("X-CSRF-Token");

  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string"
  ) {
    return res.status(403).json({
      success: false,
      message: "CSRF token missing. Refresh the page and try again."
    });
  }

  const cookieBuffer = Buffer.from(cookieToken);
  const headerBuffer = Buffer.from(headerToken);

  if (
    cookieBuffer.length !== headerBuffer.length ||
    !crypto.timingSafeEqual(cookieBuffer, headerBuffer)
  ) {
    return res.status(403).json({
      success: false,
      message: "Invalid CSRF token. Refresh the page and try again."
    });
  }

  next();
}

module.exports = {
  issueCsrfToken,
  verifyCsrf
};