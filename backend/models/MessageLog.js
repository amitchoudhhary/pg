const mongoose = require("mongoose");

const messageLogSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "Owner", required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", index: true },
    studentName: String,
    mobile: String,
    type: { type: String, enum: ["otp", "auto-reminder", "manual-reminder", "paid"], required: true },
    body: String,
    status: { type: String, enum: ["sent", "failed"], required: true },
    error: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("MessageLog", messageLogSchema);
