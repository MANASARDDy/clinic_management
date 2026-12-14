"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.store = void 0;
exports.resetStore = resetStore;
exports.findUser = findUser;
exports.findPatientNamesByIds = findPatientNamesByIds;
exports.findUserByEmail = findUserByEmail;
exports.findUserByDoctorId = findUserByDoctorId;
exports.createUser = createUser;
exports.updateUserPhone = updateUserPhone;
exports.updateUserDoctorId = updateUserDoctorId;
exports.listAppointments = listAppointments;
exports.findAppointment = findAppointment;
exports.createAppointment = createAppointment;
exports.updateAppointment = updateAppointment;
exports.listDoctors = listDoctors;
exports.findDoctor = findDoctor;
exports.findDoctorByName = findDoctorByName;
exports.findDoctorAvailability = findDoctorAvailability;
exports.saveDoctorAvailability = saveDoctorAvailability;
const mongoose_1 = __importDefault(require("mongoose"));
const doctors_1 = require("./fixtures/doctors");
const connection_1 = require("./database/connection");
const schemas_1 = require("./database/schemas");
exports.store = {
    doctors: doctors_1.doctors,
    users: new Map(),
    appointments: new Map(),
    availability: new Map(),
    activeTokens: new Set(),
};
function useMongo() {
    if (!(0, connection_1.isMongoConfigured)())
        return false;
    if (mongoose_1.default.connection.readyState !== 1) {
        throw new Error("MongoDB is configured but not connected.");
    }
    return true;
}
function mapUser(record) {
    return {
        id: record._id,
        name: record.name,
        email: record.email,
        phone: record.phone,
        doctorId: record.doctorId || null,
        passwordHash: record.passwordHash,
        role: record.role,
        status: record.status,
    };
}
function mapDoctor(record) {
    return {
        id: record._id,
        name: record.name,
        specialty: record.specialty,
        qualifications: record.qualifications,
        experience: record.experience,
        rating: record.rating,
        reviews: record.reviews,
        location: record.location,
        fee: record.fee,
        photo: record.photo,
        bio: record.bio,
        availableDays: record.availableDays,
    };
}
function mapAppointment(record) {
    return {
        id: record._id,
        userId: record.userId,
        doctorId: record.doctorId,
        date: record.date,
        time: record.time,
        status: record.status,
        createdAt: new Date(record.createdAt).toISOString(),
    };
}
function resetStore() {
    exports.store.users.clear();
    exports.store.appointments.clear();
    exports.store.availability.clear();
    exports.store.activeTokens.clear();
}
async function findUser(id) {
    if (!useMongo())
        return exports.store.users.get(id);
    const record = await schemas_1.UserModel.findById(id).lean().exec();
    return record ? mapUser(record) : undefined;
}
async function findPatientNamesByIds(userIds) {
    const ids = [...new Set(userIds)];
    if (!ids.length)
        return [];
    if (!useMongo()) {
        const users = [];
        for (const id of ids) {
            const user = exports.store.users.get(id);
            if (user)
                users.push({ id: user.id, name: user.name });
        }
        return users;
    }
    const records = await schemas_1.UserModel.find({ _id: { $in: ids } }).select({ name: 1 }).lean().exec();
    return records.map((record) => ({ id: record._id, name: record.name }));
}
async function findUserByEmail(email) {
    if (!useMongo())
        return [...exports.store.users.values()].find((user) => user.email === email);
    const record = await schemas_1.UserModel.findOne({ email }).lean().exec();
    return record ? mapUser(record) : undefined;
}
async function findUserByDoctorId(doctorId) {
    if (!useMongo())
        return [...exports.store.users.values()].find((user) => user.role === "doctor" && user.doctorId === doctorId);
    const record = await schemas_1.UserModel.findOne({ role: "doctor", doctorId }).lean().exec();
    return record ? mapUser(record) : undefined;
}
async function createUser(user) {
    if (!useMongo()) {
        exports.store.users.set(user.id, user);
        return;
    }
    await schemas_1.UserModel.create({
        _id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        ...(user.doctorId ? { doctorId: user.doctorId } : {}),
        passwordHash: user.passwordHash,
        role: user.role,
        status: user.status,
    });
}
async function updateUserPhone(id, phone) {
    if (!useMongo()) {
        const user = exports.store.users.get(id);
        if (user)
            user.phone = phone;
        return;
    }
    await schemas_1.UserModel.updateOne({ _id: id, phone: null }, { $set: { phone } }).exec();
}
async function updateUserDoctorId(id, doctorId) {
    if (!useMongo()) {
        const user = exports.store.users.get(id);
        if (user && user.role === "doctor")
            user.doctorId = doctorId;
        return;
    }
    await schemas_1.UserModel.updateOne({ _id: id, role: "doctor" }, { $set: { doctorId } }).exec();
}
async function listAppointments() {
    if (!useMongo())
        return [...exports.store.appointments.values()];
    const records = await schemas_1.AppointmentModel.find().lean().exec();
    return records.map(mapAppointment);
}
async function findAppointment(id) {
    if (!useMongo())
        return exports.store.appointments.get(id);
    const record = await schemas_1.AppointmentModel.findById(id).lean().exec();
    return record ? mapAppointment(record) : undefined;
}
async function createAppointment(appointment) {
    if (!useMongo()) {
        exports.store.appointments.set(appointment.id, appointment);
        return;
    }
    await schemas_1.AppointmentModel.create({
        _id: appointment.id,
        userId: appointment.userId,
        doctorId: appointment.doctorId,
        date: appointment.date,
        time: appointment.time,
        status: appointment.status,
        createdAt: new Date(appointment.createdAt),
    });
}
async function updateAppointment(appointment) {
    if (!useMongo()) {
        const existing = exports.store.appointments.get(appointment.id);
        if (!existing || existing.status !== "confirmed")
            return false;
        exports.store.appointments.set(appointment.id, appointment);
        return true;
    }
    const result = await schemas_1.AppointmentModel.updateOne({ _id: appointment.id, userId: appointment.userId, status: "confirmed" }, { $set: { status: appointment.status } }).exec();
    return result.modifiedCount === 1;
}
async function listDoctors() {
    if (!useMongo())
        return exports.store.doctors;
    const records = await schemas_1.DoctorModel.find().sort({ name: 1 }).lean().exec();
    return records.map(mapDoctor);
}
async function findDoctor(id) {
    if (!useMongo())
        return exports.store.doctors.find((doctor) => doctor.id === id);
    const record = await schemas_1.DoctorModel.findById(id).lean().exec();
    return record ? mapDoctor(record) : undefined;
}
function normalizeDoctorName(name) {
    return name.trim().replace(/^dr\.?\s*/i, "").replace(/\s+/g, " ").toLowerCase();
}
async function findDoctorByName(name) {
    const normalizedName = normalizeDoctorName(name);
    return (await listDoctors()).find((doctor) => normalizeDoctorName(doctor.name) === normalizedName);
}
function availabilityKey(doctorId, date) {
    return `${doctorId}:${date}`;
}
function mapAvailability(record) {
    return {
        doctorId: record.doctorId,
        date: record.date,
        status: record.status,
        breaks: record.breaks || [],
    };
}
async function findDoctorAvailability(doctorId, date) {
    if (!useMongo()) {
        return exports.store.availability.get(availabilityKey(doctorId, date)) || {
            doctorId,
            date,
            status: "available",
            breaks: [],
        };
    }
    const record = await schemas_1.DoctorAvailabilityModel.findOne({ doctorId, date }).lean().exec();
    return record ? mapAvailability(record) : { doctorId, date, status: "available", breaks: [] };
}
async function saveDoctorAvailability(availability) {
    if (!useMongo()) {
        exports.store.availability.set(
            availabilityKey(availability.doctorId, availability.date),
            availability,
        );
        return availability;
    }
    const record = await schemas_1.DoctorAvailabilityModel.findOneAndUpdate(
        { doctorId: availability.doctorId, date: availability.date },
        { $set: availability, $setOnInsert: { _id: availabilityKey(availability.doctorId, availability.date) } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean().exec();
    return mapAvailability(record);
}
