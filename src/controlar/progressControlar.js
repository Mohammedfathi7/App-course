import mongoose from "mongoose";
import Enrollment from "../models/enrollment.js";
import Course from "../models/Course.js";
import Progress from "../models/Progress.js";
import { countTotalLessons, findLessonById } from "../utils/courseSerializer.js";

async function assertEnrolledStudent(courseId, userId) {
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
        const err = new Error("Invalid course id");
        err.statusCode = 400;
        throw err;
    }
    const enrollment = await Enrollment.findOne({ student: userId, course: courseId });
    if (!enrollment) {
        const err = new Error("You must enroll first");
        err.statusCode = 403;
        throw err;
    }
    const course = await Course.findById(courseId);
    if (!course) {
        const err = new Error("Course not found");
        err.statusCode = 404;
        throw err;
    }
    return { enrollment, course };
}

function lessonProgressToMap(progressDoc) {
    const map = {};
    (progressDoc.lessonProgress || []).forEach((row) => {
        map[row.lessonId] = {
            completed: Boolean(row.completed),
            positionSeconds: row.positionSeconds || 0,
            durationSeconds: row.durationSeconds || 0,
            updatedAt: row.updatedAt || progressDoc.updatedAt,
        };
    });
    return map;
}

function upsertLessonRow(rows, patch) {
    const list = Array.isArray(rows) ? [...rows] : [];
    const idx = list.findIndex((r) => r.lessonId === patch.lessonId);
    const prev = idx === -1 ? {} : list[idx];
    const next = {
        lessonId: patch.lessonId,
        moduleId: patch.moduleId !== undefined ? patch.moduleId : prev.moduleId || "",
        completed:
            typeof patch.completed === "boolean" ? patch.completed : Boolean(prev.completed),
        positionSeconds:
            typeof patch.positionSeconds === "number"
                ? Math.max(0, patch.positionSeconds)
                : typeof prev.positionSeconds === "number"
                  ? prev.positionSeconds
                  : 0,
        durationSeconds:
            typeof patch.durationSeconds === "number"
                ? Math.max(0, patch.durationSeconds)
                : typeof prev.durationSeconds === "number"
                  ? prev.durationSeconds
                  : 0,
        updatedAt: new Date(),
    };
    if (idx === -1) list.push(next);
    else list[idx] = next;
    return list;
}

function recomputePercent(course, completedLessonIds) {
    const total = countTotalLessons(course);
    if (!total) return 0;
    const done = new Set(completedLessonIds || []);
    return Math.min(100, Math.round((done.size / total) * 100));
}

const getCourseProgress = async (req, res) => {
    try {
        const { id: courseId } = req.params;
        const userId = req.user.id;
        await assertEnrolledStudent(courseId, userId);

        let progress = await Progress.findOne({ student: userId, course: courseId });
        if (!progress) {
            progress = await Progress.create({
                student: userId,
                course: courseId,
                completedLessons: [],
                lastLesson: { lessonId: "", moduleId: "" },
                lessonProgress: [],
                progressPercent: 0,
            });
        }

        return res.json({
            success: true,
            progressPercent: progress.progressPercent,
            completedLessons: progress.completedLessons,
            lastLesson: progress.lastLesson,
            lessonProgress: lessonProgressToMap(progress),
        });
    } catch (e) {
        const code = e.statusCode || 500;
        return res.status(code).json({ success: false, message: e.message || "Failed to load progress" });
    }
};

const postLessonProgress = async (req, res) => {
    try {
        const { id: courseId, lessonId } = req.params;
        const userId = req.user.id;
        const { course } = await assertEnrolledStudent(courseId, userId);

        const { moduleId } = req.body || {};
        let modId = moduleId;
        let lesson = null;
        if (modId) {
            const found = findLessonById(course, modId, lessonId);
            lesson = found.lesson;
        } else {
            for (const m of course.modules || []) {
                const hit = (m.lessons || []).find((l) => String(l._id) === String(lessonId));
                if (hit) {
                    lesson = hit;
                    modId = String(m._id);
                    break;
                }
            }
        }

        if (!lesson) {
            return res.status(404).json({ success: false, message: "Lesson not found on this course" });
        }

        const { completed, positionSeconds, durationSeconds } = req.body || {};

        let progress = await Progress.findOne({ student: userId, course: courseId });
        if (!progress) {
            progress = new Progress({
                student: userId,
                course: courseId,
                completedLessons: [],
                lastLesson: {},
                lessonProgress: [],
                progressPercent: 0,
            });
        }

        const completedSet = new Set((progress.completedLessons || []).map(String));
        if (completed === true) {
            completedSet.add(String(lessonId));
        } else if (completed === false) {
            completedSet.delete(String(lessonId));
        }
        progress.completedLessons = Array.from(completedSet);

        progress.lessonProgress = upsertLessonRow(progress.lessonProgress, {
            lessonId: String(lessonId),
            moduleId: modId ? String(modId) : "",
            completed,
            positionSeconds,
            durationSeconds,
        });

        progress.progressPercent = recomputePercent(course, progress.completedLessons);
        progress.lastLesson = { lessonId: String(lessonId), moduleId: modId ? String(modId) : "" };
        await progress.save();

        return res.json({
            success: true,
            progressPercent: progress.progressPercent,
            completedLessons: progress.completedLessons,
            lastLesson: progress.lastLesson,
            lessonProgress: lessonProgressToMap(progress),
        });
    } catch (e) {
        const code = e.statusCode || 500;
        return res.status(code).json({ success: false, message: e.message || "Failed to save progress" });
    }
};

const postLastLesson = async (req, res) => {
    try {
        const { id: courseId } = req.params;
        const userId = req.user.id;
        const { course } = await assertEnrolledStudent(courseId, userId);
        const { lessonId, moduleId } = req.body || {};
        if (!lessonId) {
            return res.status(400).json({ success: false, message: "lessonId is required" });
        }

        let modId = moduleId;
        let lesson = null;
        if (modId) {
            const found = findLessonById(course, modId, lessonId);
            lesson = found.lesson;
        } else {
            for (const m of course.modules || []) {
                const hit = (m.lessons || []).find((l) => String(l._id) === String(lessonId));
                if (hit) {
                    lesson = hit;
                    modId = String(m._id);
                    break;
                }
            }
        }
        if (!lesson) {
            return res.status(404).json({ success: false, message: "Lesson not found" });
        }

        let progress = await Progress.findOne({ student: userId, course: courseId });
        if (!progress) {
            progress = await Progress.create({
                student: userId,
                course: courseId,
                completedLessons: [],
                lastLesson: { lessonId: String(lessonId), moduleId: String(modId || "") },
                lessonProgress: [],
                progressPercent: 0,
            });
        } else {
            progress.lastLesson = { lessonId: String(lessonId), moduleId: String(modId || "") };
            await progress.save();
        }

        return res.json({
            success: true,
            lastLesson: progress.lastLesson,
        });
    } catch (e) {
        const code = e.statusCode || 500;
        return res.status(code).json({ success: false, message: e.message || "Failed to save last lesson" });
    }
};

export { getCourseProgress, postLessonProgress, postLastLesson };
