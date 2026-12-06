const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "Owner", required: true, index: true },
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true }, // +91XXXXXXXXXX
    age: { type: Number, required: true, min: 5, max: 100 },
    joiningDate: { type: Date, required: true },
    roomType: { type: String, enum: ["AC", "Non-AC"], required: true },
    sharing: { type: Number, enum: [1, 2, 3, 4, 5, 6], required: true }, // seater
    roomNumber: { type: String, trim: true, default: "" },
    monthlyRent: { type: Number, required: true, min: 0 },

    // mobile verification
    verified: { type: Boolean, default: false },
    otpHash: String,
    otpExpires: Date,
    otpAttempts: { type: Number, default: 0 },

    // rent tracking
    nextDueDate: { type: Date, required: true },
    lastPaidDate: Date,
    lastReminderAt: Date,
    reminderCount: { type: Number, default: 0 },

    status: { type: String, enum: ["active", "left"], default: "active" },
  },
  { timestamps: true }
);

// one mobile number per owner
studentSchema.index({ owner: 1, mobile: 1 }, { unique: true });

module.exports = mongoose.model("Student", studentSchema);
