import jwt from "jsonwebtoken";
import User from "../../models/users.js";
const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
        return res.status(401).json({ 
            success: false, 
            message: "Not authorized, no token" 
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id).select("-password");
        if (req.user?.suspended) {
            return res.status(403).json({
                success: false,
                message: "Account suspended. Contact support.",
            });
        }
        next();
    } catch (error) {
        res.status(401).json({ 
            success: false, 
            message: "Not authorized, token failed" 
        });
    }
};

export default protect;