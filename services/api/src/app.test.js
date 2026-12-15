
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import request from "supertest";

import { createApp } from "./app";
import { resetOtpChallenges, appointmentTimeIsFuture } from "./routes";
import { resetStore, store } from "./store";

const app = createApp();

const password = "StrongPass123!";
const phone = "+919876543210";

let tokenOne = "";
let tokenTwo = "";

async function signup(name, email, role = "patient") {
    const start = await request(app)
        .post("/api/auth/signup/start")
        .send({
            name,
            email,
            password,
            phone,
            role,
        });

    expect(start.status).toBe(202);
    expect(start.body.expiresInSeconds).toBe(300);

    const response = await request(app)
        .post("/api/auth/otp/verify")
        .send({
            challengeId: start.body.challengeId,
            otp: "123456",
        });

    expect(response.status).toBe(201);

    return response.body.token;
}

beforeEach(async () => {
    let requestNumber = 0;

    vi.stubEnv("AUTHKEY", "test-authkey");
    vi.stubEnv("WIDGET_ID", "test-widget");
    vi.stubEnv("TOKEN_AUTH", "test-token-auth");

    vi.stubGlobal(
        "fetch",
        vi.fn(async (input, init) => {
            const url = String(input);
            const body = JSON.parse(String(init?.body || "{}"));

            if (url.endsWith("/sendOtp")) {
                if (body.identifier !== "919876543210") {
                    return new Response(
                        JSON.stringify({
                            type: "error",
                            message: "Missing identifier",
                        }),
                        { status: 200 }
                    );
                }

                requestNumber++;

                return new Response(
                    JSON.stringify({
                        type: "success",
                        message: `request-${requestNumber}`,
                    }),
                    { status: 200 }
                );
            }

            if (url.endsWith("/resendOtp")) {
                if (!body.reqId || !body.widgetId || !body.tokenAuth) {
                    return new Response(
                        JSON.stringify({
                            type: "error",
                            message: "Missing resend fields",
                        }),
                        { status: 200 }
                    );
                }

                return new Response(
                    JSON.stringify({
                        type: "success",
                        reqId: body.reqId,
                    }),
                    { status: 200 }
                );
            }

            if (url.endsWith("/verifyOtp")) {
                if (
                    !body.widgetId ||
                    !body.tokenAuth ||
                    body.identifier !== undefined
                ) {
                    return new Response(
                        JSON.stringify({
                            type: "error",
                            message: "Missing identifier",
                        }),
                        { status: 200 }
                    );
                }

                return new Response(
                    JSON.stringify(
                        body.otp === "123456"
                            ? {
                                  type: "success",
                                  "access-token": "test-access-token",
                              }
                            : {
                                  type: "error",
                                  message: "Invalid OTP",
                              }
                    ),
                    { status: 200 }
                );
            }

            if (url.endsWith("/verifyAccessToken")) {
                return new Response(
                    JSON.stringify({
                        type: "success",
                        message: "919876543210",
                    }),
                    { status: 200 }
                );
            }

            return new Response("Not found", { status: 404 });
        })
    );

    resetOtpChallenges();
    resetStore();

    tokenOne = await signup("Alex Patient", "alex@example.com");
    tokenTwo = await signup("Sam Patient", "sam@example.com");
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe("health checks", () => {
    it("returns a healthy response at the API root", async () => {
        await request(app)
            .get("/")
            .expect(200, { status: "ok" });
    });
});

describe("authentication and authorization", () => {
    it("resends OTP for the existing challenge", async () => {
        const start = await request(app)
            .post("/api/auth/login/start")
            .send({
                email: "alex@example.com",
                password,
                phone,
                role: "patient",
            })
            .expect(202);

        const resend = await request(app)
            .post("/api/auth/otp/resend")
            .send({
                challengeId: start.body.challengeId,
            })
            .expect(200);

        expect(resend.body.challengeId).toBe(start.body.challengeId);
        expect(resend.body.expiresInSeconds).toBe(300);
    });

    it("requires phone OTP for every role and blocks cross-role dashboards", async () => {
        const doctorToken = await signup(
            "Dr. James Wilson",
            "doctor@example.com",
            "doctor"
        );

        const receptionistToken = await signup(
            "Desk Staff",
            "reception@example.com",
            "receptionist"
        );

        const doctorStart = await request(app)
            .post("/api/auth/login/start")
            .send({
                email: "doctor@example.com",
                password,
                phone,
                role: "doctor",
            })
            .expect(202);

        const doctorLogin = await request(app)
            .post("/api/auth/otp/verify")
            .send({
                challengeId: doctorStart.body.challengeId,
                otp: "123456",
            })
            .expect(200);

        const receptionistStart = await request(app)
            .post("/api/auth/login/start")
            .send({
                email: "reception@example.com",
                password,
                phone,
                role: "receptionist",
            })
            .expect(202);

        const receptionistLogin = await request(app)
            .post("/api/auth/otp/verify")
            .send({
                challengeId: receptionistStart.body.challengeId,
                otp: "123456",
            })
            .expect(200);

        await request(app)
            .get("/api/dashboard/receptionist")
            .set("Authorization", `Bearer ${tokenOne}`)
            .expect(403);

        await request(app)
            .get("/api/dashboard/doctor")
            .set("Authorization", `Bearer ${receptionistToken}`)
            .expect(403);

        await request(app)
            .get("/api/dashboard/doctor")
            .set("Authorization", `Bearer ${doctorToken}`)
            .expect(200);

        expect(doctorLogin.body.token).toBeTypeOf("string");
        expect(receptionistLogin.body.token).toBeTypeOf("string");
    }, 20000);

    it("rejects incorrect OTPs and expired challenge IDs", async () => {
        const start = await request(app)
            .post("/api/auth/login/start")
            .send({
                email: "alex@example.com",
                password,
                phone,
                role: "patient",
            })
            .expect(202);

        await request(app)
            .post("/api/auth/otp/verify")
            .send({
                challengeId: start.body.challengeId,
                otp: "000000",
            })
            .expect(400);

        await request(app)
            .post("/api/auth/otp/verify")
            .send({
                challengeId: "00000000-0000-4000-8000-000000000000",
                otp: "123456",
            })
            .expect(410);

        const expiring = await request(app)
            .post("/api/auth/login/start")
            .send({
                email: "alex@example.com",
                password,
                phone,
                role: "patient",
            })
            .expect(202);

        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(Date.now() + 5 * 60 * 1000 + 1);

        try {
            await request(app)
                .post("/api/auth/otp/verify")
                .send({
                    challengeId: expiring.body.challengeId,
                    otp: "123456",
                })
                .expect(410);
        } finally {
            vi.useRealTimers();
        }
    });

    it("hashes passwords, signs in, and revokes a session on logout", async () => {
        const challenge = await request(app)
            .post("/api/auth/login/start")
            .send({
                email: "alex@example.com",
                password,
                phone,
                role: "patient",
            })
            .expect(202);

        const login = await request(app)
            .post("/api/auth/otp/verify")
            .send({
                challengeId: challenge.body.challengeId,
                otp: "123456",
            })
            .expect(200);

        expect(login.body.user.email).toBe("alex@example.com");

        const rawPassword = [
            ...store.users.values(),
        ][0].passwordHash;

        expect(rawPassword).not.toBe(password);

        await request(app)
            .post("/api/auth/logout")
            .set("Authorization", `Bearer ${login.body.token}`)
            .expect(204);

        await request(app)
            .get("/api/auth/me")
            .set("Authorization", `Bearer ${login.body.token}`)
            .expect(401);
    });

    it("rejects invalid credentials and protects appointment routes", async () => {
        await request(app)
            .post("/api/auth/login/start")
            .send({
                email: "alex@example.com",
                password: "wrongpass",
                phone,
                role: "patient",
            })
            .expect(401);

        await request(app)
            .get("/api/appointments")
            .expect(401);

        await request(app)
            .get("/api/auth/me")
            .set("Authorization", "Bearer invalid")
            .expect(401);
    });
});

describe("doctor directory", () => {
    it("lists doctors, filters by specialty, and returns a doctor profile", async () => {
        const allDoctors = await request(app)
            .get("/api/doctors")
            .expect(200);

        expect(allDoctors.body.doctors).toHaveLength(6);

        const cardiologists = await request(app)
            .get("/api/doctors?specialty=Cardiology")
            .expect(200);

        expect(cardiologists.body.doctors).toHaveLength(1);

        expect(cardiologists.body.doctors[0].id).toBe(
            "dr-james-wilson"
        );

        const profile = await request(app)
            .get("/api/doctors/dr-james-wilson")
            .expect(200);

        expect(profile.body.doctor.name).toBe(
            "Dr. James Wilson"
        );
    });
});

describe("appointment ownership, validation, and conflicts", () => {
    const futureDate = () => {
        const date = new Date();

        date.setUTCDate(date.getUTCDate() + 2);

        return date.toISOString().slice(0, 10);
    };

    it("allows only the owner to cancel an appointment", async () => {
        const created = await request(app)
            .post("/api/appointments")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                doctorId: "dr-maya-shah",
                date: futureDate(),
                time: "09:00",
            })
            .expect(201);

        await request(app)
            .delete(`/api/appointments/${created.body.appointment.id}`)
            .set("Authorization", `Bearer ${tokenTwo}`)
            .expect(404);

        await request(app)
            .delete(`/api/appointments/${created.body.appointment.id}`)
            .set("Authorization", `Bearer ${tokenOne}`)
            .expect(200);
    });

    it("validates booking date/time and rejects duplicate bookings", async () => {
        await request(app)
            .post("/api/appointments")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send({
                doctorId: "dr-maya-shah",
                date: "not-a-date",
                time: "25:90",
            })
            .expect(400);

        const booking = {
            doctorId: "dr-maya-shah",
            date: futureDate(),
            time: "09:30",
        };

        await request(app)
            .post("/api/appointments")
            .set("Authorization", `Bearer ${tokenOne}`)
            .send(booking)
            .expect(201);

        await request(app)
            .post("/api/appointments")
            .set("Authorization", `Bearer ${tokenTwo}`)
            .send(booking)
            .expect(409);

        const ownAppointments = await request(app)
            .get("/api/appointments")
            .set("Authorization", `Bearer ${tokenOne}`);

        const otherAppointments = await request(app)
            .get("/api/appointments")
            .set("Authorization", `Bearer ${tokenTwo}`);

        expect(ownAppointments.body.appointments).toHaveLength(1);

        expect(ownAppointments.body.appointments[0].date).toBe(
            booking.date
        );

        expect(otherAppointments.body.appointments).toHaveLength(0);
    });

    it("rejects appointment times that have already passed today", () => {
        const now = new Date("2030-04-12T12:00:00.000Z");

        expect(
            appointmentTimeIsFuture("2030-04-12", "09:00", now)
        ).toBe(false);

        expect(
            appointmentTimeIsFuture("2030-04-12", "13:00", now)
        ).toBe(true);

        expect(
            appointmentTimeIsFuture("2030-04-13", "09:00", now)
        ).toBe(true);
    });
});
