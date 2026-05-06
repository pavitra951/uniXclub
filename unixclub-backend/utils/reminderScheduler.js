const cron = require("node-cron");
const Club = require("../models/Club");
const { sendEventReminderEmail } = require("./email");

const shouldSendReminder = (event) => {
  const parsedDate = new Date(event.date);
  if (Number.isNaN(parsedDate.getTime())) return false;

  const now = new Date();
  const diffMs = parsedDate.getTime() - now.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);

  return diffHours <= 24 && diffHours >= 0 && !event.reminderSentAt;
};

const sendScheduledReminders = async () => {
  const clubs = await Club.find({ isActive: true });

  for (const club of clubs) {
    let updated = false;

    for (const event of club.upcomingEvents || []) {
      if (!shouldSendReminder(event)) continue;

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
          console.error("Scheduled reminder email failed:", error.message);
        }
      }

      event.reminderSentAt = new Date();
      updated = true;
    }

    if (updated) {
      await club.save();
    }
  }
};

const startReminderScheduler = () => {
  cron.schedule("0 * * * *", async () => {
    try {
      await sendScheduledReminders();
    } catch (error) {
      console.error("Reminder scheduler failed:", error.message);
    }
  });
};

module.exports = {
  startReminderScheduler,
  sendScheduledReminders,
};
