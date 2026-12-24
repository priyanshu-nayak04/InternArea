const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema(
  {
    applicationId: { type: String, required: true, index: true },
    senderUid: { type: String, required: true },
    senderName: { type: String, required: true },
    recipientUid: { type: String, required: true, index: true },
    text: { type: String, required: true, trim: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Message", MessageSchema);
