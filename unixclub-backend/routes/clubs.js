const express = require("express");
const router  = express.Router();
const Club    = require("../models/Club");
const { asyncHandler } = require("../middleware/errorHandler");

router.get("/", asyncHandler(async (req, res) => {
  const clubs = await Club.find({ isActive: true }).select("-__v").lean();
  res.json({ success: true, count: clubs.length, data: clubs });
}));

router.get("/summary", asyncHandler(async (req, res) => {
  const clubs = await Club.find({ isActive: true }).select("id name members upcomingEvents").lean();
  const summary = clubs.reduce((acc, club) => {
    acc.totalClubs += 1;
    acc.totalMembers += club.members || 0;
    acc.upcomingEvents += (club.upcomingEvents || []).length;
    acc.approvedParticipants += (club.upcomingEvents || []).reduce(
      (sum, event) => sum + (event.approvedCount || 0),
      0
    );
    return acc;
  }, { totalClubs: 0, totalMembers: 0, upcomingEvents: 0, approvedParticipants: 0 });

  res.json({ success: true, data: summary });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const club = await Club.findOne({ id: req.params.id, isActive: true }).lean();
  if (!club) return res.status(404).json({ success: false, message: "Club not found" });
  res.json({ success: true, data: club });
}));

module.exports = router;
