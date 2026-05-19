import Stripe from "stripe";
import mongoose from "mongoose";
import Payment from "../models/Payment.js";
import User from "../models/users.js";

const PACKAGE_MAP = {
    basic: { amountUsd: 5, amountCents: 500, points: 100 },
    pro: { amountUsd: 10, amountCents: 1000, points: 250 },
    ultimate: { amountUsd: 20, amountCents: 2000, points: 600 },
};

function getStripe() {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
        throw new Error("Missing STRIPE_SECRET_KEY");
    }
    return new Stripe(key);
}

const createCheckoutSession = async (req, res) => {
    try {
        const { packageType } = req.body;

        if (!packageType || typeof packageType !== "string") {
            return res.status(400).json({
                success: false,
                message: "packageType is required",
            });
        }

        const normalized = packageType.toLowerCase().trim();
        const pkg = PACKAGE_MAP[normalized];

        if (!pkg) {
            return res.status(400).json({
                success: false,
                message: "Invalid packageType. Use: basic, pro, or ultimate",
            });
        }

        const clientUrl = process.env.CLIENT_URL;
        if (!clientUrl) {
            return res.status(500).json({
                success: false,
                message: "Server misconfiguration: CLIENT_URL is not set",
            });
        }

        const stripe = getStripe();
        const userId = String(req.user._id);

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            line_items: [
                {
                    price_data: {
                        currency: "usd",
                        product_data: {
                            name: `${normalized.charAt(0).toUpperCase() + normalized.slice(1)} — ${pkg.points} points`,
                            description: `Points package: ${pkg.points} points for $${pkg.amountUsd}`,
                        },
                        unit_amount: pkg.amountCents,
                    },
                    quantity: 1,
                },
            ],
            mode: "payment",
            success_url: `${clientUrl.replace(/\/$/, "")}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${clientUrl.replace(/\/$/, "")}/payment-cancel`,
            client_reference_id: userId,
            metadata: {
                userId,
                packageType: normalized,
                points: String(pkg.points),
            },
        });

        return res.json({
            success: true,
            url: session.url,
        });
    } catch (error) {
        console.error("createCheckoutSession error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to create checkout session",
        });
    }
};

/**
 * Stripe webhook — must be mounted with express.raw({ type: "application/json" }).
 * Points are credited ONLY here after signature verification.
 */
const stripeWebhook = async (req, res) => {
    console.log("WEBHOOK HIT");

    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
        console.error("STRIPE_WEBHOOK_SECRET is not set");
        return res.status(500).send("Webhook secret not configured");
    }

    console.log("STRIPE_WEBHOOK_SECRET length:", webhookSecret.length);

    let event;

    try {
        const stripe = getStripe();
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
        console.error("Webhook signature verification failed:", err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    console.log("EVENT TYPE:", event.type);

    if (event.type === "checkout.session.completed") {
        const session = event.data.object;
        console.log("SESSION:", session.id, "payment_status:", session.payment_status);
        console.log("METADATA:", session.metadata);

        try {
            await handleCheckoutSessionCompleted(session);
        } catch (err) {
            console.error("checkout.session.completed handler error:", err);
            return res.status(500).json({ received: false, error: err.message });
        }
    }

    return res.status(200).json({ received: true });
};

async function handleCheckoutSessionCompleted(session) {
    const stripeSessionId = session.id;
    if (!stripeSessionId) {
        throw new Error("Missing session id");
    }

    if (session.payment_status !== "paid") {
        console.log("SKIP: session not paid yet:", session.payment_status);
        return;
    }

    const userId = session.metadata?.userId || session.client_reference_id;
    const packageType = (session.metadata?.packageType || "").toLowerCase().trim();
    const pointsFromMeta = parseInt(session.metadata?.points || "0", 10);

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
        throw new Error("Invalid or missing userId in session metadata");
    }

    const expected = PACKAGE_MAP[packageType];
    if (!expected) {
        throw new Error(`Invalid packageType in metadata: ${packageType}`);
    }

    if (pointsFromMeta !== expected.points) {
        throw new Error("Points metadata mismatch — refusing to credit");
    }

    const amountTotal = typeof session.amount_total === "number" ? session.amount_total : 0;
    const currency = (session.currency || "usd").toLowerCase();

    if (amountTotal !== expected.amountCents) {
        throw new Error("Paid amount does not match package price — refusing to credit");
    }

    const existingPaid = await Payment.findOne({
        stripeSessionId,
        paymentStatus: "paid",
    });

    if (existingPaid) {
        console.log("SKIP: session already processed:", stripeSessionId);
        return;
    }

    const pointsToAdd = Number(expected.points);

    console.log("BEFORE points update — userId:", userId, "pointsToAdd:", pointsToAdd);

    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $inc: { points: pointsToAdd } },
        { new: true }
    );

    if (!updatedUser) {
        throw new Error("User not found for payment");
    }

    console.log("AFTER points update — user points:", updatedUser.points);
    console.log("POINTS ADDED SUCCESSFULLY");

    try {
        await Payment.create({
            user: userId,
            stripeSessionId,
            amount: amountTotal,
            currency,
            packageType,
            points: pointsToAdd,
            paymentStatus: "paid",
        });
        console.log("Payment record saved for session:", stripeSessionId);
    } catch (err) {
        if (err && err.code === 11000) {
            console.log("Payment record already exists for session (idempotent):", stripeSessionId);
            return;
        }
        throw err;
    }
}

/**
 * After redirect from Stripe Checkout — verifies payment with Stripe API and credits points.
 * Uses the same idempotent logic as the webhook (safe if both run).
 */
const verifyCheckoutSession = async (req, res) => {
    try {
        const sessionId = req.body?.sessionId || req.query?.sessionId;

        if (!sessionId || typeof sessionId !== "string") {
            return res.status(400).json({
                success: false,
                message: "sessionId is required",
            });
        }

        const stripe = getStripe();
        const session = await stripe.checkout.sessions.retrieve(sessionId.trim());

        const sessionUserId = session.metadata?.userId || session.client_reference_id;
        if (String(sessionUserId) !== String(req.user._id)) {
            return res.status(403).json({
                success: false,
                message: "This checkout session does not belong to your account",
            });
        }

        if (session.payment_status !== "paid") {
            return res.status(400).json({
                success: false,
                message: "Payment is not completed yet",
                paymentStatus: session.payment_status,
            });
        }

        await handleCheckoutSessionCompleted(session);

        const user = await User.findById(req.user._id).select("points");

        return res.json({
            success: true,
            message: "Points credited successfully",
            points: user?.points ?? 0,
        });
    } catch (error) {
        console.error("verifyCheckoutSession error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to verify checkout session",
        });
    }
};

export { createCheckoutSession, stripeWebhook, verifyCheckoutSession };
