'use client';

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Menu, X, LogOut, CheckCircle2, Loader2 } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface Participant {
  name: string;
  email: string;
  organizationName: string;
  designation: string;
  cohort: string;
}

const SIDEBAR_ITEMS = [
  "Home",
  "Sessions",
  "Documents",
  "My progress",
  "Feedback",
  "Help desk",
];

const SESSIONS = [
  {
    phase: "Phase 1",
    topic: "Understanding India's FTAs & Rules of Origin",
    date: "14 December 2026",
    speaker: "DGFT & MPIDC Export Cell",
    completed: true,
    recordingUrl: "#",
    docsUrl: "#",
  },
  {
    phase: "Phase 2",
    topic: "Tariff Concession & HS Code Classification",
    date: "22 December 2026",
    speaker: "FIEO Trade Specialist",
    completed: false,
  },
  {
    phase: "Phase 3",
    topic: "Certificate of Origin (CoO) & Export Compliance",
    date: "05 January 2027",
    speaker: "Export Inspection Agency",
    completed: false,
  },
];

const DOCUMENTS = [
  { title: "FTA Handbook for Exporters", href: "/dummy-handbook-en.pdf" },
  { title: "Accredited laboratories", href: "#" },
  { title: "Partner agency contacts", href: "#" },
  { title: "Phase templates and checklists", href: "#" },
];

export default function CohortDashboardPage() {
  const router = useRouter();
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState("Home");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Helpdesk state
  const [query, setQuery] = useState("");
  const [queryLoading, setQueryLoading] = useState(false);
  const [queryMsg, setQueryMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Route Protection: Verify token with backend
  useEffect(() => {
    const verifyAccess = async () => {
      const token = localStorage.getItem("cohort_token");
      if (!token) {
        router.replace("/cohort-login");
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/fta/cohort/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          localStorage.removeItem("cohort_token");
          localStorage.removeItem("cohort_user");
          router.replace("/cohort-login");
          return;
        }

        setParticipant(data.participant);
      } catch {
        const cached = localStorage.getItem("cohort_user");
        if (cached) {
          setParticipant(JSON.parse(cached));
        } else {
          router.replace("/cohort-login");
        }
      } finally {
        setAuthChecking(false);
      }
    };

    verifyAccess();
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("cohort_token");
    localStorage.removeItem("cohort_user");
    router.replace("/cohort-login");
  };

  const handleSendQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setQueryLoading(true);
    setQueryMsg(null);
    try {
      const token = localStorage.getItem("cohort_token");
      const res = await fetch(`${API_BASE}/fta/cohort/helpdesk`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setQuery("");
        setQueryMsg({ type: "success", text: "Query submitted! Helpdesk will respond shortly." });
      } else {
        setQueryMsg({ type: "error", text: data.message || "Could not send query." });
      }
    } catch {
      setQueryMsg({ type: "error", text: "Server error. Please try again." });
    } finally {
      setQueryLoading(false);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F7FA] text-[#051329]">
        <Loader2 size={36} className="animate-spin text-[#004B87] mb-3" />
        <p className="text-sm font-semibold">Verifying Cohort Access...</p>
      </div>
    );
  }

  if (!participant) return null;

  return (
    <div className="min-h-screen flex bg-[#F4F7FA] text-[#051329]">
      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
        />
      )}

      {/* LEFT SIDEBAR (#051329 Dark Navy) */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[230px] shrink-0 bg-[#051329] text-white flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-5 py-6">
            <span className="text-lg font-extrabold tracking-tight text-white">
              FTA Accelerator
            </span>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-white/70 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="px-3 space-y-1">
            {SIDEBAR_ITEMS.map((item) => (
              <button
                key={item}
                onClick={() => {
                  setActiveTab(item);
                  setSidebarOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                  activeTab === item
                    ? "bg-[#004B87] text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10">
          <div className="mb-3 px-2">
            <p className="text-xs font-semibold text-white truncate">{participant.name}</p>
            <p className="text-[11px] text-slate-400 truncate">{participant.designation}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/90 hover:bg-red-600 hover:border-red-600 transition-colors"
          >
            <LogOut size={14} /> Log out
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="max-w-[1200px] mx-auto">
          {/* TOP WELCOME BAR */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-white border border-slate-200 text-[#051329]"
              >
                <Menu size={20} />
              </button>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#051329]">
                Welcome, {participant.name}
              </h1>
            </div>
            <div className="text-sm font-semibold text-slate-600">
              {participant.organizationName}, {participant.cohort || "Cohort 1"}
            </div>
          </div>

          {/* NEXT SESSION BANNER */}
          <div className="rounded-xl border border-amber-200 bg-[#FEF0C7] px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#051329]">
                Next session: Tariff Concession &amp; HS Code Classification
              </h2>
              <p className="text-sm text-slate-700 mt-0.5">
                22 December 2026, 3:00 PM IST · FIEO Trade Specialist
              </p>
            </div>
            <a
              href="#"
              className="inline-flex items-center justify-center rounded-lg bg-[#004B87] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#051329] transition-colors shrink-0 no-underline"
            >
              Join session
            </a>
          </div>

          {/* DASHBOARD GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* LEFT 2 COLUMNS: SESSIONS BY PHASE */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-[#051329]">Sessions by phase</h3>
                <p className="text-sm text-slate-500 mt-0.5">1 session completed</p>
              </div>

              <div className="divide-y divide-slate-100">
                {SESSIONS.map((session, idx) => (
                  <div
                    key={idx}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <h4 className="text-sm sm:text-[15px] font-bold text-[#051329]">
                        {session.phase}: {session.topic}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        {session.date}, {session.speaker}
                      </p>
                    </div>

                    {session.completed ? (
                      <div className="flex items-center gap-2.5 shrink-0">
                        <a
                          href={session.recordingUrl}
                          className="rounded-lg bg-[#004B87] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#051329] transition-colors no-underline"
                        >
                          Watch recording
                        </a>
                        <a
                          href={session.docsUrl}
                          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#051329] hover:bg-slate-50 transition-colors no-underline"
                        >
                          Documents
                        </a>
                      </div>
                    ) : (
                      <span className="text-sm font-medium text-slate-500 shrink-0">
                        Upcoming
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT COLUMN: DOCUMENTS + HELP DESK */}
            <div className="space-y-6">
              {/* DOCUMENTS CARD */}
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
                <h3 className="text-lg font-bold text-[#051329] mb-3">Documents</h3>
                <ul className="divide-y divide-slate-100 list-none p-0 m-0">
                  {DOCUMENTS.map((doc, idx) => (
                    <li key={idx} className="py-2.5">
                      <a
                        href={doc.href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-[#004B87] underline underline-offset-2 hover:text-[#051329] transition-colors"
                      >
                        {doc.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              {/* HELP DESK CARD */}
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
                <h3 className="text-lg font-bold text-[#051329] mb-1">Help desk</h3>
                <p className="text-sm text-slate-500 mb-3">
                  Your query (HS code, duty rate, certification)
                </p>

                <form onSubmit={handleSendQuery} className="space-y-3">
                  <textarea
                    rows={4}
                    required
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Type your export or FTA query here..."
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                  />

                  <button
                    type="submit"
                    disabled={queryLoading}
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#004B87] py-2.5 text-sm font-bold text-white hover:bg-[#051329] transition-colors disabled:opacity-60"
                  >
                    {queryLoading ? <Loader2 size={16} className="animate-spin" /> : "Send query"}
                  </button>

                  {queryMsg && (
                    <div
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
                        queryMsg.type === "success"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}
                    >
                      {queryMsg.type === "success" && <CheckCircle2 size={14} />}
                      <span>{queryMsg.text}</span>
                    </div>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}