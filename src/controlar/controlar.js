import Course from "../models/Course.js";
import Enrollment from "../models/enrollment.js";
import { scrubCourseMedia } from "../utils/courseSerializer.js";

const getAllCourses = async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 4;
        const page = parseInt(req.query.page) || 1;
        const skip = (page - 1) * limit;
        
        const search=req.query.search || "";
        let query={};
        if(search){
            query={
                $or:[
                    {title: { $regex: search, $options: "i" }},
                    {description: { $regex: search, $options: "i" }},
                    {instructor: { $regex: search, $options: "i" }}
                ]
            }
        }
        let sortOption={};
        if (req.query.sort){
            const sortField=req.query.sort;
            if(sortField.startsWith("-")){
                sortOption[sortField.substring(1)]=-1;
            }else{
                sortOption[sortField]=1;
            }
        }else{
            sortOption={createdAt:-1};
        }

        const courses = await Course.find(query)
            .select("-__v")
            .skip(skip)
            .limit(limit)
            .sort(sortOption);

        const total = await Course.countDocuments(query); // Total number of courses

        const data = courses.map((c) => scrubCourseMedia(c, { allowFullMedia: false }));

        res.json({
            success: true,
            results: data.length,
            total,
            page,
            totalPages: Math.ceil(total / limit),
            data,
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

        let allowFullMedia = false;
        const viewer = req.user;
        if (viewer && !viewer.suspended) {
            if (viewer.role === "admin" || viewer.role === "instructor") {
                allowFullMedia = true;
            } else if (viewer.role === "student") {
                const enrolled = await Enrollment.findOne({
                    student: viewer._id,
                    course: course._id,
                });
                allowFullMedia = Boolean(enrolled);
            }
        }

        const payload = scrubCourseMedia(course, { allowFullMedia });

        res.json({
            success: true,
            data: payload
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
        const image = req.file ? req.file.path : null;

        let modules = [];
        if (req.body.modules !== undefined && req.body.modules !== null) {
            const raw = req.body.modules;
            if (typeof raw === "string") {
                try {
                    modules = JSON.parse(raw);
                } catch {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid modules JSON",
                    });
                }
            } else if (Array.isArray(raw)) {
                modules = raw;
            } else {
                return res.status(400).json({ success: false, message: "modules must be an array or JSON string" });
            }
        }

        const newCourse = new Course({
            title,
            price,
            description,
            instructor,
            image,
            duration,
            modules: Array.isArray(modules) ? modules : [],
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
            message:error.message
        });
    }
};

const updateCourseVideo = async (req, res) => {
    try {

        console.log("REQ FILE:", req.file);
        console.log("REQ BODY:", req.body);

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No video uploaded"
            });
        }
        console.log("FILE PATH:", req.file.path);


        const videoUrl =
            req.file.path ||
            req.file.secure_url ||
            req.file.url ||
            null;

        if (!videoUrl) {
            return res.status(400).json({
                success: false,
                message: "Video upload failed (missing Cloudinary URL)"
            });
        }

        // Ensure we are storing a Cloudinary video URL (not image URL)
        if (typeof videoUrl === "string" && videoUrl.includes("/image/upload/")) {
            return res.status(400).json({
                success: false,
                message: "Uploaded file was treated as an image, not a video"
            });
        }

        const updatedCourse = await Course.findByIdAndUpdate(
            req.params.id,
            {
                video: videoUrl
            },
            {
                new: true,
                runValidators: true
            }
        );
        console.log("COURSE UPDATED");


        if (!updatedCourse) {
            return res.status(404).json({
                success: false,
                message: "Course not found"
            });
        }

        res.status(200).json({
            success: true,
            video: updatedCourse.video,
            data: updatedCourse
        });

    } catch (error) {

        console.error("VIDEO UPLOAD ERROR:", error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const updateCourse = async (req, res) => {
    try {
        let updateData = { ...req.body };
        delete updateData.modules;
        if (req.file) {
            updateData.image = req.file.path;

            // متخليش تحديث الصورة يلمس الفيديو
            delete updateData.video;
        }
        const updatedCourse = await Course.findByIdAndUpdate(
            req.params.id,
            updateData,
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
    deleteCourse,
    updateCourseVideo
};