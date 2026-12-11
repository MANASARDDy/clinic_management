"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const node_path_1 = require("node:path");
const dotenv_1 = require("dotenv");
let closeDatabase = async () => { };
async function start() {
    (0, dotenv_1.config)({ path: (0, node_path_1.resolve)(__dirname, "../../../.env") });
    if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET must be configured in production.");
    }
    if (process.env.NODE_ENV === "production" && !process.env.MONGODB_URI && !process.env.MONGO_URI) {
        throw new Error("MONGODB_URI or MONGO_URI must be configured in production.");
    }
    const [{ closeDatabase: closeMongo, initializeDatabase, isMongoConfigured }, { createApp }] = await Promise.all([
        Promise.resolve().then(() => __importStar(require("./database/connection.js"))),
        Promise.resolve().then(() => __importStar(require("./app.js"))),
    ]);
    const port = Number(process.env.PORT || 4000);
    closeDatabase = closeMongo;
    await initializeDatabase();
    createApp().listen(port, () => {
        console.log(`Doctor booking API listening at http://localhost:${port}`);
        console.log(isMongoConfigured() ? "Using MongoDB storage." : "Using in-memory storage.");
    });
}
start().catch(async (error) => {
    console.error("Failed to start the Doctor booking API:", error);
    await closeDatabase();
    process.exitCode = 1;
});
