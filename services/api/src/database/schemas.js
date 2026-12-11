"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DoctorAvailabilityModel = exports.AppointmentModel = exports.DoctorModel = exports.UserModel = void 0;
const mongoose_1 = require("mongoose");
const userSchema = new mongoose_1.Schema({
    _id: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, default: null },
    doctorId: { type: String },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["patient", "doctor", "receptionist"], required: true },
    status: { type: String, enum: ["approved"], default: "approved", required: true },
}, { versionKey: false });
userSchema.index({ doctorId: 1 }, { unique: true, partialFilterExpression: { doctorId: { $type: "string" } } });
const doctorSchema = new mongoose_1.Schema({
    _id: { type: String, required: true },
    name: { type: String, required: true },
    specialty: { type: String, required: true },
    qualifications: { type: String, required: true },
    experience: { type: Number, required: true },
    rating: { type: Number, required: true },
    reviews: { type: Number, required: true },
    location: { type: String, required: true },
    fee: { type: Number, required: true },
    photo: { type: String, required: true },
    bio: { type: String, required: true },
    availableDays: { type: String, required: true },
}, { versionKey: false });
const appointmentSchema = new mongoose_1.Schema({
    _id: { type: String, required: true },
    userId: { type: String, required: true },
    doctorId: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    status: { type: String, enum: ["confirmed", "cancelled"], required: true },
    createdAt: { type: Date, required: true },
}, { versionKey: false });
appointmentSchema.index({ doctorId: 1, date: 1, time: 1 }, { unique: true, partialFilterExpression: { status: "confirmed" } });
const breakSchema = new mongoose_1.Schema({
    start: { type: String, required: true },
    end: { type: String, required: true },
}, { _id: false });
const doctorAvailabilitySchema = new mongoose_1.Schema({
    _id: { type: String, required: true },
    doctorId: { type: String, required: true },
    date: { type: String, required: true },
    status: { type: String, enum: ["available", "leave"], required: true },
    breaks: { type: [breakSchema], default: [] },
}, { versionKey: false });
doctorAvailabilitySchema.index({ doctorId: 1, date: 1 }, { unique: true });
exports.UserModel = (0, mongoose_1.model)("HospitalUser", userSchema, "users");
exports.DoctorModel = (0, mongoose_1.model)("HospitalDoctor", doctorSchema, "doctors");
exports.AppointmentModel = (0, mongoose_1.model)("HospitalAppointment", appointmentSchema, "appointments");
exports.DoctorAvailabilityModel = (0, mongoose_1.model)("DoctorAvailability", doctorAvailabilitySchema, "doctor_availability");
