"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isMongoConfigured = isMongoConfigured;
exports.initializeDatabase = initializeDatabase;
exports.closeDatabase = closeDatabase;
const mongoose_1 = __importDefault(require("mongoose"));
const doctors_1 = require("../fixtures/doctors");
const schemas_1 = require("./schemas");
function mongoUri() {
    return process.env.MONGODB_URI || process.env.MONGO_URI;
}
function isMongoConfigured() {
    return Boolean(mongoUri());
}
async function initializeDatabase() {
    const uri = mongoUri();
    if (!uri)
        return;
    await mongoose_1.default.connect(uri);
    await Promise.all([
        schemas_1.UserModel.createIndexes(),
        schemas_1.DoctorModel.createIndexes(),
        schemas_1.AppointmentModel.createIndexes(),
        schemas_1.DoctorAvailabilityModel.createIndexes(),
    ]);
    await schemas_1.DoctorModel.bulkWrite(doctors_1.doctors.map((doctor) => ({
        updateOne: {
            filter: { _id: doctor.id },
            update: {
                $set: {
                    name: doctor.name,
                    specialty: doctor.specialty,
                    qualifications: doctor.qualifications,
                    experience: doctor.experience,
                    rating: doctor.rating,
                    reviews: doctor.reviews,
                    location: doctor.location,
                    fee: doctor.fee,
                    photo: doctor.photo,
                    bio: doctor.bio,
                    availableDays: doctor.availableDays,
                },
            },
            upsert: true,
        },
    })));
}
async function closeDatabase() {
    if (mongoose_1.default.connection.readyState !== 0)
        await mongoose_1.default.disconnect();
}
