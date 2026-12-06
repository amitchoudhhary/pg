const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "Owner", required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    studentName: String,
    amount: { type: Number, required: true },
    paidOn: { type: Date, default: Date.now },
    forDueDate: Date, // which month's rent this paid
    note: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);
