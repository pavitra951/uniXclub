const Student = require("../models/Student");

const generateStudentId = async (clubCode) => {
  const year = new Date().getFullYear().toString().slice(2);
  let id, exists;
  do {
    const rand = Math.floor(1000 + Math.random() * 9000);
    id     = `UX${year}${clubCode.toUpperCase()}${rand}`;
    exists = await Student.findOne({ studentId: id });
  } while (exists);
  return id;
};

const generateTempPassword = () => {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!";
  return Array.from({ length: 10 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
};

module.exports = { generateStudentId, generateTempPassword };