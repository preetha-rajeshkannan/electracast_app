const express = require("express");
const router = express.Router();
const { signup, login, appleLogin, verifyEmail, getMe, updateProfileImage, forgotPassword, resetPassword, verifyResetCode, completeOnboardingTour } = require("../controllers/userController");
const authMiddleware = require("../middlewares/auth.middleware");
const upload = require("../utils/upload");

router.post("/signup", signup);
router.post("/login", login);
router.post("/apple", appleLogin);
router.post("/verify-email", verifyEmail);
router.post("/forgot-password", forgotPassword);
router.post("/verify-reset-code", verifyResetCode);
router.post("/reset-password", resetPassword);
router.get("/me", authMiddleware, getMe);
router.post(
  "/upload-profile",
  authMiddleware,
  upload.single("image"),
  updateProfileImage,
);
router.post("/complete-onboarding-tour", authMiddleware, completeOnboardingTour);

module.exports = router;
