import jwt from "jsonwebtoken";
import User from "../../models/users.js";

/**
 * Attaches `req.user` when a valid Bearer token is present; otherwise continues without user.
 * Used for public endpoints that optionally expose more data (e.g. enrolled viewers).
 */
const optionalProtect = async (req, res, next) => {
    req.user = null;
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
        return next();
    }
    const token = header.split(" ")[1];
    if (!token) return next();
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id).select("-password");
    } catch {
        req.user = null;
    }
    next();
};

export default optionalProtect;
