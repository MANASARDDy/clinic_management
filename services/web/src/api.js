import axios from "axios";
const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const TOKEN_KEY = "carely.session";
const http = axios.create({ baseURL: API_BASE });
export const session = {
    getToken: () => localStorage.getItem(TOKEN_KEY),
    setToken: (token) => localStorage.setItem(TOKEN_KEY, token),
    clear: () => localStorage.removeItem(TOKEN_KEY),
};
async function request(path, method = "GET", data) {
    const token = session.getToken();
    try {
        const response = await http.request({
            url: path,
            method,
            data,
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        return response.data;
    }
    catch (error) {
        if (!axios.isAxiosError(error))
            throw error;
        if (error.response?.status === 401 && token)
            session.clear();
        throw new Error(error.response?.data?.error || "Something went wrong. Please try again.");
    }
}
export const api = {
    doctors: (specialty = "", search = "") => {
        const query = new URLSearchParams();
        if (specialty)
            query.set("specialty", specialty);
        if (search)
            query.set("search", search);
        return request(`/doctors${query.size ? `?${query}` : ""}`);
    },
    doctor: (id) => request(`/doctors/${id}`),
    slots: (id, date) => request(`/doctors/${id}/slots?date=${encodeURIComponent(date)}`),
    startSignup: (name, email, password, phone, role = "patient") => request("/auth/signup/start", "POST", { name, email, password, phone, role }),
    startLogin: (email, password, phone, role) => request("/auth/login/start", "POST", { email, password, phone, role }),
    verifyOtp: (challengeId, otp) => request("/auth/otp/verify", "POST", { challengeId, otp }),
    resendOtp: (challengeId) => request("/auth/otp/resend", "POST", { challengeId }),
    logout: () => request("/auth/logout", "POST"),
    me: () => request("/auth/me"),
    appointments: () => request("/appointments"),
    book: (doctorId, date, time) => request("/appointments", "POST", { doctorId, date, time }),
    cancel: (id) => request(`/appointments/${id}`, "DELETE"),
    doctorDashboard: () => request("/dashboard/doctor"),
    doctorAvailability: (date) => request(`/dashboard/doctor/availability?date=${encodeURIComponent(date)}`),
    saveDoctorAvailability: (availability) => request("/dashboard/doctor/availability", "POST", availability),
    receptionistDashboard: () => request("/dashboard/receptionist"),
    receptionistAvailability: (date) => request(`/dashboard/receptionist/availability?date=${encodeURIComponent(date)}`),
};
