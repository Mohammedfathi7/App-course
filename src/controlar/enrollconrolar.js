import Enrollment from "../models/enrollment.js";
import Course from "../models/Course.js";
import User from "../models/users.js";
import { findLessonById } from "../utils/courseSerializer.js";

const enrollCourse = async (req, res) => {
    try {
        const courseId = req.params.id;
        const studentId = req.user.id;

        const student = await User.findById(studentId);
        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({ success: false, message: "Course not found" });
        }

        if (student.suspended) {
            return res.status(403).json({ success: false, message: "Account suspended" });
        }

        if (student.role !== "student") {
            return res.status(403).json({ success: false, message: "Only students can enroll" });
        }


        if (student.points < course.price) {
            return res.status(400).json({
                success: false,
                message: `Insufficient points. You have ${student.points} points, but course costs ${course.price}`
            });
        }

        const alreadyEnrolled = await Enrollment.findOne({ student: studentId, course: courseId });
        if (alreadyEnrolled) {
            return res.status(400).json({ success: false, message: "Already enrolled in this course" });
        }


        student.points -= course.price;
        await student.save();

        const enrollment = await Enrollment.create({
            student: studentId,
            course: courseId
        });

        res.status(201).json({
            success: true,
            message: "Successfully enrolled in the course",
            remainingPoints: student.points,
            enrollment
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

const getMyEnrollments = async (req, res) => {
    try {

        const enrollments = await Enrollment.find({
            student: req.user.id
        }).populate("course");

        res.json({
            success: true,
            results: enrollments.length,
            enrollments
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};
const getCourseVideo = async (req, res) => {
    try {

        const courseId = req.params.id;

        if (req.user?.suspended) {
            return res.status(403).json({ success: false, message: "Account suspended" });
        }

        
        const enrolled = await Enrollment.findOne({
            student: req.user.id,
            course: courseId
        });

        if (!enrolled) {
            return res.status(403).json({
                success: false,
                message: "You must enroll first"
            });
        }

        
        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found"
            });
        }

        const { lessonId, moduleId } = req.query;

        if (lessonId) {
            let video = "";
            if (moduleId) {
                const { lesson } = findLessonById(course, moduleId, lessonId);
                video = lesson?.video ? String(lesson.video).trim() : "";
            } else {
                for (const m of course.modules || []) {
                    const hit = (m.lessons || []).find((l) => String(l._id) === String(lessonId));
                    if (hit?.video) {
                        video = String(hit.video).trim();
                        break;
                    }
                }
            }
            if (!video) {
                return res.status(404).json({ success: false, message: "Lesson video not found" });
            }
            return res.json({
                success: true,
                video,
            });
        }

        res.json({
            success: true,
            video: course.video
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Server error"
        });

    }
};
export { enrollCourse, getMyEnrollments, getCourseVideo };