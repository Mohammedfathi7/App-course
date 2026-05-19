import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({

    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },

    amount: Number,

    points: Number,

    status: {
        type: String,
        enum: ["pending", "completed"],
        default: "pending"
    }

}, {
    timestamps: true
});

export default mongoose.model("Payment", paymentSchema);