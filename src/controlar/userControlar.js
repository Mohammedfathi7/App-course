import User from "../models/users.js";
import jwt from "jsonwebtoken";
import AuditLog from "../models/AuditingLog.js";
const register = async (req, res) => {
    try {
        const { name, email, password, phone, role } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ success: false, message: "User already exists" });
        }

        const user = await User.create({ name, email, password, phone, role });

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: { id: user._id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }

        if (user.suspended) {
            return res.status(403).json({ success: false, message: "Account suspended" });
        }

        await giveDailyReward(user);

        // Generate JWT Token
        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET ,
            { expiresIn: "29d" }
        );

        res.json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                points: user.points,
            },
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};



const getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select("-__v");
        res.json({
            success: true,
            results: users.length,
            data: users
        });
    } catch (error) {
        console.error("Error in getAllUsers:", error);
        res.status(500).json({ 
            success: false,
            message: "Failed to get all users"
        });
    }
    };
const getUserById = async (req, res) => {
    try {   
        const user = await User.findById(req.params.id).select("-__v");
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        res.json({
            success: true,
            data: user
        });
    } catch (error) {
        console.error("Error in getUserById:", error);
        res.status(500).json({
            success: false,
            message: "Failed to get user by ID"
        });
    }
    };
const createUser = async (req, res) => {
    try {
        const { name, email, password, phone, role } = req.body;
        const newUser = new User({
            name,
            email,
            password,
            phone,
            role
        });
        const savedUser = await newUser.save();
        res.status(201).json({
            success: true,
            data: savedUser
        });
    } catch (error) {
        console.error("Error in createUser:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create user"
        });
    }
        };
const updateUser = async (req, res) => {
    try {
        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        ).select("-__v");
        if (!updatedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        res.json({
            success: true,
            data: updatedUser
        });
    } catch (error) {
        console.error("Error in updateUser:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update user"
        });
    }
        };
const deleteUser = async (req, res) => {
    try {
        const deletedUser = await User.findByIdAndDelete(req.params.id).select("-__v");
        if (!deletedUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        res.json({
            success: true,
            data: deletedUser
        });
    } catch (error) {
        console.error("Error in deleteUser:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete user"
        });
    }
        };
const getCurrentUser = async (req, res) => {
    try {
        
        const user = await User.findById(req.user.id).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                points: user.points,
                suspended: user.suspended,
                createdAt: user.createdAt,
            },
        });
    } catch (error) {
        console.error("Get Current User Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};
const addPoints = async (req, res) => {
    try {
        const { userId, points } = req.body;

        if (!userId || !points) {
            return res.status(400).json({
                success: false,
                message: "userId and points are required"
            });
        }

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        user.points += points;

        await user.save();
        
        await AuditLog.create({
            action: "ADD_POINTS",

            performedBy: req.user.id,

            targetId: user._id,

            details: `Added ${points} points to ${user.name}`
        });

        res.json({
            success: true,
            message: "Points added successfully",
            currentPoints: user.points
        });
    

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};
const suspendUser = async (req, res) => {
    try {
        const { suspended } = req.body;
        if (typeof suspended !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "suspended (boolean) is required",
            });
        }
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { suspended },
            { new: true, runValidators: true }
        ).select("-password");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        res.json({ success: true, data: user });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message || "Server error" });
    }
};
const giveDailyReward = async (user) => {

    const now = new Date();

    if (!user.lastDailyLogin) {

        user.points += 2;

        user.lastDailyLogin = now;

        user.loginStreak = 1;

        await user.save();

        return {
            rewarded: true,
            pointsAdded: 2,
            streak: user.loginStreak
        };
    }


    const diffHours =
        (now - user.lastDailyLogin) / (1000 * 60 * 60);


    if (diffHours >= 24) {

        user.points += 2;

        user.lastDailyLogin = now;

        user.loginStreak += 1;

        await user.save();

        return {
            rewarded: true,
            pointsAdded: 2,
            streak: user.loginStreak
        };
    }

    return {
        rewarded: false,
        message: "Daily reward already claimed"
    };
};
export { getAllUsers, getUserById, createUser, updateUser, deleteUser, register, login, getCurrentUser, addPoints ,giveDailyReward, suspendUser};