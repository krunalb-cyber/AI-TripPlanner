
const express = require("express");
const { body } = require("express-validator");
const rateLimit = require("express-rate-limit");

const {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  changePassword,
  forgotPassword,
  verifyResetOTP,
  resetPassword,
  getMe,
  updateProfile,
} = require("../controllers/authControllerNew");

const {
  protect,
  authorize,
  checkAccountStatus,
  userRateLimit,
} = require("../middleware/auth");

const router = express.Router();

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const strictAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: "Too many password reset attempts. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Registration validation
const registerValidation = [
  body("name")
    .trim()
    .isLength({ min: 2, max: 50 })
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage("Name must be 2-50 characters and contain only letters"),

  body("email")
    .isEmail()
    .normalizeEmail()
    .isLength({ max: 254 })
    .withMessage("Please provide a valid email address"),

  body("password")
    .isLength({ min: 8, max: 128 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .withMessage(
      "Password must be at least 8 characters with uppercase, lowercase, number, and special character"
    ),

  body("phone")
    .optional()
    .isMobilePhone()
    .withMessage("Please provide a valid phone number"),

  body("dateOfBirth")
    .optional()
    .isISO8601()
    .withMessage("Please provide a valid date of birth"),
];

// Login validation
const loginValidation = [
  body("email")
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email"),

  body("password")
    .notEmpty()
    .withMessage("Password is required"),
];

// Password reset validation
const passwordResetValidation = [
  body("email")
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email"),

  body("otp")
    .matches(/^\d{6}$/)
    .withMessage("OTP must be 6 digits"),

  body("newPassword")
    .isLength({ min: 8, max: 128 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .withMessage(
      "Password must be 8+ characters with uppercase, lowercase, number, and special character"
    ),
];

// Profile update validation
const profileUpdateValidation = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage("Name must be 2-50 characters and contain only letters"),

  body("email")
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email"),

  body("phone")
    .optional()
    .isMobilePhone()
    .withMessage("Please provide a valid phone number"),
];

// =======================
// PUBLIC ROUTES
// =======================

// Register
router.post("/register", authLimiter, registerValidation, register);

// Login
router.post("/login", authLimiter, loginValidation, login);

// Refresh token
router.post("/refresh", refresh);

// Forgot password - Send OTP
router.post(
  "/forgot-password",
  strictAuthLimiter,
  [
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Please provide a valid email"),
  ],
  forgotPassword
);

// Verify OTP
router.post(
  "/verify-reset-otp",
  strictAuthLimiter,
  [
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Please provide a valid email"),

    body("otp")
      .matches(/^\d{6}$/)
      .withMessage("OTP must be 6 digits"),
  ],
  verifyResetOTP
);

// Reset password
router.post(
  "/reset-password",
  strictAuthLimiter,
  passwordResetValidation,
  resetPassword
);

// =======================
// PROTECTED ROUTES
// =======================

// Get current user
router.get("/me", protect, checkAccountStatus, getMe);

// Update profile
router.put(
  "/profile",
  protect,
  checkAccountStatus,
  userRateLimit(20, 15 * 60 * 1000),
  profileUpdateValidation,
  updateProfile
);

// Change password
router.post(
  "/change-password",
  protect,
  checkAccountStatus,
  strictAuthLimiter,
  [
    body("currentPassword")
      .notEmpty()
      .withMessage("Current password is required"),

    body("newPassword")
      .isLength({ min: 8, max: 128 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
      .withMessage(
        "New password must be 8+ characters with uppercase, lowercase, number, and special character"
      ),
  ],
  changePassword
);

// Logout
router.post("/logout", protect, logout);

// Logout all devices
router.post("/logout-all", protect, logoutAll);

module.exports = router;
