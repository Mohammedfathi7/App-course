import cloudinary from "../config/cloudinary.js";

const ALLOWED_FOLDERS = ["courses-videos", "courses-lessons", "lesson-videos"];

/**
 * Returns params for direct browser upload to Cloudinary (video resource).
 * POST body: { folder?: string } — folder must be in allowlist.
 */
const getUploadSignature = async (req, res) => {
    try {
        const rawFolder =
            typeof req.body?.folder === "string" && req.body.folder.trim()
                ? req.body.folder.trim()
                : "courses-videos";
        if (!ALLOWED_FOLDERS.includes(rawFolder)) {
            return res.status(400).json({
                success: false,
                message: `Invalid folder. Allowed: ${ALLOWED_FOLDERS.join(", ")}`,
            });
        }

        const timestamp = Math.round(Date.now() / 1000);
        const paramsToSign = {
            timestamp,
            folder: rawFolder,
            resource_type: "video",
        };

        const signature = cloudinary.utils.api_sign_request(
            paramsToSign,
            process.env.API_SECRET
        );

        return res.json({
            success: true,
            cloudName: process.env.CLOUD_NAME,
            apiKey: process.env.API_KEY,
            timestamp,
            signature,
            folder: rawFolder,
            resourceType: "video",
            uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUD_NAME}/video/upload`,
        });
    } catch (e) {
        console.error(e);
        return res.status(500).json({ success: false, message: "Could not create upload signature" });
    }
};

export { getUploadSignature };
