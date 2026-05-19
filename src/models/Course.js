import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            trim: true,
            default: "",
        },
        video: {
            type: String,
            trim: true,
            default: "",
        },
        duration: {
            type: Number,
            default: 0,
            min: 0,
        },
        isPreview: {
            type: Boolean,
            default: false,
        },
        order: {
            type: Number,
            default: 1,
            min: 1,
        },
    },
    { timestamps: true }
);

const moduleSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            trim: true,
            default: "",
        },
        order: {
            type: Number,
            default: 1,
            min: 1,
        },
        lessons: {
            type: [lessonSchema],
            default: [],
        },
    },
    { timestamps: true }
);

const courseSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        description: {
            type: String,
            required: true,
            trim: true,
        },
        instructor: {
            type: String,
            required: true,
            trim: true,
        },
        duration: {
            type: String,
            required: true,
            trim: true,
        },

        youtubeLink: {
            type: String,
            trim: true,
        },
        image: {
            type: String,
        },
        /** Legacy single-course video (still supported). Prefer `modules` + lesson `video`. */
        video: {
            type: String,
            trim: true,
        },
        modules: {
            type: [moduleSchema],
            default: [],
        },
        averageRating: {
            type: Number,
            default: 0,
            min: 0,
            max: 5,
        },
        numberofRatings: {
            type: Number,
            default: 0,
            min: 0,
        },
    },
    {
        timestamps: true,
    }
);

const Course = mongoose.model("Course", courseSchema);

export default Course;
