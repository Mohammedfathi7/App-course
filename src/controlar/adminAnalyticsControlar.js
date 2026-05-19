import User from "../models/users.js";
import Course from "../models/Course.js";
import Enrollment from "../models/enrollment.js";
import Payment from "../models/Payment.js";

const enrollmentMonthKey = { $dateToString: { format: "%Y-%m", date: "$enrolledAt" } };
const userMonthKey = { $dateToString: { format: "%Y-%m", date: "$createdAt" } };

const getAdminAnalyticsSummary = async (req, res) => {
    try {
        const [userCount, courseCount, enrollmentCount, paidPayments] = await Promise.all([
            User.countDocuments(),
            Course.countDocuments(),
            Enrollment.countDocuments(),
            Payment.aggregate([
                { $match: { paymentStatus: "paid" } },
                { $group: { _id: null, revenueCents: { $sum: "$amount" }, count: { $sum: 1 } } },
            ]),
        ]);

        const revenueRow = paidPayments[0] || { revenueCents: 0, count: 0 };

        res.json({
            success: true,
            summary: {
                users: userCount,
                courses: courseCount,
                enrollments: enrollmentCount,
                stripePayments: revenueRow.count,
                revenueUsd: Math.round((revenueRow.revenueCents || 0) / 100),
            },
        });
    } catch (e) {
        console.error(e);
        res.status(500).json({ success: false, message: "Failed to load analytics summary" });
    }
};

const getMonthlyEnrollments = async (req, res) => {
    try {
        const rows = await Enrollment.aggregate([
            {
                $group: {
                    _id: enrollmentMonthKey,
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
            { $limit: 24 },
        ]);
        res.json({
            success: true,
            data: rows.map((r) => ({ month: r._id, enrollments: r.count })),
        });
    } catch (e) {
        console.error(e);
        res.status(500).json({ success: false, message: "Failed to load monthly enrollments" });
    }
};

const getUserGrowth = async (req, res) => {
    try {
        const rows = await User.aggregate([
            {
                $group: {
                    _id: userMonthKey,
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
            { $limit: 24 },
        ]);
        res.json({
            success: true,
            data: rows.map((r) => ({ month: r._id, newUsers: r.count })),
        });
    } catch (e) {
        console.error(e);
        res.status(500).json({ success: false, message: "Failed to load user growth" });
    }
};

const getTopCourses = async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit, 10) || 8, 50);
        const rows = await Enrollment.aggregate([
            { $group: { _id: "$course", enrollments: { $sum: 1 } } },
            { $sort: { enrollments: -1 } },
            { $limit: limit },
            {
                $lookup: {
                    from: "courses",
                    localField: "_id",
                    foreignField: "_id",
                    as: "course",
                },
            },
            { $unwind: "$course" },
            {
                $project: {
                    _id: 0,
                    courseId: "$course._id",
                    title: "$course.title",
                    price: "$course.price",
                    enrollments: 1,
                },
            },
        ]);
        res.json({ success: true, data: rows });
    } catch (e) {
        console.error(e);
        res.status(500).json({ success: false, message: "Failed to load top courses" });
    }
};

const getRecentEnrollments = async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
        const rows = await Enrollment.find()
            .sort({ enrolledAt: -1 })
            .limit(limit)
            .populate("student", "name email role")
            .populate("course", "title price");
        res.json({ success: true, data: rows });
    } catch (e) {
        console.error(e);
        res.status(500).json({ success: false, message: "Failed to load recent enrollments" });
    }
};

const getRecentPayments = async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
        const rows = await Payment.find({ paymentStatus: "paid" })
            .sort({ createdAt: -1 })
            .limit(limit)
            .populate("user", "name email role");
        res.json({ success: true, data: rows });
    } catch (e) {
        console.error(e);
        res.status(500).json({ success: false, message: "Failed to load recent payments" });
    }
};

const getAdminPayments = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(parseInt(req.query.limit, 10) || 25, 100);
        const skip = (page - 1) * limit;
        const [results, total] = await Promise.all([
            Payment.find()
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .populate("user", "name email role suspended"),
            Payment.countDocuments(),
        ]);
        res.json({
            success: true,
            page,
            totalPages: Math.ceil(total / limit) || 1,
            total,
            data: results,
        });
    } catch (e) {
        console.error(e);
        res.status(500).json({ success: false, message: "Failed to load payments" });
    }
};

export {
    getAdminAnalyticsSummary,
    getMonthlyEnrollments,
    getUserGrowth,
    getTopCourses,
    getRecentEnrollments,
    getRecentPayments,
    getAdminPayments,
};
