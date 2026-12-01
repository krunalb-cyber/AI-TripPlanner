const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const Trip = require("../models/Trip");
const Content = require("../models/Content");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.use(protect, authorize("admin", "superadmin"));


// =========================
// ADMIN STATS
// =========================
router.get("/stats", async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      admins,
      totalTrips,
    ] = await Promise.all([
      // Normal users only
      User.countDocuments({
        role: "user",
      }),

      // Active normal users
      User.countDocuments({
        role: "user",
        isActive: true,
      }),

      // Inactive normal users
      User.countDocuments({
        role: "user",
        isActive: false,
      }),

      // Admin + Superadmin
      User.countDocuments({
        role: {
          $in: ["admin", "superadmin"],
        },
      }),

      // Total trips
      Trip.countDocuments(),
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        admins,
        totalTrips,
      },
    });
  } catch (error) {
    console.error("Admin stats error:", error);

    res.status(500).json({
      success: false,
      message: "Could not load admin statistics",
    });
  }
});


// =========================
// GET ALL USERS
// =========================
router.get("/users", async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();

    const filter = search
      ? {
          $or: [
            {
              name: {
                $regex: search,
                $options: "i",
              },
            },
            {
              email: {
                $regex: search,
                $options: "i",
              },
            },
          ],
        }
      : {};

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(200);

    res.json({
      success: true,
      users,
    });
  } catch (error) {
    console.error("Get users error:", error);

    res.status(500).json({
      success: false,
      message: "Could not load users",
    });
  }
});


// =========================
// EDIT USER
// =========================
router.patch("/users/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id",
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (
      String(req.params.id) === String(req.user._id) &&
      req.body.role &&
      req.body.role !== req.user.role
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own admin role",
      });
    }

    if (
      typeof req.body.name === "string" &&
      req.body.name.trim()
    ) {
      user.name = req.body.name.trim();
    }

    if (
      typeof req.body.email === "string" &&
      req.body.email.trim()
    ) {
      user.email = req.body.email.trim().toLowerCase();
    }

    if (
      typeof req.body.password === "string" &&
      req.body.password.trim()
    ) {
      user.password = req.body.password.trim();
    }

    if (
      req.body.role &&
      ["user", "admin", "superadmin"].includes(req.body.role)
    ) {
      user.role = req.body.role;
    }

    if (typeof req.body.isActive === "boolean") {
      user.isActive = req.body.isActive;
    }

    await user.save();

    const safeUser = await User.findById(user._id)
      .select("-password");

    res.json({
      success: true,
      message: "User updated successfully",
      user: safeUser,
    });

  } catch (error) {
    console.error("Admin update user error:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Email already exists",
      });
    }

    res.status(500).json({
      success: false,
      message: "Could not update user",
    });
  }
});


// =========================
// DELETE USER
// =========================
router.delete("/users/:id", async (req, res) => {
  try {
    if (
      String(req.params.id) ===
      String(req.user._id)
    ) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account",
      });
    }

    const user = await User.findByIdAndDelete(
      req.params.id
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await Trip.deleteMany({
      user: user._id,
    });

    res.json({
      success: true,
      message: "User and their trips deleted",
    });

  } catch (error) {
    console.error("Delete user error:", error);

    res.status(500).json({
      success: false,
      message: "Could not delete user",
    });
  }
});


// =========================
// GET ALL TRIPS
// =========================
router.get("/trips", async (req, res) => {
  try {
    const trips = await Trip.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(300);

    res.json({
      success: true,
      trips,
    });

  } catch (error) {
    console.error("Get trips error:", error);

    res.status(500).json({
      success: false,
      message: "Could not load trips",
    });
  }
});


// =========================
// EDIT TRIP
// =========================
router.patch("/trips/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid trip id",
      });
    }

    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    if (
      typeof req.body.title === "string" &&
      req.body.title.trim()
    ) {
      trip.title = req.body.title.trim();
    }

    if (typeof req.body.description === "string") {
      trip.description = req.body.description;
    }

    if (req.body.destination) {
      if (
        typeof req.body.destination.city === "string" &&
        req.body.destination.city.trim()
      ) {
        trip.destination.city =
          req.body.destination.city.trim();
      }

      if (
        typeof req.body.destination.country === "string" &&
        req.body.destination.country.trim()
      ) {
        trip.destination.country =
          req.body.destination.country.trim();
      }

      if (req.body.destination.coordinates) {
        if (
          typeof req.body.destination.coordinates.lat ===
          "number"
        ) {
          trip.destination.coordinates.lat =
            req.body.destination.coordinates.lat;
        }

        if (
          typeof req.body.destination.coordinates.lng ===
          "number"
        ) {
          trip.destination.coordinates.lng =
            req.body.destination.coordinates.lng;
        }
      }
    }

    if (req.body.preferences) {
      const preferences = req.body.preferences;

      if (preferences.budget) {
        if (
          typeof preferences.budget.min === "number"
        ) {
          trip.preferences.budget.min =
            preferences.budget.min;
        }

        if (
          typeof preferences.budget.max === "number"
        ) {
          trip.preferences.budget.max =
            preferences.budget.max;
        }

        if (
          typeof preferences.budget.currency === "string"
        ) {
          trip.preferences.budget.currency =
            preferences.budget.currency;
        }
      }

      if (
        typeof preferences.duration === "number"
      ) {
        trip.preferences.duration =
          preferences.duration;
      }

      if (
        typeof preferences.travelStyle === "string" &&
        [
          "budget",
          "mid-range",
          "luxury",
          "adventure",
          "relaxation",
          "cultural",
        ].includes(preferences.travelStyle)
      ) {
        trip.preferences.travelStyle =
          preferences.travelStyle;
      }

      if (
        typeof preferences.groupSize === "number"
      ) {
        trip.preferences.groupSize =
          preferences.groupSize;
      }

      if (Array.isArray(preferences.interests)) {
        trip.preferences.interests =
          preferences.interests;
      }

      if (
        typeof preferences.accommodation === "string" &&
        [
          "hotel",
          "hostel",
          "apartment",
          "resort",
        ].includes(preferences.accommodation)
      ) {
        trip.preferences.accommodation =
          preferences.accommodation;
      }

      if (Array.isArray(preferences.transport)) {
        trip.preferences.transport =
          preferences.transport;
      }
    }

    if (
      typeof req.body.status === "string" &&
      [
        "draft",
        "upcoming",
        "ongoing",
        "completed",
        "cancelled",
      ].includes(req.body.status)
    ) {
      trip.status = req.body.status;
    }

    if (req.body.startDate) {
      const startDate = new Date(req.body.startDate);

      if (!isNaN(startDate.getTime())) {
        trip.startDate = startDate;
      }
    }

    if (req.body.endDate) {
      const endDate = new Date(req.body.endDate);

      if (!isNaN(endDate.getTime())) {
        trip.endDate = endDate;
      }
    }

    if (typeof req.body.notes === "string") {
      trip.notes = req.body.notes;
    }

    if (typeof req.body.isPublic === "boolean") {
      trip.isPublic = req.body.isPublic;
    }

    if (Array.isArray(req.body.tags)) {
      trip.tags = req.body.tags;
    }

    await trip.save();

    const updatedTrip = await Trip.findById(trip._id)
      .populate("user", "name email");

    res.json({
      success: true,
      message: "Trip updated successfully",
      trip: updatedTrip,
    });

  } catch (error) {
    console.error("Admin update trip error:", error);

    res.status(500).json({
      success: false,
      message: "Could not update trip",
    });
  }
});


// =========================
// DELETE TRIP
// =========================
router.delete("/trips/:id", async (req, res) => {
  try {
    const trip = await Trip.findByIdAndDelete(
      req.params.id
    );

    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    res.json({
      success: true,
      message: "Trip deleted",
    });

  } catch (error) {
    console.error("Delete trip error:", error);

    res.status(500).json({
      success: false,
      message: "Could not delete trip",
    });
  }
});


// ======================================================
// CONTENT MANAGEMENT
// ======================================================


// =========================
// GET ALL CONTENT
// GET /api/admin/content
// =========================
router.get("/content", async (req, res) => {
  try {
    const content = await Content.find()
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .limit(300);

    res.json({
      success: true,
      content,
    });

  } catch (error) {
    console.error("Get content error:", error);

    res.status(500).json({
      success: false,
      message: "Could not load content",
    });
  }
});


// =========================
// CREATE CONTENT
// POST /api/admin/content
// =========================
router.post("/content", async (req, res) => {
  try {
    const {
      title,
      description,
      type,
      status,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Content title is required",
      });
    }

    const content = await Content.create({
      title: title.trim(),
      description: description || "",
      type: type || "announcement",
      status: status || "published",
      createdBy: req.user._id,
    });

    const populatedContent = await Content.findById(
      content._id
    ).populate("createdBy", "name email");

    res.status(201).json({
      success: true,
      message: "Content created successfully",
      content: populatedContent,
    });

  } catch (error) {
    console.error("Create content error:", error);

    res.status(500).json({
      success: false,
      message: "Could not create content",
    });
  }
});


// =========================
// UPDATE CONTENT
// PATCH /api/admin/content/:id
// =========================
router.patch("/content/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid content id",
      });
    }

    const content = await Content.findById(
      req.params.id
    );

    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Content not found",
      });
    }

    if (
      typeof req.body.title === "string" &&
      req.body.title.trim()
    ) {
      content.title = req.body.title.trim();
    }

    if (
      typeof req.body.description === "string"
    ) {
      content.description =
        req.body.description;
    }

    if (
      typeof req.body.type === "string" &&
      [
        "announcement",
        "destination",
        "travel-tip",
        "blog",
        "faq",
      ].includes(req.body.type)
    ) {
      content.type = req.body.type;
    }

    if (
      typeof req.body.status === "string" &&
      ["published", "draft"].includes(
        req.body.status
      )
    ) {
      content.status = req.body.status;
    }

    await content.save();

    const updatedContent =
      await Content.findById(content._id)
        .populate("createdBy", "name email");

    res.json({
      success: true,
      message: "Content updated successfully",
      content: updatedContent,
    });

  } catch (error) {
    console.error("Update content error:", error);

    res.status(500).json({
      success: false,
      message: "Could not update content",
    });
  }
});


// =========================
// DELETE CONTENT
// DELETE /api/admin/content/:id
// =========================
router.delete("/content/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid content id",
      });
    }

    const content = await Content.findByIdAndDelete(
      req.params.id
    );

    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Content not found",
      });
    }

    res.json({
      success: true,
      message: "Content deleted successfully",
    });

  } catch (error) {
    console.error("Delete content error:", error);

    res.status(500).json({
      success: false,
      message: "Could not delete content",
    });
  }
});


module.exports = router;