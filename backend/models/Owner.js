const mongoose = require("mongoose");

const ownerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    propertyName: { type: String, required: true, trim: true }, // PG / hostel name
  },
  { timestamps: true }
);

module.exports = mongoose.model("Owner", ownerSchema);
