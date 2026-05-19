import Review from "../models/review.js";
import Course from "../models/Course.js";
import Enrollment from "../models/enrollment.js";



const addReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const courseId = req.params.id;
        if (rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5"
            })};
        


        const enrolled = await Enrollment.findOne({
            student: req.user.id,
            course: courseId
        });

        if (!enrolled) {
            return res.status(403).json({
                success: false,
                message: "You must enroll first"
            });
        }

        const review = await Review.create({
            student: req.user.id,
            course: courseId,
            rating,
            comment
        });

        
        const stats = await Review.aggregate([
            { $match: { course: review.course } },
            {
                $group: {
                    _id: "$course",
                    avgRating: { $avg: "$rating" },
                    count: { $sum: 1 }
                }
            }
        ]);

        await Course.findByIdAndUpdate(courseId, {
            averageRating: stats[0].avgRating,
            numReviews: stats[0].count
        });

        res.status(201).json({
            success: true,
            review
        });

    } catch (error) {

        
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "You already reviewed this course"
            });
        }

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};


export { addReview };