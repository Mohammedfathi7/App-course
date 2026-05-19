import mongoose from "mongoose";
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true,
        minlength: 8,
        trim: true,
        validate: {
            validator: function (email) {
                return /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email);
            },
    }},
    phone: {
        type: String,
        required: true,
        trim: true
    },
    role: {
        type: String,
        enum: ["student", "instructor", "admin"],
        default: "student"
    }
},{
    timestamps: true
});
export default mongoose.model("User", userSchema);