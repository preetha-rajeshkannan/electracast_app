const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendVerificationEmail } = require("../utils/sendEmail");
const { verifyEmailExistence } = require("../utils/emailVerifier");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
/**
 * SIGNUP
 * Body: { name, email, password }
 */

exports.signup = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    console.log("📝 Signup Request Received:", { name, email, role }); // Debug Log

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ success: false, message: "All fields required" });
    }

    // Verify if the email address actually exists (Non-blocking warning)
    const isValid = await verifyEmailExistence(email);
    if (!isValid) {
      console.warn(`Warning: Email verification failed for ${email}`);
      // In production, you might want to block: 
      // return res.status(400).json({ success: false, message: "Invalid email address" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ where: { email: normalizedEmail } });
    if (existingUser) {
      // Check if user is blocked - prevent re-registration
      if (existingUser.status === 'blocked') {
        return res.status(403).json({
          success: false,
          message: "This email address is not allowed to register.",
        });
      }
      return res
        .status(409)
        .json({ success: false, message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 8);

    const allowedRoles = ["podcaster", "listener"];
    const normalizedRole = role?.toLowerCase();

    // Convert to Title Case to match Database ENUM ('Podcaster', 'Listener')
    const userRole = allowedRoles.includes(normalizedRole)
      ? normalizedRole.charAt(0).toUpperCase() + normalizedRole.slice(1)
      : "Listener";


    const verificationCode = crypto.randomInt(100000, 999999).toString();

    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role: userRole,
      verificationCode,
      verificationExpires: new Date(Date.now() + 10 * 60 * 1000),
      isVerified: false,
    });

    try {
      // Send email only if credentials exist
      if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        await sendVerificationEmail(email, verificationCode);
      } else {
        console.warn("⚠️ Email credentials missing in .env. Skipping email sending. Code:", verificationCode);
      }

      return res.status(201).json({
        success: true,
        message: "Verification code sent to email",
      });
    } catch (emailError) {
      console.error("Failed to send verification email:", emailError);

      // We keep the user record even if email failed to send.
      // The user can then use the 'resend code' feature or contact support.
      return res.status(201).json({
        success: true,
        message: "Account created, but we couldn't send the verification email. Please check your settings or contact support.",
        debugCode: process.env.NODE_ENV === 'development' ? verificationCode : undefined
      });
    }
  } catch (error) {
    console.error("Signup Error:", error);
    res.status(500).json({ success: false, message: error.message || "Server error" });
  }
};


exports.verifyEmail = async (req, res) => {
  try {
    const { email, code } = req.body;

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (user.isVerified) {
      return res
        .status(400)
        .json({ success: false, message: "Already verified" });
    }

    if (
      String(user.verificationCode) !== String(code) ||
      user.verificationExpires < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired code",
      });
    }

    // ✅ VERIFY USER
    user.isVerified = true;
    user.verificationCode = null;
    user.verificationExpires = null;
    await user.save();

    // 🔑 CREATE TOKEN (THIS WAS MISSING)
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.toLowerCase(),
        profileCompleted: user.profileCompleted,
        themeCompleted: user.themeCompleted,
        metadataCompleted: user.metadataCompleted,
      },
    });
  } catch (error) {
    console.error("Verify Error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};






exports.login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Email, password and role are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before logging in",
      });
    }

    // 🔒 Check if user is blocked
    if (user.status === 'blocked') {
      return res.status(403).json({
        success: false,
        message: "This account has been permanently blocked. Contact support for assistance.",
      });
    }

    // 🔒 Check if user is suspended
    if (user.status === 'suspended') {
      if (user.suspendedUntil && user.suspendedUntil > new Date()) {
        const suspendedUntilDate = new Date(user.suspendedUntil).toLocaleDateString();
        return res.status(403).json({
          success: false,
          message: `Your account is suspended until ${suspendedUntilDate}. Please try again later.`,
        });
      } else {
        // Suspension expired, auto-activate user
        user.status = 'active';
        user.suspendedUntil = null;
        await user.save();
      }
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const dbRole = user.role.trim().toLowerCase();
    const selectedRole = role.trim().toLowerCase();

    if (dbRole !== selectedRole) {
      return res.status(403).json({
        success: false,
        message: `This account is registered as ${dbRole}. Please login as ${dbRole}.`,
      });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: dbRole },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: dbRole,

          // ✅ REQUIRED FLAGS
          profileCompleted: user.profileCompleted,
          themeCompleted: user.themeCompleted,
          metadataCompleted: user.metadataCompleted,
        },
      },
    });
  } catch (error) {
    console.error("Login Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


exports.getMe = async (req, res) => {
  try {
    // 🔥 FORCE NO CACHE
    res.set("Cache-Control", "no-store");

    const profileImage = req.user.profileImage;
    // Return relative path. Frontend will normalize this.
    return res.status(200).json({
      success: true,
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        profileImage: profileImage,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
};


// controllers/userController.js
exports.updateProfileImage = async (req, res) => {
  try {
    const relativePath = `/uploads/${req.file.filename}`;

    await User.update(
      { profileImage: relativePath },
      { where: { id: req.user.id } }
    );

    return res.json({
      success: true,
      image: relativePath,
    });
  } catch (err) {
    res.status(500).json({ message: "Image upload failed" });
  }
};


// Forgot Password - Send OTP
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const verificationCode = crypto.randomInt(100000, 999999).toString();
    user.verificationCode = verificationCode;
    user.verificationExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins
    await user.save();

    // Send email with OTP
    await sendVerificationEmail(email, verificationCode);

    return res.status(200).json({
      success: true,
      message: "OTP sent to your email",
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// Reset Password - Final Step
exports.resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    const user = await User.findOne({ where: { email: email.toLowerCase() } });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Verify code
    if (
      String(user.verificationCode) !== String(code) ||
      user.verificationExpires < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired code",
      });
    }

    // Hash and update password
    const hashedPassword = await bcrypt.hash(newPassword, 8);
    user.password = hashedPassword;
    user.verificationCode = null;
    user.verificationExpires = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now login.",
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// Verify OTP for Reset Password (Standalone)
exports.verifyResetCode = async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ success: false, message: "Email and code are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (
      String(user.verificationCode) !== String(code) ||
      user.verificationExpires < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired code",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Code verified",
    });
  } catch (error) {
    console.error("Verify Reset Code Error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
exports.completeOnboardingTour = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findByPk(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    user.onboardingTourCompleted = true;
    await user.save();

    res.json({
      success: true,
      message: "Onboarding tour marked as completed",
    });
  } catch (err) {
    console.error("completeOnboardingTour error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
