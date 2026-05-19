import mongoose from "mongoose";
import Course from "../models/Course.js";

function isVideoLikeUrl(url) {
    if (!url || typeof url !== "string") return true;
    const s = url.trim();
    if (!s) return true;
    const lower = s.toLowerCase();
    if (lower.includes("/image/upload/")) return false;
    return true;
}

/**
 * Strip non-preview lesson videos and legacy `video` for catalog / anonymous viewers.
 */
export function scrubCourseMedia(courseDoc, { allowFullMedia }) {
    const plain =
        courseDoc && typeof courseDoc.toObject === "function" ? courseDoc.toObject({ virtuals: false }) : { ...courseDoc };
    if (allowFullMedia) return plain;

    delete plain.video;

    if (Array.isArray(plain.modules)) {
        plain.modules = plain.modules.map((mod) => ({
            ...mod,
            lessons: (mod.lessons || []).map((les) => {
                const next = { ...les };
                if (!next.isPreview) {
                    next.video = "";
                }
                return next;
            }),
        }));
    }
    return plain;
}

export async function assertAdminCourse(courseId) {
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
        const err = new Error("Invalid course id");
        err.statusCode = 400;
        throw err;
    }
    const course = await Course.findById(courseId);
    if (!course) {
        const err = new Error("Course not found");
        err.statusCode = 404;
        throw err;
    }
    return course;
}

export function findModuleById(course, moduleId) {
    if (!mongoose.Types.ObjectId.isValid(moduleId)) return null;
    return (course.modules || []).find((m) => String(m._id) === String(moduleId)) || null;
}

export function findLessonById(course, moduleId, lessonId) {
    const mod = findModuleById(course, moduleId);
    if (!mod || !mongoose.Types.ObjectId.isValid(lessonId)) return { module: null, lesson: null };
    const lesson = (mod.lessons || []).find((l) => String(l._id) === String(lessonId)) || null;
    return { module: mod, lesson };
}

export function countTotalLessons(course) {
    if (!course?.modules?.length) return 0;
    return course.modules.reduce((n, m) => n + (m.lessons?.length || 0), 0);
}

export function validateLessonVideoUrl(video) {
    if (video === undefined || video === null || video === "") return;
    if (typeof video !== "string") {
        const err = new Error("video must be a string URL");
        err.statusCode = 400;
        throw err;
    }
    if (!isVideoLikeUrl(video)) {
        const err = new Error("video must be a video URL, not an image upload path");
        err.statusCode = 400;
        throw err;
    }
}
