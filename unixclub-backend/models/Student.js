const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");

const studentSchema = new mongoose.Schema({
  studentId:  { type: String, unique: true, required: true },
  name:       { type: String, required: true, trim: true },
  email:      { type: String, required: true, unique: true, lowercase: true },
  phone:      { type: String, required: true },
  branch:     { type: String, required: true },
  year:       { type: String, required: true },
  clubId:     { type: String, required: true },
  clubCode:   { type: String, required: true },
  motivation:   String,
  experience:   String,
  contribution: String,
  availability: String,
  commitment:   String,
  profilePhoto: String,
  skills: [String],
  interests: [String],
  achievements: [String],
  password:       { type: String, required: true, select: false },
  mustChangePwd:  { type: Boolean, default: true },
  isActive:       { type: Boolean, default: true },
  emailNotifications: { type: Boolean, default: true },
  clubFeedback: [{
    clubId: { type: String, required: true },
    clubName: { type: String, default: "" },
    rating: { type: Number, min: 1, max: 5, required: true },
    message: { type: String, required: true, trim: true },
    submittedAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  }],
  resetPasswordOtp:        { type: String, select: false },
  resetPasswordOtpExpires: { type: Date, select: false },
}, { timestamps: true });

studentSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt    = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

studentSchema.methods.matchPassword = async function (entered) {
  return await bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model("Student", studentSchema);
