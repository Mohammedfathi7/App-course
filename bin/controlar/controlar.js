import express from "express";
import Course from "../models/Course.js";

const getAllCourses = async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;

        const courses = await Course.find()
            .select("-__v")
            .skip(skip)
            .limit(limit)
            .sort({ createdAt: -1 });

        const total = await Course.countDocuments(); // Total number of courses

        res.json({
            success: true,
            results: courses.length,
            total,
            page,
            totalPages: Math.ceil(total / limit),
            data: courses
        });

    } catch (error) {
        console.error("Error in getAllCourses:", error);
        res.status(500).json({
            success: false,
            message: "Failed to get all courses"
        });
    }
};

const getCourseById = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id).select("-__v");
        if (!course) {
            return res.status(404).json({
                success: false,
                message: "Course not found"
            });
        }
        res.json({
            success: true,
            data: course
        });
    } catch (error) {
        console.error("Error in getCourseById:", error);
        res.status(500).json({
            success: false,
            message: "Failed to get course by ID"
        });
    }
};
const createCourse = async (req, res) => {
    try {
        const { title, price, description, instructor, duration } = req.body;
        const newCourse = new Course({
            title,
            price,
            description,
            instructor,
            duration
        });
        const savedCourse = await newCourse.save();
        res.status(201).json({
            success: true,
            data: savedCourse
        });
    } catch (error) {
        console.error("Error in createCourse:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create course"
        });
    }
};

const updateCourse = async (req, res) => {
    try {
        const updatedCourse = await Course.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        ).select("-__v");
        if (!updatedCourse) {
            return res.status(404).json({
                success: false,
                message: "Course not found"
            });
        }
        res.json({
            success: true,
            data: updatedCourse
        });
    } catch (error) {
        console.error("Error in updateCourse:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update course"
        });
    }
};
const deleteCourse = async (req, res) => {
    try {
        const deletedCourse = await Course.findByIdAndDelete(req.params.id).select("-__v");
        if (!deletedCourse) {
            return res.status(404).json({
                success: false,
                message: "Course not found"
            });
        }
        res.json({
            success: true,
            message: "Course deleted successfully"
        });
    } catch (error) {
        console.error("Error in deleteCourse:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete course"
        });
    }
};

export {
    getAllCourses,
    getCourseById,
    createCourse,
    updateCourse,
    deleteCourse
};