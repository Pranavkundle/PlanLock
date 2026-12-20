const Plan = require("../models/Plan");
const { asyncHandler } = require("../utils/asyncHandler");

const stats = asyncHandler(async (req, res) => {
  const [byStatus, driftDetected, verifiedWeek, mine] = await Promise.all([
    Plan.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Plan.countDocuments({ "drift.status": "detected" }),
    Plan.countDocuments({
      status: "verified",
      verifiedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    }),
    Plan.countDocuments({ author: req.user._id }),
  ]);

  const counts = byStatus.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  const reviewQueue = await Plan.find({ status: "in_review" })
    .populate("author", "name email")
    .sort({ submittedAt: 1 })
    .limit(8);

  const myOpen = await Plan.find({
    author: req.user._id,
    status: { $nin: ["verified", "rejected"] },
  })
    .sort({ updatedAt: -1 })
    .limit(8);

  res.json({
    stats: {
      total: Object.values(counts).reduce((a, b) => a + b, 0),
      byStatus: counts,
      driftDetected,
      verifiedThisWeek: verifiedWeek,
      authoredByMe: mine,
    },
    reviewQueue,
    myOpen,
  });
});

module.exports = { stats };
