const mongoose = require("mongoose");

const FriendRequestSchema = new mongoose.Schema(
  {
    fromUid: { type: String, required: true, index: true },
    toUid: { type: String, required: true, index: true },
    status: { type: String, enum: ["pending", "accepted", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

FriendRequestSchema.index({ fromUid: 1, toUid: 1 }, { unique: true });

module.exports = mongoose.model("FriendRequest", FriendRequestSchema);
