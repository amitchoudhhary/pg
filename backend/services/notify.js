const MessageLog = require("../models/MessageLog");
const { sendSms } = require("./sms");

// Sends an SMS to a student and saves a log row (sent or failed).
// logBody lets us hide sensitive text (like the OTP) from the log.
async function sendLogged({ ownerId, student, type, body, logBody }) {
  const base = { owner: ownerId, student: student._id, studentName: student.name, mobile: student.mobile, type, body: logBody || body };
  try {
    await sendSms(student.mobile, body);
    await MessageLog.create({ ...base, status: "sent" });
  } catch (err) {
    await MessageLog.create({ ...base, status: "failed", error: err.message });
    throw err;
  }
}

function reminderText(student, owner) {
  const late = student.nextDueDate.getTime() < Date.now();
  return (
    `Hi ${student.name}, your ${late ? "overdue " : ""}rent of Rs ${student.monthlyRent} for ${owner?.propertyName || "your PG"} ` +
    `${late ? "was due on" : "is due on"} ${student.nextDueDate.toDateString()}. Please pay ${owner?.name || "the owner"} at the earliest. - NestKeeper`
  );
}

module.exports = { sendLogged, reminderText };
