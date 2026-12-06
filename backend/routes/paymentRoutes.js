const router = require("express").Router();
const mongoose = require("mongoose");
const Payment = require("../models/Payment");
const Student = require("../models/Student");
const auth = require("../middleware/auth");

router.use(auth);

// payment history
router.get("/payments", async (req, res) => {
  const payments = await Payment.find({ owner: req.ownerId }).sort({ paidOn: -1 }).limit(500);
  res.json(payments);
});

// sent SMS log
router.get("/messages", async (req, res) => {
  const MessageLog = require("../models/MessageLog");
  res.json(await MessageLog.find({ owner: req.ownerId }).sort({ createdAt: -1 }).limit(300));
});

// dashboard numbers
router.get("/dashboard", async (req, res) => {
  const owner = new mongoose.Types.ObjectId(req.ownerId);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [total, active, unverified, overdue, collected, upcoming] = await Promise.all([
    Student.countDocuments({ owner }),
    Student.countDocuments({ owner, status: "active" }),
    Student.countDocuments({ owner, verified: false }),
    Student.find({ owner, status: "active", nextDueDate: { $lte: now } })
      .sort({ nextDueDate: 1 })
      .select("name mobile monthlyRent nextDueDate reminderCount verified"),
    Payment.aggregate([
      { $match: { owner, paidOn: { $gte: monthStart } } },
      { $group: { _id: null, sum: { $sum: "$amount" } } },
    ]),
    Student.find({ owner, status: "active", nextDueDate: { $gt: now, $lte: new Date(Date.now() + 7 * 864e5) } })
      .sort({ nextDueDate: 1 })
      .select("name mobile monthlyRent nextDueDate"),
  ]);

  const pendingAmount = overdue.reduce((s, x) => s + x.monthlyRent, 0);
  res.json({
    totalStudents: total,
    activeStudents: active,
    unverified,
    collectedThisMonth: collected[0]?.sum || 0,
    pendingAmount,
    overdue,
    upcoming,
  });
});

module.exports = router;
