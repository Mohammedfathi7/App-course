import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    amount: {
        type: Number,
        required: true
    },

    points: {
        type: Number,
        required: true
    },

    paymentId: {
        type: String
    },

    status: {
        type: String,
        enum: ["pending", "success", "failed"],
        default: "pending"
    }

}, {
    timestamps: true
});

const Transaction = mongoose.model("Transaction", transactionSchema);

export default Transaction;