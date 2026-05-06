const express = require("express");
const router  = express.Router();
const Student = require("../models/Student");
const Club    = require("../models/Club");
const { protect }      = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");
const { sendEventUpdateEmail } = require("../utils/email");

router.post("/notify", protect, asyncHandler(async (req, res) => {
  const { clubId } = req.body;
  const club = await Club.findOne({ id: clubId });
  if (!club) return res.status(404).json({ success: false, message: "Club not found" });

  const members = await Student.find({
    clubId, isActive: true, emailNotifications: true
  }).select("name email");

  if (!members.length)
    return res.json({ success: true, message: "No subscribed members" });

  await sendEventUpdateEmail({ students: members, clubName: club.name, events: club.upcomingEvents });

  res.json({ success: true, message: `Notified ${members.length} members`, count: members.length });
}));

module.exports = router;