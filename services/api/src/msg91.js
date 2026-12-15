"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Msg91OtpRejectedError = exports.Msg91Error = void 0;
exports.sendMsg91Otp = sendMsg91Otp;
exports.resendMsg91Otp = resendMsg91Otp;
exports.verifyMsg91Otp = verifyMsg91Otp;
exports.verifyMsg91AccessToken = verifyMsg91AccessToken;
class Msg91Error extends Error {
    constructor(message, code, providerMessage) {
        super(message);
        this.name = "Msg91Error";
        this.code = code;
        this.providerMessage = providerMessage;
    }
}
exports.Msg91Error = Msg91Error;
class Msg91OtpRejectedError extends Error {
}
exports.Msg91OtpRejectedError = Msg91OtpRejectedError;
function requiredConfig(name) {
    const value = process.env[name];
    if (!value)
        throw new Msg91Error(`MSG91 ${name} is not configured.`);
    return value;
}
async function post(endpoint, body, authkey, otpVerification = false) {
    let response;
    try {
        response = await fetch(`https://control.msg91.com/api/v5/widget/${endpoint}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...(authkey ? { Authkey: authkey } : {}),
            },
            body: JSON.stringify(body),
        });
    }
    catch {
        throw new Msg91Error("Could not reach the MSG91 OTP service.");
    }
    const data = await response.json().catch(() => ({}));
    if (otpVerification && response.ok && data.type === "error") {
        throw new Msg91OtpRejectedError("The OTP is incorrect or has expired.");
    }
    if (!response.ok || data.type === "error") {
        const providerCode = data.code || data.errorCode || data.error_code;
        const code = typeof providerCode === "string" || typeof providerCode === "number"
            ? `, code ${String(providerCode).slice(0, 40)}`
            : "";
        const providerMessage = typeof data.message === "string"
            ? data.message
                .replace(/[\r\n\t]+/g, " ")
                .replace(/\+?\d[\d\s-]{7,}\d/g, "[number]")
                .replace(/\b(tokenAuth|authkey|access-token|otp)\s*[:=]\s*\S+/gi, "$1=[redacted]")
                .slice(0, 120)
            : undefined;
        throw new Msg91Error(
            `The MSG91 OTP service rejected the request (HTTP ${response.status}${code}).`,
            providerCode,
            providerMessage,
        );
    }
    return data;
}
async function sendMsg91Otp(identifier) {
    const data = await post("sendOtp", {
        widgetId: requiredConfig("WIDGET_ID"),
        identifier,
        tokenAuth: requiredConfig("TOKEN_AUTH"),
    });
    const reqId = data.reqId || data.requestId || data.message;
    if (data.type !== "success" || !reqId) {
        throw new Msg91Error("MSG91 did not return an OTP request ID.");
    }
    return reqId;
}
async function resendMsg91Otp(reqId) {
    const data = await post("resendOtp", {
        widgetId: requiredConfig("WIDGET_ID"),
        reqId,
        tokenAuth: requiredConfig("TOKEN_AUTH"),
    });
    if (data.type !== "success") {
        throw new Msg91Error("MSG91 did not resend the OTP.");
    }
    return data.reqId || data.requestId || reqId;
}
async function verifyMsg91Otp(reqId, otp) {
    const data = await post("verifyOtp", {
        widgetId: requiredConfig("WIDGET_ID"),
        reqId,
        otp,
        tokenAuth: requiredConfig("TOKEN_AUTH"),
    }, undefined, true);
    const message = typeof data.message === "string" ? data.message : "";
    const accessToken = data["access-token"] || data.access_token || data.accessToken ||
        data.token || (message.split(".").length === 3 ? message : undefined);
    if (data.type !== "success" || !accessToken) {
        throw new Msg91OtpRejectedError("The OTP is incorrect or has expired.");
    }
    return accessToken;
}
async function verifyMsg91AccessToken(accessToken) {
    const data = await post("verifyAccessToken", { "access-token": accessToken }, requiredConfig("AUTHKEY"));
    const identifier = data.identifier || data.mobile || data.phone || data.message;
    if (data.type !== "success" || !identifier) {
        throw new Msg91Error("MSG91 could not verify the OTP access token.");
    }
    return identifier;
}
