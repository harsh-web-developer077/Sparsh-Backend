
const { z } = require("zod");

const emailSchema = z.string()
  .trim()
  .email("Enter a valid email address.")
  .max(150)
  .transform(value => value.toLowerCase());

const signupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(20).optional().default("")
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128)
});

const bookingSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  phone: z.string().trim().min(7).max(20),
  service: z.string().trim().min(2).max(100),
  budget: z.string().trim().max(80).optional().default(""),
  description: z.string().trim().min(10).max(3000),
  timeline: z.string().trim().max(100).optional().default("")
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  phone: z.string().trim().max(20).optional().default(""),
  subject: z.string().trim().max(150).optional().default(""),
  message: z.string().trim().min(5).max(3000)
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional()
}).refine(data => Object.keys(data).length > 0);

const resetRequestSchema = z.object({
  email: emailSchema
});

const resetPasswordSchema = z.object({
  token: z.string().min(32).max(200),
  password: z.string().min(8).max(128)
});

module.exports = {
  signupSchema,
  loginSchema,
  bookingSchema,
  contactSchema,
  profileSchema,
  resetRequestSchema,
  resetPasswordSchema
};
