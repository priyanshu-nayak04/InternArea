const express = require("express");
const router = express.Router();
const Message = require("../Model/Message");
const InterviewSchedule = require("../Model/InterviewSchedule");
const Notification = require("../Model/Notification");

// Send 1-to-1 message for an application
router.post("/messages", async (req, res) => {
  try {
    const { applicationId, senderUid, senderName, recipientUid, text } = req.body;
    if (!applicationId || !senderUid || !recipientUid || !text?.trim()) {
      return res.status(400).json({ error: "applicationId, senderUid, recipientUid, and text are required" });
    }
    const msg = await Message.create({ applicationId, senderUid, senderName, recipientUid, text });
    await Notification.create({
      recipientUid,
      senderUid,
      senderName: senderName || "Recruiter",
      type: "system",
      message: `New message from ${senderName || "User"}: ${text.slice(0, 60)}`,
    });
    res.status(201).json(msg);
  } catch (err) {
    res.status(500).json({ error: "Failed to send message" });
  }
});

// Get messages for an application & mark recipient messages read
router.get("/messages/:applicationId", async (req, res) => {
  try {
    const { uid } = req.query;
    const messages = await Message.find({ applicationId: req.params.applicationId }).sort({ createdAt: 1 });
    if (uid) {
      await Message.updateMany(
        { applicationId: req.params.applicationId, recipientUid: uid, isRead: false },
        { isRead: true }
      );
    }
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: "Failed to load messages" });
  }
});

// Unread count
router.get("/unread/:uid", async (req, res) => {
  try {
    const count = await Message.countDocuments({ recipientUid: req.params.uid, isRead: false });
    res.json({ unreadCount: count });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch unread count" });
  }
});

// Schedule an interview
router.post("/interviews", async (req, res) => {
  try {
    const schedule = await InterviewSchedule.create(req.body);
    await Notification.create({
      recipientUid: schedule.studentUid,
      senderUid: "company",
      senderName: schedule.companyName,
      type: "system",
      message: `Interview scheduled with ${schedule.companyName} on ${new Date(schedule.scheduledAt).toLocaleString()}`,
    });
    res.status(201).json(schedule);
  } catch (err) {
    res.status(500).json({ error: "Failed to schedule interview" });
  }
});

// List student's scheduled interviews
router.get("/interviews/student/:uid", async (req, res) => {
  try {
    const list = await InterviewSchedule.find({ studentUid: req.params.uid }).sort({ scheduledAt: 1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: "Failed to load interviews" });
  }
});

module.exports = router;
