import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../../config/cloudinary.js";

const storage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => {
        return {
            folder: "courses-videos",
            resource_type: "video"
        };
    }
});

const videoUpload = multer({
    storage,
    limits: {
        fileSize: 100 * 1024 * 1024
    }
});

export default videoUpload;