// ---------- routes/userRoutes.js ----------

const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

// ---------- Define Schema ----------
const userSchema = new mongoose.Schema(
  {
    fullname: { type: String, required: true },
    mobile: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    age: Number,
    gender: String,
    password: { type: String, required: true },
    searchHistory: [
      {
        query: { type: String },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// ✅ Avoid model overwrite errors in dev mode
const User = mongoose.models.User || mongoose.model("User", userSchema);

// ---------- Test Route ----------
router.get("/test", (req, res) => {
  res.json({ message: "✅ User routes working fine!" });
});


// ---------- SIGN-UP (Registration) ----------
router.post("/signin", async (req, res) => {
  const { fullname, mobile, email, age, gender, password } = req.body;

  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.json({
        success: false,
        message: "⚠️ User already exists! Please log in instead.",
      });
    }

    const newUser = new User({ fullname, mobile, email, age, gender, password });
    await newUser.save();

    console.log("✅ New user created:", newUser._id);
    res.json({
      success: true,
      message: "🎉 Account created successfully!",
      id: newUser._id,
    });
  } catch (err) {
    console.error("❌ Error during signup:", err);
    res.status(500).json({
      success: false,
      message: "Server error during signup.",
    });
  }
});


// ---------- LOGIN ----------
router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.findOne({
      $or: [{ email: username }, { mobile: username }],
    });

    if (!user) {
      return res.json({ success: false, message: "❌ User not found!" });
    }

    if (user.password !== password) {
      return res.json({ success: false, message: "⚠️ Incorrect password!" });
    }

    console.log("✅ Login successful for:", user._id);
    res.json({
      success: true,
      message: "✅ Login successful",
      id: user._id,
      fullname: user.fullname,
      email: user.email,
      mobile: user.mobile,
      age: user.age,
      gender: user.gender,
    });
  } catch (err) {
    console.error("❌ Login error:", err);
    res
      .status(500)
      .json({ success: false, message: "Server error during login." });
  }
});


// ---------- SAVE SEARCH HISTORY ----------
router.post("/save-search", async (req, res) => {
  const { userId, query } = req.body;

  if (!userId || !query) {
    return res.status(400).json({ error: "Missing userId or query" });
  }

  try {
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $push: { searchHistory: { query } } },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ error: "User not found" });
    }

    console.log(`🔍 Search saved for user ${userId}:`, query);
    res.json({
      success: true,
      message: "Search query saved successfully!",
      history: updatedUser.searchHistory,
    });
  } catch (err) {
    console.error("❌ Error saving search:", err);
    res.status(500).json({ error: "Server error while saving search." });
  }
});


// ---------- PROFILE ROUTES ----------

// ✅ Get user profile by ID
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password"); // hide password
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, user });
  } catch (err) {
    console.error("❌ Error fetching user:", err);
    res.status(500).json({ success: false, message: "Server error fetching profile" });
  }
});

// ✅ Update user profile by ID
router.put("/:id", async (req, res) => {
  try {
    const { fullname, email, mobile, age, gender } = req.body;
    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { fullname, email, mobile, age, gender },
      { new: true }
    );
    if (!updatedUser)
      return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, user: updatedUser });
  } catch (err) {
    console.error("❌ Error updating user:", err);
    res.status(500).json({ success: false, message: "Server error updating profile" });
  }
});

// ✅ Delete user by ID
router.delete("/:id", async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser)
      return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, message: "User deleted successfully" });
  } catch (err) {
    console.error("❌ Error deleting user:", err);
    res.status(500).json({ success: false, message: "Server error deleting profile" });
  }
});

module.exports = router;
