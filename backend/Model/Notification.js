const mongoose = require("mongoose");

const NotificationSchema = new mongoose.Schema(
  {
    recipientUid: { type: String, required: true, index: true },
    senderUid: { type: String, required: true },
    senderName: { type: String, required: true },
    type: {
      type: String,
      enum: ["like", "comment", "share", "friend_request", "friend_accept", "mention", "system"],
      required: true,
    },
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post", default: null },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", NotificationSchema);
