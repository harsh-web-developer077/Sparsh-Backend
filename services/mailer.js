
const nodemailer = require("nodemailer");

async function sendPasswordResetEmail(email, resetLink) {
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
    MAIL_FROM
  } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !MAIL_FROM) {
    throw new Error("Email service is not configured.");
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: SMTP_SECURE === "true",
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });

  await transporter.sendMail({
    from: MAIL_FROM,
    to: email,
    subject: "Reset your Sparsh Portfolio password",
    text: `Use this link to reset your password: ${resetLink}\n\nThis link expires in 30 minutes. If you did not request this, ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px">
        <h2>Password reset request</h2>
        <p>We received a request to reset your Sparsh Portfolio password.</p>
        <p>
          <a href="${resetLink}"
             style="display:inline-block;padding:12px 22px;background:#2563eb;color:white;text-decoration:none;border-radius:8px">
            Reset Password
          </a>
        </p>
        <p>This link expires in 30 minutes and can only be used once.</p>
        <p>If you did not request this, you can ignore this email.</p>
      </div>
    `
  });
}

module.exports = { sendPasswordResetEmail };
