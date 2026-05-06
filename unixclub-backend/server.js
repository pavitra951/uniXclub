require("dotenv").config();
const express   = require("express");
const cors      = require("cors");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");
const { errorHandler } = require("./middleware/errorHandler");
const { startReminderScheduler } = require("./utils/reminderScheduler");

const app = express();
connectDB();
startReminderScheduler();

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true,
  methods: ["GET","POST","PUT","DELETE","OPTIONS"],
}));
app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "8mb" }));

app.use("/api/", rateLimit({ windowMs: 15*60*1000, max: 100,
  message: { success: false, message: "Too many requests. Try again later." } }));
app.use("/api/students/register", rateLimit({ windowMs: 60*60*1000, max: 10,
  message: { success: false, message: "Too many registrations. Try again in 1 hour." } }));

app.use("/api/clubs",    require("./routes/clubs"));
app.use("/api/students", require("./routes/students"));
app.use("/api/events",   require("./routes/events"));

const { router: adminRouter } = require("./routes/admin");
app.use("/api/admin", adminRouter);

app.get("/api/health", (req, res) =>
  res.json({ success: true, status: "uniXclub API running 🚀" }));

app.use("*", (req, res) =>
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` }));

app.use(errorHandler);

app.listen(process.env.PORT || 5000, () =>
  console.log(`\n🚀 Server running on http://localhost:${process.env.PORT || 5000}\n`));
