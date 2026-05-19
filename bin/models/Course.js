import mongoose from "mongoose";


const courseSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    instructor: {
        type: String,
        required: true,
        trim: true
    },
    duration: {
        type: String,
        required: true,
        trim: true
    },

    youtubeLink: {

        type: String,
        trim: true,
    } 

}, {
    timestamps: true
});

const Course = mongoose.model("coursesdbs", courseSchema);

export default Course;