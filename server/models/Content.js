const mongoose = require("mongoose");

const contentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Content title is required"],
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    type: {
      type: String,
      enum: [
        "announcement",
        "destination",
        "travel-tip",
        "blog",
        "faq",
      ],
      default: "announcement",
    },

    status: {
      type: String,
      enum: ["published", "draft"],
      default: "published",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

contentSchema.index({ type: 1 });
contentSchema.index({ status: 1 });
contentSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Content", contentSchema);