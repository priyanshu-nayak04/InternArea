const mongoose = require("mongoose");

const CommentSchema = new mongoose.Schema({
  uid: { type: String, required: true },
  name: { type: String, required: true },
  username: String,
  text: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now },
});

const ReportSchema = new mongoose.Schema({
  uid: { type: String, required: true },
  reason: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const EditHistorySchema = new mongoose.Schema({
  content: String,
  editedAt: { type: Date, default: Date.now },
});

const PostSchema = new mongoose.Schema(
  {
    authorUid: { type: String, required: true, index: true },
    authorName: { type: String, required: true },
    authorPhoto: { type: String, default: "" },
    authorUsername: { type: String, default: "" },
    friendCountAtPost: { type: Number, default: 0 },
    content: { type: String, trim: true, default: "" },
    mediaType: { type: String, enum: ["none", "image", "video"], default: "none" },
    mediaUrl: { type: String, default: "" },
    mediaHash: { type: String, default: "" },
    contentHash: { type: String, default: "", index: true },
    privacy: { type: String, enum: ["public", "friends"], default: "public" },
    hashtags: [{ type: String, lowercase: true, index: true }],
    mentions: [{ type: String, lowercase: true }],
    likes: [{ type: String }],
    comments: [CommentSchema],
    shares: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    savedBy: [{ type: String }],
    reports: [ReportSchema],
    isFlagged: { type: Boolean, default: false },
    editHistory: [EditHistorySchema],
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Post", PostSchema);
