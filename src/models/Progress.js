import mongoose from "mongoose";

const lessonProgressSchema = new mongoose.Schema(
    {
        lessonId: { type: String, required: true },
        moduleId: { type: String, default: "" },
        completed: { type: Boolean, default: false },
        positionSeconds: { type: Number, default: 0, min: 0 },
        durationSeconds: { type: Number, default: 0, min: 0 },
        updatedAt: { type: Date, default: Date.now },
    },
    { _id: false }
);

const progressSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Course",
            required: true,
            index: true,
        },
        completedLessons: {
            type: [String],
            default: [],
        },
        lastLesson: {
            lessonId: { type: String, default: "" },
            moduleId: { type: String, default: "" },
        },
        lessonProgress: {
            type: [lessonProgressSchema],
            default: [],
        },
        progressPercent: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },
    },
    { timestamps: true }
);

progressSchema.index({ student: 1, course: 1 }, { unique: true });

const Progress = mongoose.model("Progress", progressSchema);

export default Progress;
