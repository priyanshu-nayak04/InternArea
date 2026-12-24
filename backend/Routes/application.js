const express = require("express");
const router = express.Router();
const application = require("../Model/Application");
const UserProfile = require("../Model/UserProfile");

router.post("/", async (req, res) => {
  try {
    const uid = req.body.user?.uid;
    if (uid) {
      const user = await UserProfile.findOne({ uid });
      if (user && user.subscription) {
        if (user.subscription.status !== "active") {
          return res.status(403).json({ error: "Your subscription is inactive. Please renew." });
        }
        if (
          !user.subscription.isUnlimited &&
          user.subscription.usedQuota >= user.subscription.monthlyQuota
        ) {
          return res.status(403).json({
            error: "Monthly application quota exhausted. Please upgrade your subscription.",
          });
        }
        user.subscription.usedQuota += 1;
        await user.save();
      }
    }

    const applicationipdata = new application({
      company: req.body.company,
      category: req.body.category,
      coverLetter: req.body.coverLetter,
      user: req.body.user,
      Application: req.body.Application,
      body: req.body.body,
    });
    const data = await applicationipdata.save();
    res.send(data);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Failed to submit application" });
  }
});
router.get("/", async (req, res) => {
  try {
    const data = await application.find();
    res.json(data).status(200);
  } catch (error) {
    console.log(error);
    res.status(404).json({ error: "internal server error" });
  }
});
router.get("/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const data = await application.findById(id);
    if (!data) {
      res.status(404).json({ error: "application not found" });
    }
    res.json(data).status(200);
  } catch (error) {
    console.log(error);
    res.status(404).json({ error: "internal server error" });
  }
});
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { action } = req.body;
  let status;
  if (action === "accepted") {
    status = "accepted";
  } else if (action === "rejected") {
    status = "rejected";
  } else {
    res.status(404).json({ error: "Invalid action" });
    return;
  }
  try {
    const updateapplication = await application.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true }
    );
    if (!updateapplication) {
      res.status(404).json({ error: "Not able to update the application" });
      return;
    }
    res.status(200).json({ sucess: true, data: updateapplication });
  } catch (error) {
    res.status(500).json({ error: "internal server error" });
  }
});
module.exports = router;
