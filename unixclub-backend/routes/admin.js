const express = require("express");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const Admin = require("../models/Admin");
const Student = require("../models/Student");
const Club = require("../models/Club");
const { asyncHandler } = require("../middleware/errorHandler");
const { sendEventDecisionEmail, sendEventReminderEmail, sendEventUpdateEmail } = require("../utils/email");
const { generateCertificatePdf } = require("../utils/certificate");

const router = express.Router();

const adminProtect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }
  if (!token) {
    return res.status(401).json({ success: false, message: "Not authorized" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.admin = await Admin.findById(decoded.id);
    if (!req.admin || !req.admin.isActive) {
      return res.status(401).json({ success: false, message: "Admin not found" });
    }
    next();
  } catch {
    res.status(401).json({ success: false, message: "Token invalid" });
  }
};

const refreshEventTallies = (event) => {
  event.registeredCount = event.registrations.length;
  event.approvedCount = event.registrations.filter((entry) => entry.status === "approved").length;
  event.rejectedCount = event.registrations.filter((entry) => entry.status === "rejected").length;
};

const toCsv = (rows) =>
  rows
    .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");

const eventProjection = (clubs) =>
  clubs.flatMap((club) =>
    (club.upcomingEvents || []).map((event) => ({
      clubId: club.id,
      clubName: club.name,
      clubFullName: club.fullName,
      eventId: event._id,
      name: event.name,
      date: event.date,
      venue: event.venue || "",
      capacity: event.capacity || 0,
      registrationOpen: event.registrationOpen !== false,
      registeredCount: event.registeredCount || 0,
      approvedCount: event.approvedCount || 0,
      rejectedCount: event.rejectedCount || 0,
      pendingCount: Math.max((event.registeredCount || 0) - (event.approvedCount || 0) - (event.rejectedCount || 0), 0),
    }))
  );

router.post("/setup", asyncHandler(async (req, res) => {
  if (await Admin.countDocuments() > 0) {
    return res.status(400).json({ success: false, message: "Admin exists. Use /login." });
  }
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: "name, email, password required" });
  }
  const admin = await Admin.create({ name, email, password });
  const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.status(201).json({ success: true, data: { name: admin.name, email: admin.email, token } });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: "Email and password required" });
  }
  const admin = await Admin.findOne({ email }).select("+password");
  if (!admin || !(await admin.matchPassword(password))) {
    return res.status(401).json({ success: false, message: "Invalid credentials" });
  }
  const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.json({ success: true, data: { name: admin.name, email: admin.email, role: admin.role, token } });
}));

router.get("/dashboard", adminProtect, asyncHandler(async (req, res) => {
  const [totalStudents, totalClubs, activeStudents, clubs] = await Promise.all([
    Student.countDocuments(),
    Club.countDocuments({ isActive: true }),
    Student.countDocuments({ isActive: true }),
    Club.find({ isActive: true }).lean(),
  ]);

  const perClub = await Student.aggregate([{ $group: { _id: "$clubId", count: { $sum: 1 } } }]);
  const recent = await Student.find().sort({ createdAt: -1 }).limit(5)
    .select("name email branch year clubId createdAt studentId");
  const events = eventProjection(clubs);
  const totals = events.reduce((acc, event) => {
    acc.upcomingEvents += 1;
    acc.approvedParticipants += event.approvedCount;
    acc.pendingParticipants += event.pendingCount;
    return acc;
  }, { upcomingEvents: 0, approvedParticipants: 0, pendingParticipants: 0 });

  res.json({
    success: true,
    data: { totalStudents, totalClubs, activeStudents, perClub, recent, events, ...totals },
  });
}));

router.get("/students", adminProtect, asyncHandler(async (req, res) => {
  const { clubId, search, page = 1, limit = 15 } = req.query;
  const filter = {};
  if (clubId) filter.clubId = clubId;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { studentId: { $regex: search, $options: "i" } },
    ];
  }
  const skip = (Number(page) - 1) * Number(limit);
  const [students, total] = await Promise.all([
    Student.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).select("-__v"),
    Student.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: students,
    pagination: { total, page: Number(page), pages: Math.ceil(total / limit) },
  });
}));

router.delete("/students/:id", adminProtect, asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: "Not found" });
  }
  await Club.findOneAndUpdate({ id: student.clubId }, { $inc: { members: -1 } });
  await Student.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: `${student.name} deleted` });
}));

router.put("/students/:id/toggle", adminProtect, asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: "Not found" });
  }
  student.isActive = !student.isActive;
  await student.save();
  res.json({
    success: true,
    message: `Student ${student.isActive ? "activated" : "deactivated"}`,
    data: { isActive: student.isActive },
  });
}));

router.post("/events", adminProtect, [
  body("clubId").notEmpty().withMessage("Club ID required"),
  body("name").notEmpty().withMessage("Event name required"),
  body("date").notEmpty().withMessage("Date required"),
  body("type").isIn(["upcoming", "past"]).withMessage("Type must be upcoming or past"),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const {
    clubId,
    name,
    date,
    description,
    badge,
    type,
    venue,
    capacity,
    registrationOpen,
    notifyMembers,
  } = req.body;

  const club = await Club.findOne({ id: clubId });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }

  const event = {
    name,
    date,
    description: description || "",
    badge: badge || "",
    venue: venue || "",
    capacity: Number(capacity) > 0 ? Number(capacity) : 50,
    registrationOpen: type === "upcoming" ? registrationOpen !== false : false,
    isPaid: false,
    paymentAmount: 0,
    paymentInstructions: "",
    qrToken: Math.random().toString(36).slice(2, 10).toUpperCase(),
    registrations: [],
    registeredCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
  };

  if (type === "upcoming") {
    club.upcomingEvents.push(event);
  } else {
    club.pastEvents.push(event);
  }
  await club.save();

  if (type === "upcoming" && notifyMembers) {
    const members = await Student.find({
      clubId,
      isActive: true,
      emailNotifications: true,
    }).select("name email");

    const createdEvent = club.upcomingEvents[club.upcomingEvents.length - 1];
    const registrationLink = `${process.env.FRONTEND_URL}?page=student-login&club=${clubId}&event=${createdEvent._id}`;

    if (members.length) {
      await sendEventUpdateEmail({
        students: members,
        clubName: club.name,
        events: [{ ...createdEvent.toObject(), registrationLink }],
      });
    }
  }

  res.status(201).json({ success: true, message: `Event added as ${type}`, data: event });
}));

router.delete("/events", adminProtect, asyncHandler(async (req, res) => {
  const { clubId, eventId, type } = req.body;
  const club = await Club.findOne({ id: clubId });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }

  if (type === "upcoming") {
    club.upcomingEvents = club.upcomingEvents.filter((event) => event._id.toString() !== eventId);
  } else {
    club.pastEvents = club.pastEvents.filter((event) => event._id.toString() !== eventId);
  }

  await club.save();
  res.json({ success: true, message: "Event deleted" });
}));

router.get("/events/:clubId/:eventId/participants", adminProtect, asyncHandler(async (req, res) => {
  const club = await Club.findOne({ id: req.params.clubId }).lean();
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }
  const event = (club.upcomingEvents || []).find((entry) => entry._id.toString() === req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }

  const participants = [...event.registrations].sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
  res.json({ success: true, data: { clubId: club.id, clubName: club.name, event } });
}));

router.get("/events/:clubId/:eventId/attendance-qr", adminProtect, asyncHandler(async (req, res) => {
  res.status(410).json({
    success: false,
    message: "QR attendance has been removed. Use the attendance form and CSV export instead.",
  });
}));

router.put("/events/:clubId/:eventId/participants/:participantId", adminProtect, asyncHandler(async (req, res) => {
  const { status, notes = "" } = req.body;
  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ success: false, message: "Status must be approved or rejected" });
  }

  const club = await Club.findOne({ id: req.params.clubId });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }
  const event = club.upcomingEvents.id(req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }
  const participant = event.registrations.id(req.params.participantId);
  if (!participant) {
    return res.status(404).json({ success: false, message: "Participant not found" });
  }

  participant.status = status;
  participant.notes = notes;
  participant.reviewedAt = new Date();
  participant.reviewedBy = req.admin.email;
  refreshEventTallies(event);
  await club.save();

  try {
    await sendEventDecisionEmail({
      name: participant.name,
      email: participant.email,
      clubName: club.name,
      eventName: event.name,
      eventDate: event.date,
      status,
      note: notes,
    });
  } catch (error) {
    console.error("Decision email failed:", error.message);
  }

  res.json({ success: true, message: `Participant ${status}`, data: participant });
}));

router.put("/events/:clubId/:eventId/participants/:participantId/payment", adminProtect, asyncHandler(async (_req, res) => {
  res.status(410).json({
    success: false,
    message: "Payment review has been removed. Event registration is now handled without payments.",
  });
}));

router.put("/events/:clubId/:eventId/participants/:participantId/attendance", adminProtect, asyncHandler(async (req, res) => {
  const { attended, eventDate = "", note = "" } = req.body;
  if (typeof attended !== "boolean") {
    return res.status(400).json({ success: false, message: "Attendance value must be true or false" });
  }

  const club = await Club.findOne({ id: req.params.clubId });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }
  const event = club.upcomingEvents.id(req.params.eventId) || club.pastEvents.id(req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }
  const participant = event.registrations.id(req.params.participantId);
  if (!participant) {
    return res.status(404).json({ success: false, message: "Participant not found" });
  }

  participant.attendance = {
    ...(participant.attendance?.toObject ? participant.attendance.toObject() : participant.attendance),
    eventDate: eventDate || participant.attendance?.eventDate || event.date || "",
    attended,
    submittedAt: participant.attendance?.submittedAt || new Date(),
    note: note || participant.attendance?.note || "",
  };
  participant.attendanceMarkedAt = attended ? new Date() : undefined;

  if (!attended) {
    participant.certificateApprovedAt = undefined;
    participant.certificateApprovedBy = undefined;
  }

  await club.save();
  res.json({ success: true, message: attended ? "Attendance approved" : "Attendance marked absent", data: participant });
}));
router.post("/events/:clubId/:eventId/participants/:participantId/certificate", adminProtect, asyncHandler(async (req, res) => {
  const club = await Club.findOne({ id: req.params.clubId });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }
  const event = club.upcomingEvents.id(req.params.eventId) || club.pastEvents.id(req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }
  const participant = event.registrations.id(req.params.participantId);
  if (!participant) {
    return res.status(404).json({ success: false, message: "Participant not found" });
  }
  if (!participant.attendance?.attended) {
    return res.status(400).json({ success: false, message: "Attendance must be marked as attended before enabling a certificate" });
  }

  participant.certificateApprovedAt = new Date();
  participant.certificateApprovedBy = req.admin.email;
  await club.save();
  res.json({ success: true, message: "Certificate generation enabled for this student", data: participant });
}));

router.get("/events/:clubId/:eventId/participants/:participantId/certificate", adminProtect, asyncHandler(async (req, res) => {
  const club = await Club.findOne({ id: req.params.clubId });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }
  const event = club.upcomingEvents.id(req.params.eventId) || club.pastEvents.id(req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }
  const participant = event.registrations.id(req.params.participantId);
  if (!participant) {
    return res.status(404).json({ success: false, message: "Participant not found" });
  }
  if (!participant.attendance?.attended) {
    return res.status(400).json({ success: false, message: "Attendance must be marked as attended before generating a certificate" });
  }

  const student = await Student.findById(participant.student);
  if (!student) {
    return res.status(404).json({ success: false, message: "Student record not found" });
  }

  participant.certificateApprovedAt = participant.certificateApprovedAt || new Date();
  participant.certificateApprovedBy = participant.certificateApprovedBy || req.admin.email;
  participant.certificateIssuedAt = new Date();
  await club.save();

  const pdf = await generateCertificatePdf({ student, club, event });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=${student.studentId}-${event.name.replace(/\s+/g, "-").toLowerCase()}-certificate.pdf`);
  res.send(pdf);
}));

router.post("/events/:clubId/:eventId/send-reminders", adminProtect, asyncHandler(async (req, res) => {
  const club = await Club.findOne({ id: req.params.clubId });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }
  const event = club.upcomingEvents.id(req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }

  const approvedParticipants = event.registrations.filter((entry) => entry.status === "approved");
  for (const participant of approvedParticipants) {
    try {
      await sendEventReminderEmail({
        name: participant.name,
        email: participant.email,
        clubName: club.name,
        eventName: event.name,
        eventDate: event.date,
        venue: event.venue,
      });
    } catch (error) {
      console.error("Reminder email failed:", error.message);
    }
  }

  event.reminderSentAt = new Date();
  await club.save();
  res.json({ success: true, message: `Reminders sent to ${approvedParticipants.length} approved participants` });
}));

router.post("/events/attendance/scan", adminProtect, asyncHandler(async (req, res) => {
  res.status(410).json({
    success: false,
    message: "QR attendance has been removed. Students must now submit attendance using the event attendance form.",
  });
}));

router.get("/events/:clubId/:eventId/export", adminProtect, asyncHandler(async (req, res) => {
  const club = await Club.findOne({ id: req.params.clubId }).lean();
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }
  const event = (club.upcomingEvents || []).find((entry) => entry._id.toString() === req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }

  const rows = [
    ["Event Name", "Club", "Event Date", "Venue", "Student Name", "Student ID", "Email", "Branch", "Year", "Registration Status", "Attendance", "Attendance Date", "Certificate Enabled", "Submitted At", "Reviewed At"],
    ...event.registrations.map((participant) => [
      event.name,
      club.name,
      event.date,
      event.venue || "",
      participant.name,
      participant.studentId,
      participant.email,
      participant.branch || "",
      participant.year || "",
      participant.status,
      participant.attendance?.attended === true ? "Attended" : participant.attendance?.attended === false ? "Did not attend" : "Not submitted",
      participant.attendance?.eventDate || "",
      participant.certificateApprovedAt ? "Yes" : "No",
      participant.submittedAt ? new Date(participant.submittedAt).toLocaleString("en-IN") : "",
      participant.reviewedAt ? new Date(participant.reviewedAt).toLocaleString("en-IN") : "",
    ]),
  ];

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename=${club.id}-${event.name.replace(/\s+/g, "-").toLowerCase()}-participants.csv`);
  res.send(toCsv(rows));
}));

router.get("/events/:clubId/:eventId/attendance-export", adminProtect, asyncHandler(async (req, res) => {
  const club = await Club.findOne({ id: req.params.clubId }).lean();
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }
  const event = (club.upcomingEvents || []).find((entry) => entry._id.toString() === req.params.eventId)
    || (club.pastEvents || []).find((entry) => entry._id.toString() === req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }

  const rows = [
    ["Event Name", "Club", "Student Name", "Student ID", "Email", "Attendance Status", "Attendance Event Date", "Attendance Submitted At", "Student Note"],
    ...(event.registrations || []).map((participant) => [
      event.name,
      club.name,
      participant.name,
      participant.studentId,
      participant.email,
      participant.attendance?.attended === true ? "Attended" : participant.attendance?.attended === false ? "Did not attend" : "Not submitted",
      participant.attendance?.eventDate || "",
      participant.attendance?.submittedAt ? new Date(participant.attendance.submittedAt).toLocaleString("en-IN") : "",
      participant.attendance?.note || "",
    ]),
  ];

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename=${club.id}-${event.name.replace(/\s+/g, "-").toLowerCase()}-attendance.csv`);
  res.send(toCsv(rows));
}));

router.get("/clubs", adminProtect, asyncHandler(async (req, res) => {
  const clubs = await Club.find().lean();
  res.json({ success: true, data: clubs });
}));

router.get("/feedback", adminProtect, asyncHandler(async (_req, res) => {
  const [students, clubs] = await Promise.all([
    Student.find({ "clubFeedback.0": { $exists: true } })
      .select("name studentId clubFeedback")
      .lean(),
    Club.find({ isActive: true }).select("id name upcomingEvents pastEvents").lean(),
  ]);

  const clubFeedback = students
    .flatMap((student) =>
      (student.clubFeedback || []).map((entry) => ({
        ...entry,
        studentName: student.name,
        studentId: student.studentId,
      }))
    )
    .sort((a, b) => new Date(b.updatedAt || b.submittedAt || 0) - new Date(a.updatedAt || a.submittedAt || 0));

  const eventFeedback = clubs
    .flatMap((club) =>
      [...(club.upcomingEvents || []), ...(club.pastEvents || [])].flatMap((event) =>
        (event.registrations || [])
          .filter((participant) => participant.feedback?.submittedAt)
          .map((participant) => ({
            clubId: club.id,
            clubName: club.name,
            eventId: event._id,
            eventName: event.name,
            eventDate: event.date,
            studentName: participant.name,
            studentId: participant.studentId,
            rating: participant.feedback.rating,
            message: participant.feedback.message,
            submittedAt: participant.feedback.submittedAt,
          }))
      )
    )
    .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));

  res.json({
    success: true,
    data: {
      clubFeedback,
      eventFeedback,
    },
  });
}));

module.exports = { router, adminProtect, refreshEventTallies };

