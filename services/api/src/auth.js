"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createToken = createToken;
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
exports.requireAuth = requireAuth;
exports.requireRole = requireRole;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const store_1 = require("./store");
const jwtSecret = process.env.JWT_SECRET || "local-development-secret-change-me";
const tokenLifetime = "8h";
function createToken(user) {
    const token = jsonwebtoken_1.default.sign({ sub: user.id }, jwtSecret, { expiresIn: tokenLifetime });
    store_1.store.activeTokens.add(token);
    return token;
}
async function hashPassword(password) {
    return bcryptjs_1.default.hash(password, 12);
}
async function verifyPassword(password, hash) {
    return bcryptjs_1.default.compare(password, hash);
}
function requireAuth(req, res, next) {
    void (async () => {
        const header = req.header("authorization");
        const token = header?.startsWith("Bearer ") ? header.slice(7) : "";
        if (!token || !store_1.store.activeTokens.has(token)) {
            res.status(401).json({ error: "Please sign in to continue." });
            return;
        }
        try {
            const payload = jsonwebtoken_1.default.verify(token, jwtSecret);
            if (typeof payload === "string" || typeof payload.sub !== "string") {
                res.status(401).json({ error: "Your session is invalid. Please sign in again." });
                return;
            }
            const user = await (0, store_1.findUser)(payload.sub);
            if (!user) {
                store_1.store.activeTokens.delete(token);
                res.status(401).json({ error: "Your session has expired. Please sign in again." });
                return;
            }
            req.user = {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                status: user.status,
                doctorId: user.doctorId || null,
            };
            req.authToken = token;
            next();
        }
        catch (error) {
            store_1.store.activeTokens.delete(token);
            if (error instanceof jsonwebtoken_1.default.JsonWebTokenError || error instanceof jsonwebtoken_1.default.TokenExpiredError) {
                res.status(401).json({ error: "Your session has expired. Please sign in again." });
                return;
            }
            next(error);
        }
    })().catch(next);
}
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            res.status(403).json({ error: "You do not have permission to access this resource." });
            return;
        }
        next();
    };
}
