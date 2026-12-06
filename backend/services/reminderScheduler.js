const Student = require("../models/Student");
const { sendLogged, reminderText } = require("./notify");

// AUTOMATIC reminders.
// Finds every verified, active student whose rent is due and who has not
// been reminded in the last REMIND_EVERY_DAYS days, and sends an SMS.
// Reminders stop the moment the owner clicks "Mark paid" (due date moves ahead).
async function runReminders() {
  const everyDays = Number(process.env.REMIND_EVERY_DAYS || 2);
  const beforeDays = Number(process.env.REMIND_BEFORE_DAYS || 0);
  const now = Date.now();

  const due = await Student.find({
    status: "active",
    verified: true,
    nextDueDate: { $lte: new Date(now + beforeDays * 864e5) },
    $or: [{ lastReminderAt: null }, { lastReminderAt: { $lte: new Date(now - everyDays * 864e5) } }],
  }).populate("owner", "propertyName name");

  let sent = 0;
  for (const s of due) {
    try {
      await sendLogged({ ownerId: s.owner._id, student: s, type: "auto-reminder", body: reminderText(s, s.owner) });
      s.lastReminderAt = new Date();
      s.reminderCount += 1;
      await s.save();
      sent++;
    } catch (err) {
      console.error(`Reminder failed for ${s.name}:`, err.message);
    }
  }
  if (sent) console.log(`[reminders] sent ${sent} message(s)`);
  return sent;
}

function startScheduler() {
  const minutes = Number(process.env.SCHEDULER_INTERVAL_MINUTES || 60);
  setTimeout(() => runReminders().catch(console.error), 5000); // first run shortly after start
  setInterval(() => runReminders().catch(console.error), minutes * 60 * 1000);
  console.log(`Reminder scheduler running every ${minutes} min`);
}

module.exports = { startScheduler, runReminders };
