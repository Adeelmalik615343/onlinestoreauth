const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

// ============================================================
// ADMIN CONFIGURATION
// ============================================================

// Hard-coded admin credentials
const ADMIN_EMAIL = "admin@pizzahut.com";
const ADMIN_PASSWORD = "Admin1234";

// JWT secret
const JWT_SECRET =
  process.env.JWT_SECRET || "your-secret-key";


// ============================================================
// ADMIN LOGIN
// ============================================================

router.post("/admin/login", (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      email === ADMIN_EMAIL &&
      password === ADMIN_PASSWORD
    ) {
      return res.json({
        success: true,
        message: "Login successful",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });

  } catch (error) {
    console.error("Admin login error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
});


// ============================================================
// USER SIGNUP
// ============================================================

router.post("/signup", async (req, res) => {
  try {
    const {
      name,
      email,
      password,
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      email,
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });
    }

    // Create user
    const user = new User({
      name,
      email,
      password,
    });

    await user.save();

    // Generate JWT
    const token = jwt.sign(
      {
        userId: user._id,
      },
      JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    return res.json({
      success: true,
      message: "User created successfully",

      token,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });

  } catch (error) {
    console.error(
      "Signup error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Server error",
    });
  }
});


// ============================================================
// USER LOGIN
// ============================================================

router.post("/login", async (req, res) => {
  try {
    const {
      email,
      password,
    } = req.body;

    // Find user
    const user = await User.findOne({
      email,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message:
          "Invalid email or password",
      });
    }

    // Check password
    const isMatch =
      await user.comparePassword(
        password
      );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message:
          "Invalid email or password",
      });
    }

    // Generate JWT
    const token = jwt.sign(
      {
        userId: user._id,
      },
      JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    return res.json({
      success: true,
      message: "Login successful",

      token,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });

  } catch (error) {
    console.error(
      "Login error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
});


// ============================================================
// MIDDLEWARE TO VERIFY JWT
// ============================================================

const verifyToken = (
  req,
  res,
  next
) => {

  const token = req
    .header("Authorization")
    ?.replace(
      "Bearer ",
      ""
    );

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "No token provided",
    });
  }

  try {

    const decoded = jwt.verify(
      token,
      JWT_SECRET
    );

    req.userId =
      decoded.userId;

    next();

  } catch (error) {

    return res.status(401).json({
      success: false,
      message: "Invalid token",
    });
  }
};


// ============================================================
// GET USER PROFILE
// ============================================================

router.get(
  "/profile",
  verifyToken,
  async (req, res) => {

    try {

      const user =
        await User.findById(
          req.userId
        ).select("-password");

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      return res.json({
        success: true,
        user,
      });

    } catch (error) {

      console.error(
        "Profile error:",
        error
      );

      return res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }
);


// ============================================================
// EXPORT
// ============================================================

module.exports = {
  router,
  verifyToken,
};
