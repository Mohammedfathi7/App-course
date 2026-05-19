import express from "express";
import { getAllCourses, getCourseById, createCourse, updateCourse, deleteCourse } from "../controlar/controlar.js";
import { getAllUsers, getUserById, createUser, updateUser, deleteUser } from "../controlar/userControlar.js";
import { get } from "node:http";

const router = express.Router();

router.get("/courses",getAllCourses);
router.get("/courses/:id",getCourseById);
router.post("/courses",createCourse);
router.put("/courses/:id",updateCourse);
router.delete("/courses/:id",deleteCourse);
router.get("/users",getAllUsers);
router.get("/users/:id",getUserById);
router.post("/users",createUser);
router.put("/users/:id",updateUser);
router.delete("/users/:id", deleteUser);

export default router;
