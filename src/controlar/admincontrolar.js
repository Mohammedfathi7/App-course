import User from "../models/users.js";
import Course from "../models/Course.js";
import Enrollment from "../models/enrollment.js";
import AuditLog from "../models/AuditingLog.js";
const getDashboardStats = async (req, res) => {
    try {
    
        const usersCount = await User.countDocuments();

        const coursesCount = await Course.countDocuments();

  
        const enrollmentsCount = await Enrollment.countDocuments();

        const revenueData = await Enrollment.aggregate([
            {
                $lookup: {
                    from: "courses", 
                    localField: "course",
                    foreignField: "_id",
                    as: "courseData"
                }
            },
            { $unwind: "$courseData" },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$courseData.price" }
                }
            }
        ]);

        const totalRevenue = revenueData[0]?.totalRevenue || 0;

        res.json({
            success: true,
            stats: {
                users: usersCount,
                courses: coursesCount,
                enrollments: enrollmentsCount,
                revenue: totalRevenue
            }
        });

    } catch (error) {
        console.error("Dashboard Error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load dashboard stats"
        });
    }
};
const getAuditLogs = async (req, res) => {
    try {

        const logs = await AuditLog.find()
            .populate("performedBy", "name email role")
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            results: logs.length,
            logs
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Failed to get audit logs"
        });

    }
};
export { getDashboardStats,getAuditLogs };