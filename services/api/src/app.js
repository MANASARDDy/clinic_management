"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const routes_1 = require("./routes");
function createApp() {
    const app = (0, express_1.default)();
    app.use((0, cors_1.default)({ origin: process.env.WEB_ORIGIN || "http://localhost:5173" }));
    app.use(express_1.default.json({ limit: "16kb" }));
    app.get("/", (_req, res) => res.json({ status: "ok" }));
    app.use("/api", routes_1.router);
    app.use((_req, res) => res.status(404).json({ error: "Route not found." }));
    app.use((error, _req, res, _next) => {
        console.error("Unhandled API error:", error);
        res.status(500).json({ error: "Something went wrong. Please try again." });
    });
    return app;
}
