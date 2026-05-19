import express from "express";
import mongoose from "mongoose";
import router from "./routes/routers.js";

const app = express();
app.use(express.json());


const connectDB = async () => {
    try {
        await mongoose.connect("mongodb://localhost:27017/coursesDB");
        console.log(" Connected to MongoDB");
    } catch (error) {
        console.error(" MongoDB connection error:", error);
    }
};

connectDB();

app.use("/", router);
app.listen(5000, () => {
    console.log("🚀 Server is running on port  5000");
});