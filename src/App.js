import express from "express";
import mongoose from "mongoose";
import router from "./routes/routers.js";
import dotenv from "dotenv";
import cors from "cors";
import { swaggerUi, specs } from "./config/swagger.js";
import { stripeWebhook } from "./controlar/PaymentController.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

const MONGO_OPTIONS = {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
};

mongoose.set("bufferCommands", false);

mongoose.connection.on("connected", () => {
    console.log(" Mongoose connected to MongoDB");
});

mongoose.connection.on("error", (err) => {
    console.error("Mongoose connection error:", err.message);
});

mongoose.connection.on("disconnected", () => {
    console.warn(" Mongoose disconnected from MongoDB");
});

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs));

// Stripe webhook must receive the raw body for signature verification (before express.json)
app.post(
    "/stripe/webhook",
    express.raw({ type: "application/json" }),
    stripeWebhook
);

app.use(express.json());
app.use("/", router);

async function shutdown(signal) {
    console.log(`\n${signal} received — closing MongoDB connection...`);
    try {
        await mongoose.connection.close();
        console.log(" MongoDB connection closed");
    } catch (err) {
        console.error("Error during MongoDB shutdown:", err.message);
    }
    process.exit(0);
}

process.on("SIGINT", () => {
    void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
});

async function startServer() {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri || !mongoUri.trim()) {
        console.error(" MONGODB_URI is not set. Add it to application/.env");
        console.error("   Example: MONGODB_URI=mongodb://127.0.0.1:27017/coursesDB");
        process.exit(1);
    }

    try {
        await mongoose.connect(mongoUri.trim(), MONGO_OPTIONS);
        console.log(" Connected to MongoDB");

        const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
        if (!webhookSecret || !webhookSecret.startsWith("whsec_") || webhookSecret.length < 32) {
            console.warn(
                "⚠️ STRIPE_WEBHOOK_SECRET missing or invalid. Webhooks will fail until you run:\n" +
                    "   stripe listen --forward-to localhost:5000/stripe/webhook\n" +
                    "   Then set STRIPE_WEBHOOK_SECRET in .env to the whsec_ value from that command.\n" +
                    "   Points still credit via POST /payments/verify-session after checkout redirect."
            );
        }

        app.listen(PORT, () => {
            console.log(` Server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error(" MongoDB connection error:", error);
        process.exit(1);
    }
}

startServer();
