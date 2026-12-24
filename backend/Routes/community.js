const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const Post = require("../Model/Post");
const UserProfile = require("../Model/UserProfile");
const FriendRequest = require("../Model/FriendRequest");
const Notification = require("../Model/Notification");
const config = require("../config/appConfig");

const BLOCKED_WORDS = ["spamlink", "scam", "phishing"];

function getDailyPostLimit(friendCount) {
  if (friendCount === 0) return config.POSTING_LIMITS.ZERO_FRIENDS;
  if (friendCount === 1) return config.POSTING_LIMITS.ONE_FRIEND;
  if (friendCount <= 5) return config.POSTING_LIMITS.TWO_TO_FIVE_FRIENDS;
  if (friendCount <= 10) return config.POSTING_LIMITS.SIX_TO_TEN_FRIENDS;
  return config.POSTING_LIMITS.MORE_THAN_TEN_FRIENDS;
}

function extractHashtags(text = "") {
  const matches = text.match(/#[a-zA-Z0-9_]+/g) || [];
  return [...new Set(matches.map((t) => t.slice(1).toLowerCase()))];
}

function extractMentions(text = "") {
  const matches = text.match(/@[a-zA-Z0-9_]+/g) || [];
  return [...new Set(matches.map((m) => m.slice(1).toLowerCase()))];
}

// Get personalized feed (friends first, then trending & recent public posts)
router.get("/feed", async (req, res) => {
  try {
    const { uid, hashtag, savedOnly } = req.query;
    let userFriends = [];
    if (uid) {
      const user = await UserProfile.findOne({ uid });
      if (user) userFriends = user.friends || [];
    }

    const query = { isDeleted: false, isFlagged: false };
    if (hashtag) query.hashtags = hashtag.toLowerCase();
    if (savedOnly === "true" && uid) query.savedBy = uid;

    const posts = await Post.find(query).sort({ createdAt: -1 }).limit(100);

    const visiblePosts = posts.filter((p) => {
      if (p.privacy === "public") return true;
      if (!uid) return false;
      return p.authorUid === uid || userFriends.includes(p.authorUid);
    });

    // Sort: friends' posts first, then by engagement + recency
    visiblePosts.sort((a, b) => {
      const aIsFriend = userFriends.includes(a.authorUid) ? 1 : 0;
      const bIsFriend = userFriends.includes(b.authorUid) ? 1 : 0;
      if (aIsFriend !== bIsFriend) return bIsFriend - aIsFriend;
      const aScore = a.likes.length * 2 + a.comments.length * 3 + a.shares;
      const bScore = b.likes.length * 2 + b.comments.length * 3 + b.shares;
      if (Math.abs(aScore - bScore) > 3) return bScore - aScore;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    // Increment views for visible posts
    const visibleIds = visiblePosts.map((p) => p._id);
    if (visibleIds.length > 0) {
      await Post.updateMany({ _id: { $in: visibleIds } }, { $inc: { views: 1 } });
      visiblePosts.forEach((p) => {
        p.views = (p.views || 0) + 1;
      });
    }

    res.json(visiblePosts);
  } catch (err) {
    res.status(500).json({ error: "Failed to load feed" });
  }
});

// Create a post with friend-count limits & spam/duplicate/moderation checks
router.post("/posts", async (req, res) => {
  try {
    const { uid, content, mediaType = "none", mediaUrl = "", privacy = "public" } = req.body;
    if (!uid) return res.status(400).json({ error: "User ID is required" });
    if (!content?.trim() && !mediaUrl) {
      return res.status(400).json({ error: "Post content or media is required" });
    }

    const user = await UserProfile.findOne({ uid });
    if (!user) return res.status(404).json({ error: "User profile not found" });

    const friendCount = (user.friends || []).length;
    const dailyLimit = getDailyPostLimit(friendCount);
    if (dailyLimit === 0) {
      return res.status(403).json({
        error: "You need at least 1 accepted friend to create a post.",
      });
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todayPostsCount = await Post.countDocuments({
      authorUid: uid,
      isDeleted: false,
      createdAt: { $gte: startOfDay },
    });

    if (todayPostsCount >= dailyLimit) {
      return res.status(429).json({
        error: `Daily post limit reached (${dailyLimit}/day for ${friendCount} friends).`,
      });
    }

    // Content moderation
    const lowerContent = (content || "").toLowerCase();
    if (BLOCKED_WORDS.some((w) => lowerContent.includes(w))) {
      return res.status(400).json({ error: "Post violates community moderation guidelines." });
    }

    // Duplicate post & repeated media detection
    const contentHash = content?.trim()
      ? crypto.createHash("sha256").update(content.trim().toLowerCase()).digest("hex")
      : "";
    const mediaHash = mediaUrl
      ? crypto.createHash("sha256").update(mediaUrl).digest("hex")
      : "";

    if (contentHash) {
      const dup = await Post.findOne({ authorUid: uid, contentHash, isDeleted: false });
      if (dup) return res.status(409).json({ error: "Duplicate post detected." });
    }
    if (mediaHash) {
      const dupMedia = await Post.findOne({ authorUid: uid, mediaHash, isDeleted: false });
      if (dupMedia) return res.status(409).json({ error: "Repeated media upload detected." });
    }

    const hashtags = extractHashtags(content);
    const mentions = extractMentions(content);

    const post = await Post.create({
      authorUid: uid,
      authorName: user.name,
      authorPhoto: user.photo,
      authorUsername: user.username,
      friendCountAtPost: friendCount,
      content: content || "",
      mediaType,
      mediaUrl,
      mediaHash,
      contentHash,
      privacy,
      hashtags,
      mentions,
    });

    // Notify mentioned users
    if (mentions.length > 0) {
      const mentionedUsers = await UserProfile.find({ username: { $in: mentions } });
      for (const mUser of mentionedUsers) {
        if (mUser.uid !== uid) {
          await Notification.create({
            recipientUid: mUser.uid,
            senderUid: uid,
            senderName: user.name,
            type: "mention",
            postId: post._id,
            message: `${user.name} mentioned you in a post`,
          });
        }
      }
    }

    res.status(201).json(post);
  } catch (err) {
    console.error("Create post error:", err);
    res.status(500).json({ error: "Failed to create post" });
  }
});

// Edit post within configurable time window
router.put("/posts/:id", async (req, res) => {
  try {
    const { uid, content } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post || post.isDeleted) return res.status(404).json({ error: "Post not found" });
    if (post.authorUid !== uid) return res.status(403).json({ error: "Unauthorized" });

    const elapsedMin = (Date.now() - new Date(post.createdAt).getTime()) / 60000;
    if (elapsedMin > config.POST_EDIT_DELETE_WINDOW_MINUTES) {
      return res.status(403).json({
        error: `Posts can only be edited within ${config.POST_EDIT_DELETE_WINDOW_MINUTES} minutes of creation.`,
      });
    }

    post.editHistory.push({ content: post.content });
    post.content = content;
    post.hashtags = extractHashtags(content);
    post.mentions = extractMentions(content);
    await post.save();
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: "Failed to edit post" });
  }
});

// Delete post within configurable time window
router.delete("/posts/:id", async (req, res) => {
  try {
    const { uid } = req.query;
    const post = await Post.findById(req.params.id);
    if (!post || post.isDeleted) return res.status(404).json({ error: "Post not found" });
    if (post.authorUid !== uid) return res.status(403).json({ error: "Unauthorized" });

    const elapsedMin = (Date.now() - new Date(post.createdAt).getTime()) / 60000;
    if (elapsedMin > config.POST_EDIT_DELETE_WINDOW_MINUTES) {
      return res.status(403).json({
        error: `Posts can only be deleted within ${config.POST_EDIT_DELETE_WINDOW_MINUTES} minutes of creation.`,
      });
    }

    post.isDeleted = true;
    post.deletedAt = new Date();
    await post.save();
    res.json({ success: true, message: "Post deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete post" });
  }
});

// Like / Unlike
router.post("/posts/:id/like", async (req, res) => {
  try {
    const { uid, name } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post || post.isDeleted) return res.status(404).json({ error: "Post not found" });

    const idx = post.likes.indexOf(uid);
    if (idx === -1) {
      post.likes.push(uid);
      if (post.authorUid !== uid) {
        await Notification.create({
          recipientUid: post.authorUid,
          senderUid: uid,
          senderName: name || "Someone",
          type: "like",
          postId: post._id,
          message: `${name || "Someone"} liked your post`,
        });
      }
    } else {
      post.likes.splice(idx, 1);
    }
    await post.save();
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: "Failed to toggle like" });
  }
});

// Comment
router.post("/posts/:id/comment", async (req, res) => {
  try {
    const { uid, name, username, text } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: "Comment text is required" });
    const post = await Post.findById(req.params.id);
    if (!post || post.isDeleted) return res.status(404).json({ error: "Post not found" });

    post.comments.push({ uid, name, username, text });
    await post.save();

    if (post.authorUid !== uid) {
      await Notification.create({
        recipientUid: post.authorUid,
        senderUid: uid,
        senderName: name || "Someone",
        type: "comment",
        postId: post._id,
        message: `${name || "Someone"} commented on your post`,
      });
    }
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: "Failed to add comment" });
  }
});

// Share
router.post("/posts/:id/share", async (req, res) => {
  try {
    const { uid, name } = req.body;
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { shares: 1 } },
      { new: true }
    );
    if (!post) return res.status(404).json({ error: "Post not found" });
    if (uid && post.authorUid !== uid) {
      await Notification.create({
        recipientUid: post.authorUid,
        senderUid: uid,
        senderName: name || "Someone",
        type: "share",
        postId: post._id,
        message: `${name || "Someone"} shared your post`,
      });
    }
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: "Failed to share post" });
  }
});

// Save / Unsave
router.post("/posts/:id/save", async (req, res) => {
  try {
    const { uid } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: "Post not found" });
    const idx = post.savedBy.indexOf(uid);
    if (idx === -1) post.savedBy.push(uid);
    else post.savedBy.splice(idx, 1);
    await post.save();
    res.json(post);
  } catch (err) {
    res.status(500).json({ error: "Failed to save post" });
  }
});

// Report inappropriate content
router.post("/posts/:id/report", async (req, res) => {
  try {
    const { uid, reason } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: "Post not found" });
    post.reports.push({ uid, reason: reason || "Inappropriate content" });
    if (post.reports.length >= 3) post.isFlagged = true;
    await post.save();
    res.json({ success: true, message: "Post reported for review" });
  } catch (err) {
    res.status(500).json({ error: "Failed to report post" });
  }
});

// Friend requests: send, accept, reject, list
router.post("/friends/request", async (req, res) => {
  try {
    const { fromUid, toUid, fromName } = req.body;
    if (fromUid === toUid) return res.status(400).json({ error: "Cannot add yourself" });
    const existing = await FriendRequest.findOne({ fromUid, toUid });
    if (existing) return res.status(409).json({ error: "Friend request already exists" });

    const fr = await FriendRequest.create({ fromUid, toUid });
    await Notification.create({
      recipientUid: toUid,
      senderUid: fromUid,
      senderName: fromName || "Someone",
      type: "friend_request",
      message: `${fromName || "Someone"} sent you a friend request`,
    });
    res.status(201).json(fr);
  } catch (err) {
    res.status(500).json({ error: "Failed to send friend request" });
  }
});

router.post("/friends/respond", async (req, res) => {
  try {
    const { requestId, action } = req.body;
    const fr = await FriendRequest.findById(requestId);
    if (!fr) return res.status(404).json({ error: "Request not found" });
    fr.status = action === "accept" ? "accepted" : "rejected";
    await fr.save();

    if (action === "accept") {
      await UserProfile.updateOne({ uid: fr.fromUid }, { $addToSet: { friends: fr.toUid } });
      await UserProfile.updateOne({ uid: fr.toUid }, { $addToSet: { friends: fr.fromUid } });
      await Notification.create({
        recipientUid: fr.fromUid,
        senderUid: fr.toUid,
        senderName: "Friend",
        type: "friend_accept",
        message: "Your friend request was accepted",
      });
    }
    res.json(fr);
  } catch (err) {
    res.status(500).json({ error: "Failed to respond to friend request" });
  }
});

router.get("/friends/requests/:uid", async (req, res) => {
  try {
    const requests = await FriendRequest.find({ toUid: req.params.uid, status: "pending" });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch friend requests" });
  }
});

// Follow / Unfollow
router.post("/follow", async (req, res) => {
  try {
    const { uid, targetUid } = req.body;
    const user = await UserProfile.findOne({ uid });
    if (!user) return res.status(404).json({ error: "User not found" });
    const isFollowing = user.following.includes(targetUid);
    if (isFollowing) {
      await UserProfile.updateOne({ uid }, { $pull: { following: targetUid } });
      await UserProfile.updateOne({ uid: targetUid }, { $pull: { followers: uid } });
    } else {
      await UserProfile.updateOne({ uid }, { $addToSet: { following: targetUid } });
      await UserProfile.updateOne({ uid: targetUid }, { $addToSet: { followers: uid } });
    }
    res.json({ following: !isFollowing });
  } catch (err) {
    res.status(500).json({ error: "Failed to update follow status" });
  }
});

// Discover users
router.get("/users", async (req, res) => {
  try {
    const users = await UserProfile.find().select("uid name username photo friends followers").limit(50);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// Notifications
router.get("/notifications/:uid", async (req, res) => {
  try {
    const notifications = await Notification.find({ recipientUid: req.params.uid })
      .sort({ createdAt: -1 })
      .limit(30);
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
});

router.post("/notifications/read", async (req, res) => {
  try {
    await Notification.updateMany({ recipientUid: req.body.uid, isRead: false }, { isRead: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to mark notifications read" });
  }
});

module.exports = router;
