const router = require("express").Router();
const mongoose = require("mongoose");
const Student = require("../models/Student");
const Payment = require("../models/Payment");
const Owner = require("../models/Owner");
const auth = require("../middleware/auth");
const { sendLogged, reminderText } = require("../services/notify");
const { generateOtp, hashOtp, normalizeMobile, addMonths } = require("../utils/helpers");

router.use(auth);

const clean = (s) => {
  const o = s.toObject ? s.toObject() : s;
  delete o.otpHash;
  delete o.otpExpires;
  delete o.otpAttempts;
  return o;
};

async function issueOtp(student, propertyName) {
  const otp = generateOtp();
  student.otpHash = hashOtp(otp);
  student.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
  student.otpAttempts = 0;
  await student.save();
  await sendLogged({
    ownerId: student.owner,
    student,
    type: "otp",
    body: `${otp} is your NestKeeper verification code for ${propertyName}. Valid for 10 minutes. Share it only with your PG/hostel owner.`,
    logBody: "Verification OTP sent (code hidden)",
  });
}

function validate(body) {
  const mobile = normalizeMobile(body.mobile);
  if (!mobile) return { error: "Enter a valid 10-digit mobile number" };
  if (!body.name?.trim()) return { error: "Name is required" };
  const age = Number(body.age);
  if (!age || age < 5 || age > 100) return { error: "Enter a valid age" };
  if (!body.joiningDate || isNaN(new Date(body.joiningDate))) return { error: "Joining date is required" };
  if (!["AC", "Non-AC"].includes(body.roomType)) return { error: "Room type must be AC or Non-AC" };
  const sharing = Number(body.sharing);
  if (![1, 2, 3, 4, 5, 6].includes(sharing)) return { error: "Choose sharing (1-6 seater)" };
  const monthlyRent = Number(body.monthlyRent);
  if (isNaN(monthlyRent) || monthlyRent < 0) return { error: "Enter monthly rent" };
  return {
    data: {
      name: body.name.trim(),
      mobile,
      age,
      joiningDate: new Date(body.joiningDate),
      roomType: body.roomType,
      sharing,
      roomNumber: body.roomNumber || "",
      monthlyRent,
    },
  };
}

// LIST (search + filters)
router.get("/", async (req, res) => {
  const { q, status, roomType, sharing, due } = req.query;
  const filter = { owner: req.ownerId };
  if (q) filter.$or = [{ name: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }, { mobile: new RegExp(q.replace(/\D/g, "") || "^$") }];
  if (status) filter.status = status;
  if (roomType) filter.roomType = roomType;
  if (sharing) filter.sharing = Number(sharing);
  if (due === "overdue") {
    filter.nextDueDate = { $lte: new Date() };
    filter.status = "active";
  }
  const students = await Student.find(filter).sort({ nextDueDate: 1 }).select("-otpHash -otpExpires -otpAttempts");
  res.json(students);
});

// ADD  -> sends OTP to the mobile
router.post("/", async (req, res) => {
  try {
    const { data, error } = validate(req.body);
    if (error) return res.status(400).json({ message: error });
    const owner = await Owner.findById(req.ownerId);
    const student = new Student({
      ...data,
      owner: req.ownerId,
      nextDueDate: addMonths(data.joiningDate, 1),
    });
    await student.save();
    try {
      await issueOtp(student, owner.propertyName);
    } catch (smsErr) {
      return res.status(201).json({ student: clean(student), warning: `Student saved but OTP failed: ${smsErr.message}` });
    }
    res.status(201).json({ student: clean(student), message: "OTP sent to student's mobile" });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "This mobile number is already added" });
    res.status(500).json({ message: err.message });
  }
});

// VERIFY OTP
router.post("/:id/verify-otp", async (req, res) => {
  const student = await Student.findOne({ _id: req.params.id, owner: req.ownerId });
  if (!student) return res.status(404).json({ message: "Student not found" });
  if (student.verified) return res.json({ student: clean(student), message: "Already verified" });
  if (!student.otpHash || student.otpExpires < new Date())
    return res.status(400).json({ message: "OTP expired. Please resend." });
  if (student.otpAttempts >= 5) return res.status(429).json({ message: "Too many wrong tries. Resend OTP." });

  if (hashOtp(req.body.otp || "") !== student.otpHash) {
    student.otpAttempts += 1;
    await student.save();
    return res.status(400).json({ message: "Wrong OTP" });
  }
  student.verified = true;
  student.otpHash = undefined;
  student.otpExpires = undefined;
  student.otpAttempts = 0;
  await student.save();
  res.json({ student: clean(student), message: "Mobile number verified" });
});

// RESEND OTP
router.post("/:id/resend-otp", async (req, res) => {
  try {
    const student = await Student.findOne({ _id: req.params.id, owner: req.ownerId });
    if (!student) return res.status(404).json({ message: "Student not found" });
    if (student.verified) return res.status(400).json({ message: "Already verified" });
    const owner = await Owner.findById(req.ownerId);
    await issueOtp(student, owner.propertyName);
    res.json({ message: "New OTP sent" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// EDIT (changing mobile requires re-verification)
router.put("/:id", async (req, res) => {
  try {
    const student = await Student.findOne({ _id: req.params.id, owner: req.ownerId });
    if (!student) return res.status(404).json({ message: "Student not found" });
    const { data, error } = validate({ ...student.toObject(), ...req.body });
    if (error) return res.status(400).json({ message: error });

    const mobileChanged = data.mobile !== student.mobile;
    const joiningChanged = data.joiningDate.getTime() !== student.joiningDate.getTime();
    Object.assign(student, data);
    if (req.body.nextDueDate && !isNaN(new Date(req.body.nextDueDate))) {
      student.nextDueDate = new Date(req.body.nextDueDate); // owner corrected the due date by hand
    } else if (joiningChanged && !student.lastPaidDate) {
      student.nextDueDate = addMonths(data.joiningDate, 1); // no rent paid yet -> recalculate
    }
    if (req.body.status && ["active", "left"].includes(req.body.status)) student.status = req.body.status;
    if (mobileChanged) {
      student.verified = false;
      await student.save();
      const owner = await Owner.findById(req.ownerId);
      await issueOtp(student, owner.propertyName);
      return res.json({ student: clean(student), message: "Mobile changed - OTP sent to new number" });
    }
    await student.save();
    res.json({ student: clean(student), message: "Updated" });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "This mobile number is already added" });
    res.status(500).json({ message: err.message });
  }
});

// MARK RENT PAID -> stops reminders, moves due date one month ahead
router.post("/:id/pay", async (req, res) => {
  try {
    const student = await Student.findOne({ _id: req.params.id, owner: req.ownerId });
    if (!student) return res.status(404).json({ message: "Student not found" });
    const amount = req.body.amount !== undefined && req.body.amount !== "" ? Number(req.body.amount) : student.monthlyRent;
    if (isNaN(amount) || amount < 0) return res.status(400).json({ message: "Invalid amount" });

    // Only the current month's rent can be marked paid (due now or within 7 days).
    // This stops the due date from jumping 2 months ahead.
    if (student.nextDueDate.getTime() > Date.now() + 7 * 864e5)
      return res.status(400).json({ message: `Rent is not due yet. Next due date is ${student.nextDueDate.toDateString()}.` });

    const payment = await Payment.create({
      owner: req.ownerId,
      student: student._id,
      studentName: student.name,
      amount,
      forDueDate: student.nextDueDate,
      note: req.body.note || "",
    });
    student.lastPaidDate = new Date();
    student.nextDueDate = addMonths(student.nextDueDate, 1);
    student.lastReminderAt = undefined;
    student.reminderCount = 0;
    await student.save();

    if (student.verified) {
      sendLogged({
        ownerId: req.ownerId,
        student,
        type: "paid",
        body: `Thank you ${student.name}! Rent of Rs ${amount} received. Next due date: ${student.nextDueDate.toDateString()}.`,
      }).catch(() => {});
    }
    res.json({ student: clean(student), payment, message: "Rent marked as paid" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// SEND REMINDER NOW (manual)
router.post("/:id/remind", async (req, res) => {
  try {
    const student = await Student.findOne({ _id: req.params.id, owner: req.ownerId });
    if (!student) return res.status(404).json({ message: "Student not found" });
    if (!student.verified) return res.status(400).json({ message: "Verify the mobile number first" });
    const owner = await Owner.findById(req.ownerId);
    await sendLogged({ ownerId: req.ownerId, student, type: "manual-reminder", body: reminderText(student, owner) });
    student.lastReminderAt = new Date(); // so the automatic job does not send again right away
    student.reminderCount += 1;
    await student.save();
    res.json({ message: `Reminder sent to ${student.name}` });
  } catch (err) {
    res.status(500).json({ message: `Could not send: ${err.message}` });
  }
});

// DELETE (also removes its payment history)
router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Bad id" });
  const student = await Student.findOneAndDelete({ _id: req.params.id, owner: req.ownerId });
  if (!student) return res.status(404).json({ message: "Student not found" });
  await Payment.deleteMany({ student: student._id });
  res.json({ message: "Student deleted" });
});

module.exports = router;
