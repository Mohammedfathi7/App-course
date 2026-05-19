import User from "../models/users.js";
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
export { getAllUsers, getUserById, createUser, updateUser, deleteUser };