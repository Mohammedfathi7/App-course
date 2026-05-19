import express from "express";
import { enrollCourse,getMyEnrollments,getCourseVideo } from "../controlar/enrollconrolar.js";
import { getAllCourses, getCourseById, createCourse, updateCourse, deleteCourse,updateCourseVideo } from "../controlar/controlar.js";
import { getAllUsers, getUserById, createUser, updateUser, deleteUser ,register,login,getCurrentUser,addPoints, suspendUser} from "../controlar/userControlar.js";
import protect from "../controlar/MiddleWare/protect.js";
import optionalProtect from "../controlar/MiddleWare/optionalProtect.js";
import { authorizeRoles } from "../controlar/MiddleWare/role.js";
import upload from "../controlar/MiddleWare/upload.js";
import { addReview } from "../controlar/reviewcontrolar.js";
import { getDashboardStats,getAuditLogs } from "../controlar/admincontrolar.js";
import {
    getAdminAnalyticsSummary,
    getMonthlyEnrollments,
    getUserGrowth,
    getTopCourses,
    getRecentEnrollments,
    getRecentPayments,
    getAdminPayments,
} from "../controlar/adminAnalyticsControlar.js";
import videoUpload from "../controlar/MiddleWare/UploadVideo.js";
import { createCheckoutSession, verifyCheckoutSession } from "../controlar/PaymentController.js";
import { addModule, addLesson, updateLesson, deleteLesson, reorderLessons } from "../controlar/courseModuleControlar.js";
import { getCourseProgress, postLessonProgress, postLastLesson } from "../controlar/progressControlar.js";
import { getUploadSignature } from "../controlar/uploadSignatureControlar.js";
const router = express.Router();
/**
 * @swagger
 * /courses:
 *   get:
 *     summary: Get all courses
 *     tags: [Courses]
 *     responses:
 *       200:
 *         description: List of all courses
 */
router.get("/courses",getAllCourses);
/**
 * @swagger
 * /courses/{id}:
 *   get:
 *     summary: Get course by ID
 *     tags: [Courses]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the course to retrieve
 *     responses:
 *       200:
 *         description: The requested course
 *       404:
 *         description: Course not found
 */

router.get("/courses/:id", optionalProtect, getCourseById);

router.get(
    "/courses/:id/progress",
    protect,
    authorizeRoles("student"),
    getCourseProgress
);
router.post(
    "/courses/:id/progress/lesson/:lessonId",
    protect,
    authorizeRoles("student"),
    postLessonProgress
);
router.post(
    "/courses/:id/progress/last-lesson",
    protect,
    authorizeRoles("student"),
    postLastLesson
);

router.post("/courses/:id/modules", protect, authorizeRoles("admin"), addModule);
router.post(
    "/courses/:id/modules/:moduleId/lessons",
    protect,
    authorizeRoles("admin"),
    addLesson
);
router.put(
    "/courses/:id/modules/:moduleId/lessons/:lessonId",
    protect,
    authorizeRoles("admin"),
    updateLesson
);
router.delete(
    "/courses/:id/modules/:moduleId/lessons/:lessonId",
    protect,
    authorizeRoles("admin"),
    deleteLesson
);
router.put(
    "/courses/:id/modules/:moduleId/reorder-lessons",
    protect,
    authorizeRoles("admin"),
    reorderLessons
);

router.post("/uploads/signature", protect, authorizeRoles("admin"), getUploadSignature);


/** 
* @swagger
* /courses:
*   post:
*     summary: Create a new course
*     tags: [Courses]
*     requestBody:
*       required: true
*       content:
*         application/json:
*           schema:
*             $ref: '#/components/schemas/Course'
*     responses:
*       201:
*         description: The created course
*       400:
*         description: Bad request
*/

router.post("/courses",protect,upload.single("image"),authorizeRoles("admin"),createCourse);

/**
 * @swagger
 * /courses/{id}:
 *   put:
 *     summary: Update a course
 *     tags: [Courses]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the course to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Course'
 *     responses:
 *       200:
 *         description: The updated course
 *       404:
 *         description: Course not found
 */
router.put("/courses/:id",protect,authorizeRoles("admin"),upload.single("image"),updateCourse);

/**
 * @swagger
 * /courses/{id}/video:
 *   put:
 *     summary: Update course video
 *     tags: [Courses]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the course to update
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               video:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Course video updated successfully
 *       404:
 *         description: Course not found
 *       400:
 *         description: Invalid video file
 *       500:
 *         description: Server error
 */
router.put("/courses/:id/video", protect, authorizeRoles("admin"), videoUpload.single("video"), updateCourseVideo);
/**
 * @swagger
 * /courses/{id}:
 *   delete:
 *     summary: Delete a course
 *     tags: [Courses]
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the course to delete
 *     responses:
 *       200:
 *         description: Course deleted successfully
 *       404:
 *         description: Course not found
 */
router.delete("/courses/:id",protect,authorizeRoles("admin"),deleteCourse);

/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get all users
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: List of all users
 */

router.get("/users", protect, authorizeRoles("admin"), getAllUsers);
/**
 * @swagger
 * /users/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Users]
 *     responses:
 *       200:
 *         description: The current user profile
 */
router.get("/users/me", protect, getCurrentUser);
/**
 * @swagger
 * /courses/{id}/enroll:
 *   post:
 *     summary: Enroll student in a course
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Course ID
 *     responses:
 *       201:
 *         description: Successfully enrolled
 *       400:
 *         description: Already enrolled or insufficient points
 *       403:
 *         description: Only students can enroll
 *       404:
 *         description: Course not found
 */

router.post("/courses/:id/enroll", protect, authorizeRoles("student"), enrollCourse);

/**
 * @swagger
 * /my-enrollments:
 *   get:
 *     summary: Get current student's enrollments
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of enrolled courses
 *       401:
 *         description: Unauthorized
 */
router.get("/my-enrollments", protect, authorizeRoles("student"), getMyEnrollments);

/**
 * @swagger
 * /courses/{id}/video:
 *   get:
 *     summary: Get course video
 *     tags: [Courses]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Course ID
 *     responses:
 *       200:
 *         description: Course video found
 *       404:
 *         description: Course video not found
 */
router.get("/courses/:id/video", protect, authorizeRoles("student"), getCourseVideo);

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Get user by ID
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User found
 *       404:
 *         description: User not found
 */
router.get("/users/:id", protect, authorizeRoles("admin"), getUserById);
/**
 * @swagger
 * /users:
 *   post:
 *     summary: Create a new user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               phone:
 *                 type: string
 *               role:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
 */
router.post("/users", protect, authorizeRoles("admin"), createUser);

/**
 * @swagger
 * /users/{id}:
 *   put:
 *     summary: Update user by ID
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: User updated successfully
 *       404:
 *         description: User not found
 */
router.put("/users/:id", protect, authorizeRoles("admin"), updateUser);

/**
 * @swagger
 * /users/{id}:
 *   delete:
 *     summary: Delete user by ID
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User deleted successfully
 *       404:
 *         description: User not found
 */
router.delete("/users/:id", protect, authorizeRoles("admin"), deleteUser);

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *               - phone
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               phone:
 *                 type: string
 *               role:
 *                 type: string
 *                 example: student
 *     responses:
 *       201:
 *         description: User registered successfully
 */
router.post("/auth/register", register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 */
router.post("/auth/login", login);

/**
 * @swagger
 * /admin/add-points:
 *   post:
 *     summary: Add points to a student
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               userId:
 *                 type: string
 *               points:
 *                 type: number
 *     responses:
 *       200:
 *         description: Points added successfully
 *       403:
 *         description: Admin only
 */
router.post("/admin/add-points",protect,authorizeRoles("admin"),addPoints);

/**
 * @swagger
 * /courses/{id}/reviews:
 *   post:
 *     summary: Add review to a course
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Course ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rating:
 *                 type: number
 *               comment:
 *                 type: string
 *     responses:
 *       201:
 *         description: Review added successfully
 *       400:
 *         description: Invalid review or duplicate review
 *       403:
 *         description: Must enroll first
 */
router.post("/courses/:id/reviews", protect, authorizeRoles("student"), addReview);

/**
 * @swagger
 * /admin/stats:
 *   get:
 *     summary: Get dashboard statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard stats retrieved successfully
 *       403:
 *         description: Admin only
 */
router.get("/admin/stats", protect, authorizeRoles("admin"), getDashboardStats);
/**
 * @swagger
 * /admin/logs:
 *   get:
 *     summary: Get all audit logs
 *     tags: [Admin]
 *     
 *     security:
 *       - bearerAuth: []
 * 
 *     responses:
 *       200:
 *         description: List of all audit logs
 * 
 *       401:
 *         description: Unauthorized
 * 
 *       403:
 *         description: Admin access required
 */
router.get("/admin/logs",protect,authorizeRoles("admin"),getAuditLogs);

router.get("/admin/analytics/summary", protect, authorizeRoles("admin"), getAdminAnalyticsSummary);
router.get("/admin/analytics/monthly-enrollments", protect, authorizeRoles("admin"), getMonthlyEnrollments);
router.get("/admin/analytics/user-growth", protect, authorizeRoles("admin"), getUserGrowth);
router.get("/admin/analytics/top-courses", protect, authorizeRoles("admin"), getTopCourses);
router.get("/admin/enrollments/recent", protect, authorizeRoles("admin"), getRecentEnrollments);
router.get("/admin/payments/recent", protect, authorizeRoles("admin"), getRecentPayments);
router.get("/admin/payments", protect, authorizeRoles("admin"), getAdminPayments);
router.patch("/admin/users/:id/suspend", protect, authorizeRoles("admin"), suspendUser);
/**
 * @swagger
 * /create-checkout-session:
 *   post:
 *     summary: Create a checkout session
 *     tags: [Payments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               packageType:
 *                 type: string
 *                 enum: ["basic", "pro", "ultimate"]
 *     responses:
 *       200:
 *         description: Checkout session created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 url:
 *                   type: string
 *                   description: Stripe Checkout URL to redirect the browser to
 *       400:
 *         description: Invalid package type
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Student role required
 *       500:
 *         description: Stripe or server error
 */
router.post("/create-checkout-session", protect,authorizeRoles("student"), createCheckoutSession);
router.post("/payments/verify-session", protect, authorizeRoles("student"), verifyCheckoutSession);


console.log("ROUTER FILE RUNNING");
export default router;
