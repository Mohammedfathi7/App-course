import mongoose from "mongoose";
import Course from "../models/Course.js";
import {
    assertAdminCourse,
    findLessonById,
    findModuleById,
    validateLessonVideoUrl,
} from "../utils/courseSerializer.js";

const addModule = async (req, res) => {
    try {
        const course = await assertAdminCourse(req.params.id);
        const { title, description = "", order } = req.body;
        if (!title || typeof title !== "string") {
            return res.status(400).json({ success: false, message: "title is required" });
        }
        const nextOrder =
            typeof order === "number" && order > 0
                ? order
                : (course.modules?.length || 0) + 1;

        course.modules.push({
            title: title.trim(),
            description: String(description || "").trim(),
            order: nextOrder,
            lessons: [],
        });
        await course.save();
        return res.status(201).json({ success: true, data: course });
    } catch (e) {
        const code = e.statusCode || 500;
        return res.status(code).json({ success: false, message: e.message || "Failed to add module" });
    }
};

const addLesson = async (req, res) => {
    try {
        const course = await assertAdminCourse(req.params.id);
        const { moduleId } = req.params;
        const mod = findModuleById(course, moduleId);
        if (!mod) {
            return res.status(404).json({ success: false, message: "Module not found" });
        }

        const { title, description = "", video = "", duration = 0, isPreview = false, order } = req.body;
        if (!title || typeof title !== "string") {
            return res.status(400).json({ success: false, message: "title is required" });
        }
        validateLessonVideoUrl(video);

        const nextOrder =
            typeof order === "number" && order > 0
                ? order
                : (mod.lessons?.length || 0) + 1;

        mod.lessons.push({
            title: title.trim(),
            description: String(description || "").trim(),
            video: typeof video === "string" ? video.trim() : "",
            duration: Math.max(0, Number(duration) || 0),
            isPreview: Boolean(isPreview),
            order: nextOrder,
        });
        await course.save();
        return res.status(201).json({ success: true, data: course });
    } catch (e) {
        const code = e.statusCode || 500;
        return res.status(code).json({ success: false, message: e.message || "Failed to add lesson" });
    }
};

const updateLesson = async (req, res) => {
    try {
        const course = await assertAdminCourse(req.params.id);
        const { moduleId, lessonId } = req.params;
        const { lesson } = findLessonById(course, moduleId, lessonId);
        if (!lesson) {
            return res.status(404).json({ success: false, message: "Lesson not found" });
        }

        const { title, description, video, duration, isPreview, order } = req.body;
        if (title !== undefined) lesson.title = String(title).trim();
        if (description !== undefined) lesson.description = String(description).trim();
        if (video !== undefined) {
            validateLessonVideoUrl(video);
            lesson.video = String(video).trim();
        }
        if (duration !== undefined) lesson.duration = Math.max(0, Number(duration) || 0);
        if (isPreview !== undefined) lesson.isPreview = Boolean(isPreview);
        if (order !== undefined) lesson.order = Math.max(1, Number(order) || 1);

        await course.save();
        return res.json({ success: true, data: course });
    } catch (e) {
        const code = e.statusCode || 500;
        return res.status(code).json({ success: false, message: e.message || "Failed to update lesson" });
    }
};

const deleteLesson = async (req, res) => {
    try {
        const course = await assertAdminCourse(req.params.id);
        const { moduleId, lessonId } = req.params;
        const mod = findModuleById(course, moduleId);
        if (!mod) {
            return res.status(404).json({ success: false, message: "Module not found" });
        }
        const before = mod.lessons?.length || 0;
        mod.lessons = (mod.lessons || []).filter((l) => String(l._id) !== String(lessonId));
        if (mod.lessons.length === before) {
            return res.status(404).json({ success: false, message: "Lesson not found" });
        }
        await course.save();
        return res.json({ success: true, data: course });
    } catch (e) {
        const code = e.statusCode || 500;
        return res.status(code).json({ success: false, message: e.message || "Failed to delete lesson" });
    }
};

const reorderLessons = async (req, res) => {
    try {
        const course = await assertAdminCourse(req.params.id);
        const { moduleId } = req.params;
        const { lessonIds } = req.body;
        const mod = findModuleById(course, moduleId);
        if (!mod) {
            return res.status(404).json({ success: false, message: "Module not found" });
        }
        if (!Array.isArray(lessonIds) || !lessonIds.length) {
            return res.status(400).json({ success: false, message: "lessonIds array is required" });
        }
        const map = new Map((mod.lessons || []).map((l) => [String(l._id), l]));
        const seen = new Set(lessonIds.map(String));
        const ordered = [];
        lessonIds.forEach((id, idx) => {
            const les = map.get(String(id));
            if (les) {
                les.order = idx + 1;
                ordered.push(les);
            }
        });
        (mod.lessons || []).forEach((l) => {
            if (!seen.has(String(l._id))) {
                l.order = ordered.length + 1;
                ordered.push(l);
            }
        });
        mod.lessons = ordered;
        await course.save();
        return res.json({ success: true, data: course });
    } catch (e) {
        const code = e.statusCode || 500;
        return res.status(code).json({ success: false, message: e.message || "Failed to reorder lessons" });
    }
};

export { addModule, addLesson, updateLesson, deleteLesson, reorderLessons };
