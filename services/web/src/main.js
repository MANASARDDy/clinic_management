import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import App from "./App";
import { DoctorDashboard, ProtectedRoute, ReceptionistDashboard, RoleAuth, RoleSelect, } from "./RolePages.jsx";
import "./styles.css";
ReactDOM.createRoot(document.getElementById("root")).render(_jsx(React.StrictMode, { children: _jsx(BrowserRouter, { children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(App, {}) }), _jsx(Route, { path: "/role-select", element: _jsx(RoleSelect, {}) }), _jsx(Route, { path: "/login/:role", element: _jsx(RoleAuth, {}) }), _jsx(Route, { path: "/signup/:role", element: _jsx(RoleAuth, {}) }), _jsx(Route, { path: "/doctor/dashboard", element: _jsx(ProtectedRoute, { role: "doctor", children: _jsx(DoctorDashboard, {}) }) }), _jsx(Route, { path: "/receptionist/dashboard", element: _jsx(ProtectedRoute, { role: "receptionist", children: _jsx(ReceptionistDashboard, {}) }) }), _jsx(Route, { path: "/patient/dashboard", element: _jsx(ProtectedRoute, { role: "patient", children: _jsx(Navigate, { to: "/", replace: true }) }) }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/", replace: true }) })] }) }) }));
