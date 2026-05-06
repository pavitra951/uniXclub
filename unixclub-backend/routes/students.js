const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const Student = require("../models/Student");
const Club = require("../models/Club");
const { protect, signToken } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");
const { generateStudentId, generateTempPassword } = require("../utils/idGenerator");
const {
  sendWelcomeEmail,
  sendPasswordChangedEmail,
  sendPasswordResetOtpEmail,
  sendEventRegistrationConfirmationEmail,
  sendCertificateEmail,
} = require("../utils/email");
const { sendOtpSms } = require("../utils/sms");
const { refreshEventTallies } = require("./admin");
const { buildRecommendations } = require("../utils/recommendations");
const { generateCertificatePdf } = require("../utils/certificate");

const generateOtp = () => `${Math.floor(100000 + Math.random() * 900000)}`;


const buildRazorpayBasicAuth = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay is not configured on this server");
  }

  return {
    keyId,
    authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
  };
};

const createRazorpayOrder = async ({ amount, receipt, notes }) => {
  const { keyId, authorization } = buildRazorpayBasicAuth();
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: authorization,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount,
      currency: "INR",
      receipt,
      notes,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Razorpay order creation failed: ${text}`);
  }

  const order = await response.json();
  return { keyId, order };
};

const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    throw new Error("Razorpay is not configured on this server");
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  return expected === signature;
};

router.post("/register", [
  body("name").trim().notEmpty().withMessage("Name required"),
  body("email").isEmail().withMessage("Valid email required"),
  body("phone").matches(/^\d{10}$/).withMessage("10-digit phone required"),
  body("branch").notEmpty().withMessage("Branch required"),
  body("year").notEmpty().withMessage("Year required"),
  body("clubId").notEmpty().withMessage("Club ID required"),
  body("motivation").isLength({ min: 20 }).withMessage("Write at least 20 characters"),
  body("availability").notEmpty().withMessage("Availability required"),
  body("commitment").notEmpty().withMessage("Commitment required"),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const {
    name,
    email,
    phone,
    branch,
    year,
    clubId,
    motivation,
    experience,
    contribution,
    availability,
    commitment,
  } = req.body;

  if (await Student.findOne({ email })) {
    return res.status(400).json({ success: false, message: "Email already registered. Please login." });
  }

  const club = await Club.findOne({ id: clubId, isActive: true });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }

  const studentId = await generateStudentId(club.code);
  const tempPassword = generateTempPassword();

  const student = await Student.create({
    studentId,
    name,
    email,
    phone,
    branch,
    year,
    clubId,
    clubCode: club.code,
    motivation,
    experience: experience || "",
    contribution: contribution || "",
    availability,
    commitment,
    password: tempPassword,
    mustChangePwd: true,
  });

  try {
    await sendWelcomeEmail({
      name,
      email,
      studentId,
      tempPassword,
      clubName: club.name,
      clubFullName: club.fullName,
      branch,
      year,
    });
  } catch (e) {
    console.error("Email failed:", e.message);
  }

  await Club.findOneAndUpdate({ id: clubId }, { $inc: { members: 1 } });

  res.status(201).json({
    success: true,
    message: `Registered! Check ${email} for credentials.`,
    data: {
      studentId,
      name: student.name,
      email: student.email,
      clubName: club.name,
      clubFullName: club.fullName,
      branch,
      year,
      clubId: student.clubId,
      mustChangePwd: true,
      password: tempPassword,
      token: signToken(student._id),
    },
  });
}));

router.post("/login", [
  body("studentId").notEmpty().withMessage("Student ID required"),
  body("password").notEmpty().withMessage("Password required"),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { studentId, password } = req.body;
  const student = await Student.findOne({ studentId }).select("+password");

  if (!student || !(await student.matchPassword(password))) {
    return res.status(401).json({ success: false, message: "Invalid Student ID or password" });
  }

  if (!student.isActive) {
    return res.status(401).json({ success: false, message: "Account deactivated" });
  }

  res.json({
    success: true,
    data: {
      studentId: student.studentId,
      name: student.name,
      email: student.email,
      branch: student.branch,
      year: student.year,
      clubId: student.clubId,
      mustChangePwd: student.mustChangePwd,
      token: signToken(student._id),
    },
  });
}));

router.post("/forgot-password/request", [
  body("studentId").notEmpty().withMessage("Student ID required"),
  body("deliveryMethod").optional().isIn(["email", "sms", "both"]).withMessage("deliveryMethod must be email, sms or both"),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { studentId, email, phone, deliveryMethod = "email" } = req.body;
  const lookup = { studentId };
  if (email) lookup.email = email.toLowerCase();
  if (phone) lookup.phone = phone;

  if (!email && !phone) {
    return res.status(400).json({ success: false, message: "Provide your registered email or phone number" });
  }

  const student = await Student.findOne(lookup)
    .select("+resetPasswordOtp +resetPasswordOtpExpires");

  if (!student) {
    return res.status(404).json({ success: false, message: "Student account not found" });
  }

  const otp = generateOtp();
  student.resetPasswordOtp = otp;
  student.resetPasswordOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
  await student.save();

  try {
    if (deliveryMethod === "email" || deliveryMethod === "both") {
      await sendPasswordResetOtpEmail({ name: student.name, email: student.email, otp });
    }
    if (deliveryMethod === "sms" || deliveryMethod === "both") {
      await sendOtpSms({ name: student.name, phone: student.phone, otp });
    }
  } catch (e) {
    console.error("Password reset OTP delivery failed:", e.message);
    return res.status(500).json({ success: false, message: e.message || "Failed to send OTP" });
  }

  const destination = deliveryMethod === "both"
    ? "your email and phone"
    : deliveryMethod === "sms"
      ? "your phone"
      : "your email";
  res.json({ success: true, message: `OTP sent to ${destination}` });
}));

router.post("/forgot-password/reset", [
  body("studentId").notEmpty().withMessage("Student ID required"),
  body("otp").isLength({ min: 6, max: 6 }).withMessage("6-digit OTP required"),
  body("newPassword").isLength({ min: 8 }).withMessage("Min 8 characters"),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { studentId, email, phone, otp, newPassword } = req.body;
  if (!email && !phone) {
    return res.status(400).json({ success: false, message: "Provide your registered email or phone number" });
  }
  const lookup = { studentId };
  if (email) lookup.email = email.toLowerCase();
  if (phone) lookup.phone = phone;
  const student = await Student.findOne(lookup)
    .select("+password +resetPasswordOtp +resetPasswordOtpExpires");

  if (!student) {
    return res.status(404).json({ success: false, message: "Student account not found" });
  }

  if (!student.resetPasswordOtp || !student.resetPasswordOtpExpires || student.resetPasswordOtpExpires < new Date()) {
    return res.status(400).json({ success: false, message: "OTP expired. Request a new one." });
  }

  if (student.resetPasswordOtp !== otp) {
    return res.status(400).json({ success: false, message: "Invalid OTP" });
  }

  student.password = newPassword;
  student.mustChangePwd = false;
  student.resetPasswordOtp = undefined;
  student.resetPasswordOtpExpires = undefined;
  await student.save();

  try {
    await sendPasswordChangedEmail({ name: student.name, email: student.email });
  } catch (e) {
    console.error(e.message);
  }

  res.json({
    success: true,
    message: "Password reset successfully",
    data: {
      studentId: student.studentId,
      name: student.name,
      email: student.email,
      branch: student.branch,
      year: student.year,
      clubId: student.clubId,
      mustChangePwd: false,
      token: signToken(student._id),
    },
  });
}));

router.get("/me", protect, asyncHandler(async (req, res) => {
  const student = await Student.findById(req.student._id).lean();
  res.json({ success: true, data: student });
}));

router.put("/change-password", protect, [
  body("currentPassword").notEmpty().withMessage("Current password required"),
  body("newPassword").isLength({ min: 8 }).withMessage("Min 8 characters"),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const student = await Student.findById(req.student._id).select("+password");
  if (!(await student.matchPassword(req.body.currentPassword))) {
    return res.status(401).json({ success: false, message: "Current password incorrect" });
  }

  student.password = req.body.newPassword;
  student.mustChangePwd = false;
  await student.save();

  try {
    await sendPasswordChangedEmail({ name: student.name, email: student.email });
  } catch (e) {
    console.error(e.message);
  }

  res.json({ success: true, message: "Password changed successfully" });
}));

router.put("/notifications", protect, asyncHandler(async (req, res) => {
  await Student.findByIdAndUpdate(req.student._id, {
    emailNotifications: req.body.emailNotifications,
  });
  res.json({ success: true, message: "Notifications updated" });
}));

router.put("/profile", protect, asyncHandler(async (req, res) => {
  const student = await Student.findById(req.student._id);
  if (!student) {
    return res.status(404).json({ success: false, message: "Student not found" });
  }

  const updatable = [
    "name",
    "phone",
    "branch",
    "year",
    "availability",
    "motivation",
    "experience",
    "contribution",
    "commitment",
    "profilePhoto",
    "skills",
    "interests",
    "achievements",
  ];

  updatable.forEach((field) => {
    if (req.body[field] !== undefined) {
      student[field] = req.body[field];
    }
  });

  await student.save();
  res.json({ success: true, message: "Profile updated", data: student });
}));

router.get("/recommendations", protect, asyncHandler(async (req, res) => {
  const student = await Student.findById(req.student._id).lean();
  const clubs = await Club.find({ isActive: true }).lean();
  const recommendations = buildRecommendations(student, clubs);
  res.json({ success: true, data: recommendations });
}));

router.post("/events/register", protect, asyncHandler(async (req, res) => {
  const { clubId, eventId } = req.body;
  const club = await Club.findOne({ id: clubId });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }

  const event = club.upcomingEvents.id(eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }
  if (!event.registrationOpen) {
    return res.status(400).json({ success: false, message: "Registrations are closed for this event" });
  }

  const existing = event.registrations.find(
    (entry) => entry.student.toString() === req.student._id.toString()
  );
  if (existing) {
    return res.status(400).json({ success: false, message: `You already registered for this event (${existing.status})` });
  }

  const approvedSeats = event.registrations.filter((entry) => entry.status === "approved").length;
  const hasCapacity = approvedSeats < (event.capacity || 0);
  const status = hasCapacity ? "approved" : "rejected";

  event.registrations.push({
    student: req.student._id,
    studentId: req.student.studentId,
    name: req.student.name,
    email: req.student.email,
    branch: req.student.branch,
    year: req.student.year,
    status,
    submittedAt: new Date(),
    reviewedAt: new Date(),
    reviewedBy: status === "approved" ? "auto-first-come" : "auto-capacity",
    notes: status === "approved"
      ? "Seat reserved automatically on first-come-first-serve basis."
      : "Auto-rejected because event capacity was already full.",
    payment: {
      required: false,
      amount: 0,
      method: "",
      transactionId: "",
      screenshot: "",
      note: "",
      status: "not_required",
      submittedAt: undefined,
    },
  });

  refreshEventTallies(event);
  await club.save();

  try {
    await sendEventRegistrationConfirmationEmail({
      name: req.student.name,
      email: req.student.email,
      clubName: club.name,
      eventName: event.name,
      eventDate: event.date,
      submissionTime: new Date().toLocaleString("en-IN"),
    });
  } catch (error) {
    console.error("Registration confirmation email failed:", error.message);
  }

  res.status(201).json({
    success: true,
    message: status === "approved"
      ? "Registration successful. Your seat is confirmed."
      : "Registration recorded, but the event is full. You were added as rejected by capacity rule.",
    data: { status, paymentStatus: "not_required" },
  });
}));

router.get("/events/registrations", protect, asyncHandler(async (req, res) => {
  const clubs = await Club.find({
    $or: [
      { "upcomingEvents.registrations.student": req.student._id },
      { "pastEvents.registrations.student": req.student._id },
    ],
  }).lean();

  const toRegistrationEntries = (club, event, bucket) =>
    (event.registrations || [])
      .filter((entry) => String(entry.student) === String(req.student._id))
      .map((entry) => ({
        clubId: club.id,
        clubName: club.name,
        eventId: event._id,
        eventName: event.name,
        eventDate: event.date,
        venue: event.venue,
        isPaid: event.isPaid,
        paymentAmount: event.paymentAmount || 0,
        status: entry.status,
        attendanceMarkedAt: entry.attendanceMarkedAt,
        attendance: entry.attendance || null,
        paymentStatus: "not_required",
        feedback: entry.feedback || null,
        feedbackSubmitted: Boolean(entry.feedback?.submittedAt),
        certificateApprovedAt: entry.certificateApprovedAt,
        certificateIssuedAt: entry.certificateIssuedAt,
        eventBucket: bucket,
      }));

  const registrations = clubs.flatMap((club) => [
    ...(club.upcomingEvents || []).flatMap((event) => toRegistrationEntries(club, event, "upcoming")),
    ...(club.pastEvents || []).flatMap((event) => toRegistrationEntries(club, event, "past")),
  ]);

  res.json({ success: true, data: registrations });
}));

router.post("/events/:clubId/:eventId/payment-order", protect, asyncHandler(async (_req, res) => {
  res.status(410).json({
    success: false,
    message: "Payment has been removed from event registration. Please register directly from the dashboard.",
  });
}));

router.post("/events/:clubId/:eventId/payment-verify", protect, asyncHandler(async (_req, res) => {
  res.status(410).json({
    success: false,
    message: "Payment verification is no longer required. Please register directly from the dashboard.",
  });
}));

router.post("/events/:clubId/:eventId/attendance", protect, asyncHandler(async (req, res) => {
  const { eventDate, attended, note = "" } = req.body;
  const club = await Club.findOne({ id: req.params.clubId });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }
  const event = club.upcomingEvents.id(req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }
  if (!eventDate) {
    return res.status(400).json({ success: false, message: "Event date is required for attendance submission" });
  }

  const participant = event.registrations.find((entry) => entry.studentId === req.student.studentId && entry.status === "approved");
  if (!participant) {
    return res.status(403).json({ success: false, message: "Attendance can only be submitted for approved participants" });
  }

  participant.attendance = {
    eventDate,
    attended: attended === true || attended === "true",
    submittedAt: new Date(),
    note,
  };
  participant.attendanceMarkedAt = participant.attendance.attended ? new Date() : undefined;
  await club.save();
  res.json({ success: true, message: "Attendance form submitted successfully" });
}));

router.post("/club-feedback", protect, [
  body("clubId").notEmpty().withMessage("Club ID required"),
  body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5"),
  body("message").trim().isLength({ min: 5 }).withMessage("Feedback must be at least 5 characters"),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const student = await Student.findById(req.student._id);
  const club = await Club.findOne({ id: req.body.clubId, isActive: true }).select("id name");
  if (!student || !club) {
    return res.status(404).json({ success: false, message: "Club or student not found" });
  }

  const existingIndex = (student.clubFeedback || []).findIndex((entry) => entry.clubId === club.id);
  const nextEntry = {
    clubId: club.id,
    clubName: club.name,
    rating: Number(req.body.rating),
    message: req.body.message.trim(),
    submittedAt: existingIndex >= 0 ? student.clubFeedback[existingIndex].submittedAt || new Date() : new Date(),
    updatedAt: new Date(),
  };

  if (existingIndex >= 0) {
    student.clubFeedback[existingIndex] = nextEntry;
  } else {
    student.clubFeedback.push(nextEntry);
  }

  await student.save();
  res.json({ success: true, message: "Club feedback saved", data: student });
}));

router.post("/events/:clubId/:eventId/feedback", protect, [
  body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5"),
  body("message").trim().isLength({ min: 5 }).withMessage("Feedback must be at least 5 characters"),
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const club = await Club.findOne({ id: req.params.clubId });
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }

  const event = club.upcomingEvents.id(req.params.eventId) || club.pastEvents.id(req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }

  const participant = (event.registrations || []).find((entry) => entry.studentId === req.student.studentId);
  if (!participant) {
    return res.status(404).json({ success: false, message: "You are not registered for this event" });
  }
  if (!participant.attendance?.attended) {
    return res.status(403).json({ success: false, message: "Event feedback unlocks after attendance is marked as completed" });
  }

  participant.feedback = {
    rating: Number(req.body.rating),
    message: req.body.message.trim(),
    submittedAt: new Date(),
  };

  await club.save();
  res.json({ success: true, message: "Event feedback saved", data: participant.feedback });
}));

router.get("/events/:clubId/:eventId/certificate", protect, asyncHandler(async (req, res) => {
  const [student, club] = await Promise.all([
    Student.findById(req.student._id),
    Club.findOne({ id: req.params.clubId }),
  ]);
  if (!club) {
    return res.status(404).json({ success: false, message: "Club not found" });
  }

  const event = club.upcomingEvents.id(req.params.eventId) || club.pastEvents.id(req.params.eventId);
  if (!event) {
    return res.status(404).json({ success: false, message: "Event not found" });
  }
  const participant = (event.registrations || []).find((entry) => entry.studentId === student.studentId);
  if (!participant || !participant.attendance?.attended) {
    return res.status(403).json({ success: false, message: "Certificate unlocks only after the attendance form confirms that you attended the event" });
  }
  if (!participant.certificateApprovedAt) {
    return res.status(403).json({ success: false, message: "Certificate generation is waiting for admin approval" });
  }

  const pdf = await generateCertificatePdf({ student, club, event });
  participant.certificateIssuedAt = new Date();
  await club.save();

  try {
    await sendCertificateEmail({ name: student.name, email: student.email, eventName: event.name });
  } catch (error) {
    console.error("Certificate email failed:", error.message);
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=${student.studentId}-${event.name.replace(/\s+/g, "-").toLowerCase()}-certificate.pdf`);
  res.send(pdf);
}));

module.exports = router;

