'use client';

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Eye, EyeOff } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function CohortAuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({
    name: "",
    email: "",
    mobile: "",
    organizationName: "",
    designation: "",
    address: "",
    password: "",
  });

  // Agar user pehle se logged in hai toh seedha dashboard bhej do
  useEffect(() => {
    const token = localStorage.getItem("cohort_token");
    if (token) {
      router.replace("/cohort-dashboard");
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/fta/cohort/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginData),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message || "Invalid credentials.");
        setLoading(false);
        return;
      }

      localStorage.setItem("cohort_token", data.token);
      localStorage.setItem("cohort_user", JSON.stringify(data.participant));
      router.push("/cohort-dashboard");
    } catch {
      setError("Server error. Please try again.");
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/fta/cohort/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registerData),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message || "Registration failed.");
        setLoading(false);
        return;
      }

      localStorage.setItem("cohort_token", data.token);
      localStorage.setItem("cohort_user", JSON.stringify(data.participant));
      router.push("/cohort/dashboard");
    } catch {
      setError("Server error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* LEFT BRAND PANEL (Blue Theme) */}
      <div className="relative flex flex-col justify-between bg-gradient-to-br from-[#051329] via-[#003366] to-[#004B87] p-8 sm:p-12 lg:p-16 text-white">
        <div>
          <Link
            href="/home"
            className="inline-flex items-center gap-2 text-sm font-medium text-white/80 hover:text-white transition-colors no-underline"
          >
            <ArrowLeft size={16} /> Back to Portal
          </Link>
        </div>

        <div className="my-12 lg:my-0 max-w-md">
          <span className="inline-block rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-white/90 mb-5">
            Government of Madhya Pradesh · MPIDC
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight leading-tight text-white">
            MP FTA Accelerator
          </h1>
          <p className="mt-4 text-base sm:text-lg text-white/80 leading-relaxed font-light">
            Cohort 1 participant dashboard: session recordings, documents and help desk in one place.
          </p>
        </div>

        <div className="text-xs text-white/60">
          © {new Date().getFullYear()} MP Industrial Development Corporation (MPIDC)
        </div>
      </div>

      {/* RIGHT FORM PANEL */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:p-16 bg-white">
        <div className="w-full max-w-[440px]">
          {/* Mode Switcher */}
          <div className="flex rounded-xl bg-slate-100 p-1 mb-8">
            <button
              type="button"
              onClick={() => { setMode("login"); setError(""); }}
              className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition-all ${
                mode === "login"
                  ? "bg-[#004B87] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => { setMode("register"); setError(""); }}
              className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition-all ${
                mode === "register"
                  ? "bg-[#004B87] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold text-[#051329]">Log in</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Sign in with your registered Cohort 1 credentials.
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Registered email
                </label>
                <input
                  type="email"
                  required
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  placeholder="name@company.com"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={loginData.password}
                    onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#004B87] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#051329] transition-colors disabled:opacity-60"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : "Log in"}
              </button>

              <div className="flex items-center justify-between text-sm pt-1">
                <Link href="/contact" className="text-[#004B87] underline hover:text-[#051329]">
                  Forgot password?
                </Link>
                <button
                  type="button"
                  onClick={() => { setMode("register"); setError(""); }}
                  className="text-slate-600 hover:text-[#004B87] font-medium"
                >
                  New participant? Register
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-[#051329]">Cohort Registration</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Create your participant account to access the FTA Accelerator dashboard.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={registerData.name}
                    onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={registerData.mobile}
                    onChange={(e) => setRegisterData({ ...registerData, mobile: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={registerData.email}
                  onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  placeholder="name@organization.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company / Organization *</label>
                  <input
                    type="text"
                    required
                    value={registerData.organizationName}
                    onChange={(e) => setRegisterData({ ...registerData, organizationName: e.target.value })}
                    placeholder="Organization name"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Designation *</label>
                  <input
                    type="text"
                    required
                    value={registerData.designation}
                    onChange={(e) => setRegisterData({ ...registerData, designation: e.target.value })}
                    placeholder="e.g. Export Manager"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address *</label>
                <textarea
                  rows={2}
                  required
                  value={registerData.address}
                  onChange={(e) => setRegisterData({ ...registerData, address: e.target.value })}
                  placeholder="Office / Factory full address"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none resize-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={registerData.password}
                    onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#004B87] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#051329] transition-colors disabled:opacity-60"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : "Register & Enter Dashboard"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}