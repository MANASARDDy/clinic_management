import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRequire } from "node:module";
import request from "supertest";
const require = createRequire(import.meta.url);

const { createApp } = require("./app.js");
const { createToken } = require("./auth.js");
const { resetStore, store } = require("./store.js");
const app = createApp();

describe("staff appointment patient names", () => {
  let doctorToken;
  let receptionistToken;

  beforeEach(() => {
    vi.stubEnv("MONGODB_URI", "");
    vi.stubEnv("MONGO_URI", "");
    resetStore();

    const patient = {
      id: "patient-1",
      name: "Avery Patient",
      email: "avery@example.com",
      role: "patient",
      status: "approved",
    };
    const doctor = {
      id: "doctor-user-1",
      name: "Dr. Maya Shah",
      email: "maya@example.com",
      doctorId: "dr-maya-shah",
      role: "doctor",
      status: "approved",
    };
    const receptionist = {
      id: "receptionist-user-1",
      name: "Front Desk",
      email: "desk@example.com",
      role: "receptionist",
      status: "approved",
    };

    store.users.set(patient.id, patient);
    store.users.set(doctor.id, doctor);
    store.users.set(receptionist.id, receptionist);
    store.appointments.set("appointment-1", {
      id: "appointment-1",
      userId: patient.id,
      doctorId: doctor.doctorId,
      date: "2030-01-02",
      time: "09:00",
      status: "confirmed",
      createdAt: "2030-01-01T00:00:00.000Z",
    });
    store.availability.set("dr-maya-shah:2030-01-02", {
      doctorId: "dr-maya-shah",
      date: "2030-01-02",
      status: "available",
      breaks: [{ start: "12:00", end: "13:00" }],
    });

    doctorToken = createToken(doctor);
    receptionistToken = createToken(receptionist);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns patient names and doctor schedules for staff appointments", async () => {
    const doctorDashboard = await request(app)
      .get("/api/dashboard/doctor")
      .set("Authorization", `Bearer ${doctorToken}`)
      .expect(200);
    const receptionistDashboard = await request(app)
      .get("/api/dashboard/receptionist")
      .set("Authorization", `Bearer ${receptionistToken}`)
      .expect(200);

    expect(doctorDashboard.body.appointments[0].patientName).toBe("Avery Patient");
    expect(receptionistDashboard.body.appointments[0].patientName).toBe("Avery Patient");
    expect(doctorDashboard.body.appointments[0].doctorSchedule).toEqual({
      doctorId: "dr-maya-shah",
      date: "2030-01-02",
      status: "available",
      breaks: [{ start: "12:00", end: "13:00" }],
    });
    expect(receptionistDashboard.body.appointments[0].doctorSchedule).toEqual({
      doctorId: "dr-maya-shah",
      date: "2030-01-02",
      status: "available",
      breaks: [{ start: "12:00", end: "13:00" }],
    });
  });
});
