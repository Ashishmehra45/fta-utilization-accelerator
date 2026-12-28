'use client';

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Menu,
  X,
  LogOut,
  CheckCircle2,
  Loader2,
  Home,
  Video,
  FileText,
  TrendingUp,
  MessageSquare,
  HelpCircle,
  Calendar,
  PlayCircle,
  Download,
  Search,
  Clock,
  Star,
  Phone,
  Mail,
  Send,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { API_BASE } from "../../utils/api";

interface Participant {
  name: string;
  email: string;
  organizationName: string;
  designation: string;
  cohort: string;
}

interface SessionItem {
  _id: string;
  phase: string;
  topic: string;
  date: string;
  time?: string;
  duration?: string;
  speaker: string;
  completed: boolean;
  joinUrl?: string;
  recordingUrl?: string;
  docsUrl?: string;
}

interface DocumentItem {
  _id: string;
  title: string;
  category: string;
  format?: string;
  href: string;
}

const normalizeUrl = (url?: string): string => {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed || trimmed === "#") return "";
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) return trimmed;
  return `https://${trimmed}`;
};

const SIDEBAR_ITEMS = [
  { id: "Home", label: "Home", icon: Home },
  { id: "Sessions", label: "Sessions", icon: Video },
  { id: "Documents", label: "Documents", icon: FileText },
  { id: "My progress", label: "My progress", icon: TrendingUp },
  { id: "Feedback", label: "Feedback", icon: MessageSquare },
  { id: "Help desk", label: "Help desk", icon: HelpCircle },
];

export default function CohortDashboardPage() {
  const router = useRouter();
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [activeTab, setActiveTab] = useState("Home");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Dynamic data states from backend
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  // Sessions filter & Documents search
  const [sessionFilter, setSessionFilter] = useState<"all" | "upcoming" | "recordings">("all");
  const [docSearch, setDocSearch] = useState("");

  // Dynamic Feedback form state
  const [feedbackSession, setFeedbackSession] = useState("General Programme Feedback");
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Helpdesk state
  const [query, setQuery] = useState("");
  const [queryLoading, setQueryLoading] = useState(false);
  const [queryMsg, setQueryMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Fetch dynamic sessions & documents (with cache disabled)
  const fetchDashboardContent = useCallback(async (silent = false) => {
    if (!silent) setDataLoading(true);
    try {
      const [sessRes, docRes] = await Promise.allSettled([
        fetch(`${API_BASE}/fta/cohort/sessions`, { cache: "no-store" }).then((r) => r.json()),
        fetch(`${API_BASE}/fta/cohort/documents`, { cache: "no-store" }).then((r) => r.json()),
      ]);

      if (sessRes.status === "fulfilled" && sessRes.value?.success) {
        const fetchedSessions: SessionItem[] = sessRes.value.data || [];
        setSessions(fetchedSessions);
        if (fetchedSessions.length > 0) {
          setFeedbackSession((prev) =>
            prev === "General Programme Feedback" ? fetchedSessions[0].topic : prev
          );
        }
      }

      if (docRes.status === "fulfilled" && docRes.value?.success) {
        setDocuments(docRes.value.data || []);
      }
    } catch (err) {
      console.error("Failed to load cohort content:", err);
    } finally {
      if (!silent) setDataLoading(false);
    }
  }, []);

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
          cache: "no-store",
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          localStorage.removeItem("cohort_token");
          localStorage.removeItem("cohort_user");
          router.replace("/cohort-login");
          return;
        }

        setParticipant(data.participant);
        fetchDashboardContent(false);
      } catch {
        const cached = localStorage.getItem("cohort_user");
        if (cached) {
          setParticipant(JSON.parse(cached));
          fetchDashboardContent(false);
        } else {
          router.replace("/cohort-login");
        }
      } finally {
        setAuthChecking(false);
      }
    };

    verifyAccess();
  }, [router, fetchDashboardContent]);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    setSidebarOpen(false);
    if (["Home", "Sessions", "Documents", "My progress"].includes(tabId)) {
      fetchDashboardContent(true);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("cohort_token");
    localStorage.removeItem("cohort_user");
    router.replace("/cohort-login");
  };

  // Submit Helpdesk Query -> Backend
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

  // Submit Session Feedback -> Backend
  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    setFeedbackLoading(true);
    setFeedbackMsg(null);
    try {
      const token = localStorage.getItem("cohort_token");
      const res = await fetch(`${API_BASE}/fta/cohort/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sessionTopic: feedbackSession,
          rating: feedbackRating,
          comment: feedbackText.trim(),
        }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setFeedbackText("");
        setFeedbackRating(5);
        setFeedbackMsg({ type: "success", text: "Thank you! Your feedback has been submitted." });
      } else {
        setFeedbackMsg({ type: "error", text: data.message || "Could not submit feedback." });
      }
    } catch {
      setFeedbackMsg({ type: "error", text: "Server error. Please try again." });
    } finally {
      setFeedbackLoading(false);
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

  // Dynamic counts for stats
  const completedSessions = sessions.filter((s) => s.completed);
  const upcomingSessions = sessions.filter((s) => !s.completed);
  const nextSession = upcomingSessions[0];
  const nextSessionJoinLink = normalizeUrl(nextSession?.joinUrl);
  const progressPercent =
    sessions.length > 0 ? Math.round((completedSessions.length / sessions.length) * 100) : 0;

  const filteredDocs = documents.filter(
    (doc) =>
      doc.title.toLowerCase().includes(docSearch.toLowerCase()) ||
      doc.category.toLowerCase().includes(docSearch.toLowerCase())
  );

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
        className={`fixed lg:sticky top-0 inset-y-0 left-0 z-40 h-screen w-[240px] shrink-0 bg-[#051329] text-white flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-5 py-6 border-b border-white/10">
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white block leading-none">
                FTA Accelerator
              </span>
              <span className="text-[11px] text-slate-400 font-medium mt-1 block">
                MPIDC · {participant.cohort || "Cohort 1"}
              </span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-white/70 hover:text-white"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="px-3 py-4 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabChange(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-[#004B87] text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={17} className={isActive ? "text-white" : "text-slate-400"} />
                  <span>{item.label}</span>
                </button>
              );
            })}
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
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#051329]">
                  {activeTab === "Home" ? `Welcome, ${participant.name}` : activeTab}
                </h1>
                {activeTab !== "Home" && (
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    {participant.organizationName} · {participant.cohort || "Cohort 1"}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <div className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-600 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {participant.organizationName}, {participant.cohort || "Cohort 1"}
              </div>
              <button
                onClick={() => fetchDashboardContent(false)}
                title="Refresh content"
                className="p-2 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-[#004B87] shadow-sm transition-colors"
              >
                <RefreshCw size={15} className={dataLoading ? "animate-spin text-[#004B87]" : ""} />
              </button>
            </div>
          </div>

          {/* ===================== TAB 1: HOME OVERVIEW ===================== */}
          {activeTab === "Home" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  onClick={() => {
                    setSessionFilter("all");
                    handleTabChange("Sessions");
                  }}
                  className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 text-left hover:border-[#004B87]/40 hover:shadow transition-all"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#004B87]/10 text-[#004B87] flex items-center justify-center mb-3">
                    <Video size={20} />
                  </div>
                  <p className="text-2xl font-black text-[#051329] m-0">{sessions.length}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-1 m-0">Total Sessions</p>
                </button>

                <button
                  onClick={() => {
                    setSessionFilter("recordings");
                    handleTabChange("Sessions");
                  }}
                  className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 text-left hover:border-[#004B87]/40 hover:shadow transition-all"
                >
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
                    <PlayCircle size={20} />
                  </div>
                  <p className="text-2xl font-black text-[#051329] m-0">{completedSessions.length}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-1 m-0">Session Recordings</p>
                </button>

                <button
                  onClick={() => {
                    setSessionFilter("upcoming");
                    handleTabChange("Sessions");
                  }}
                  className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 text-left hover:border-[#004B87]/40 hover:shadow transition-all"
                >
                  <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center mb-3">
                    <Calendar size={20} />
                  </div>
                  <p className="text-2xl font-black text-[#051329] m-0">{upcomingSessions.length}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-1 m-0">Upcoming Sessions</p>
                </button>

                <button
                  onClick={() => handleTabChange("Documents")}
                  className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 text-left hover:border-[#004B87]/40 hover:shadow transition-all"
                >
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#004B87] flex items-center justify-center mb-3">
                    <FileText size={20} />
                  </div>
                  <p className="text-2xl font-black text-[#051329] m-0">{documents.length}</p>
                  <p className="text-xs font-semibold text-slate-500 mt-1 m-0">Total Documents</p>
                </button>
              </div>

              {nextSession && (
                <div className="rounded-xl border border-amber-200 bg-[#FEF0C7] px-5 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amber-900 bg-amber-200/70 px-2.5 py-0.5 rounded-full mb-1.5">
                      Next Upcoming Session
                    </span>
                    <h2 className="text-base sm:text-lg font-bold text-[#051329]">
                      {nextSession.phase}: {nextSession.topic}
                    </h2>
                    <p className="text-sm text-slate-700 mt-0.5">
                      {nextSession.date}
                      {nextSession.time ? `, ${nextSession.time}` : ""} · {nextSession.speaker}
                    </p>
                  </div>
                  {nextSessionJoinLink ? (
                    <a
                      href={nextSessionJoinLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center rounded-lg bg-[#004B87] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#051329] transition-colors shrink-0 no-underline cursor-pointer"
                    >
                      Join session
                    </a>
                  ) : (
                    <span className="inline-flex items-center justify-center rounded-lg bg-[#004B87]/15 px-4 py-2 text-xs font-bold text-[#004B87] shrink-0">
                      Link coming soon
                    </span>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#051329]">Sessions by phase</h3>
                      <p className="text-sm text-slate-500 mt-0.5">
                        {completedSessions.length} of {sessions.length} sessions completed
                      </p>
                    </div>
                    <button
                      onClick={() => handleTabChange("Sessions")}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#004B87] hover:text-[#051329]"
                    >
                      View all <ArrowRight size={14} />
                    </button>
                  </div>

                  {dataLoading && sessions.length === 0 ? (
                    <div className="py-10 flex justify-center text-slate-400">
                      <Loader2 size={24} className="animate-spin text-[#004B87]" />
                    </div>
                  ) : sessions.length === 0 ? (
                    <p className="text-sm text-slate-500 py-8 text-center">
                      No sessions have been scheduled yet. Check back soon.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {sessions.map((session) => {
                        const recordingLink = normalizeUrl(session.recordingUrl);
                        const docsLink = normalizeUrl(session.docsUrl);

                        return (
                          <div
                            key={session._id}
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
                              <div className="flex items-center gap-2 shrink-0">
                                {recordingLink ? (
                                  <a
                                    href={recordingLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg bg-[#004B87] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#051329] transition-colors no-underline cursor-pointer"
                                  >
                                    Watch recording
                                  </a>
                                ) : (
                                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded-lg">
                                    Recording pending
                                  </span>
                                )}
                                {docsLink && (
                                  <a
                                    href={docsLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#051329] hover:bg-slate-50 transition-colors no-underline cursor-pointer"
                                  >
                                    Documents
                                  </a>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full shrink-0">
                                Upcoming
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-base font-bold text-[#051329]">Cohort Progress</h3>
                      <span className="text-sm font-black text-[#004B87]">{progressPercent}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden mb-3">
                      <div
                        className="h-full bg-[#004B87] rounded-full transition-all duration-500"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <button
                      onClick={() => handleTabChange("My progress")}
                      className="text-xs font-bold text-[#004B87] hover:underline"
                    >
                      View detailed progress →
                    </button>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-base font-bold text-[#051329]">Documents</h3>
                      <button
                        onClick={() => handleTabChange("Documents")}
                        className="text-xs font-bold text-[#004B87] hover:underline"
                      >
                        All ({documents.length})
                      </button>
                    </div>
                    {documents.length === 0 ? (
                      <p className="text-xs text-slate-500 m-0">No documents published yet.</p>
                    ) : (
                      <ul className="divide-y divide-slate-100 list-none p-0 m-0">
                        {documents.slice(0, 5).map((doc) => (
                          <li key={doc._id} className="py-2.5">
                            <a
                              href={normalizeUrl(doc.href)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium text-[#004B87] underline underline-offset-2 hover:text-[#051329] transition-colors"
                            >
                              {doc.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="bg-[#051329] text-white rounded-xl p-5 sm:p-6">
                    <h3 className="text-base font-bold">Need Export / FTA Help?</h3>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                      Have a question on HS codes, duty rates, or Rules of Origin? Send it directly to the MPIDC Help Desk.
                    </p>
                    <button
                      onClick={() => handleTabChange("Help desk")}
                      className="mt-4 w-full rounded-lg bg-[#004B87] py-2.5 text-xs font-bold text-white hover:bg-white hover:text-[#051329] transition-colors"
                    >
                      Open Help Desk
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================== TAB 2: SESSIONS ===================== */}
          {activeTab === "Sessions" && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "all", label: `All Sessions (${sessions.length})` },
                  { id: "upcoming", label: `Upcoming Sessions (${upcomingSessions.length})` },
                  { id: "recordings", label: `Session Recordings (${completedSessions.length})` },
                ].map((pill) => (
                  <button
                    key={pill.id}
                    onClick={() => setSessionFilter(pill.id as "all" | "upcoming" | "recordings")}
                    className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                      sessionFilter === pill.id
                        ? "bg-[#004B87] text-white shadow-sm"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>

              {(sessionFilter === "all" || sessionFilter === "upcoming") && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Calendar size={18} className="text-[#004B87]" />
                    <h2 className="text-lg font-bold text-[#051329]">Upcoming Sessions</h2>
                  </div>

                  {upcomingSessions.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      No upcoming sessions scheduled right now.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {upcomingSessions.map((session) => {
                        const joinLink = normalizeUrl(session.joinUrl);
                        return (
                          <div
                            key={session._id}
                            className="rounded-xl border border-slate-200 p-5 bg-[#F8FAFC] flex flex-col justify-between gap-4"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#004B87]/10 text-[#004B87]">
                                  {session.phase}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                                  Upcoming
                                </span>
                              </div>
                              <h3 className="text-base font-bold text-[#051329]">{session.topic}</h3>
                              <p className="text-xs text-slate-600 mt-1.5">{session.speaker}</p>
                              <div className="flex items-center gap-3 text-xs text-slate-500 mt-3">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar size={13} /> {session.date}
                                </span>
                                {session.time && (
                                  <span className="inline-flex items-center gap-1">
                                    <Clock size={13} /> {session.time}
                                  </span>
                                )}
                              </div>
                            </div>

                            {joinLink ? (
                              <a
                                href={joinLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full inline-flex items-center justify-center rounded-lg bg-[#004B87] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#051329] transition-colors no-underline cursor-pointer"
                              >
                                Join Session
                              </a>
                            ) : (
                              <span className="w-full text-center rounded-lg bg-slate-200/70 px-4 py-2.5 text-xs font-bold text-slate-600">
                                Joining link will be shared soon
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {(sessionFilter === "all" || sessionFilter === "recordings") && (
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <PlayCircle size={18} className="text-[#004B87]" />
                    <h2 className="text-lg font-bold text-[#051329]">Session Recordings</h2>
                  </div>

                  {completedSessions.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      No session recordings available yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {completedSessions.map((session) => {
                        const recordingLink = normalizeUrl(session.recordingUrl);
                        const docsLink = normalizeUrl(session.docsUrl);

                        return (
                          <div
                            key={session._id}
                            className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Completed · {session.phase}
                                </span>
                                {session.duration && (
                                  <span className="text-xs text-slate-400">{session.duration}</span>
                                )}
                              </div>
                              <h3 className="text-base font-bold text-[#051329]">{session.topic}</h3>
                              <p className="text-xs text-slate-500 mt-1">
                                {session.date} · {session.speaker}
                              </p>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                              {recordingLink ? (
                                <a
                                  href={recordingLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#004B87] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#051329] transition-colors no-underline cursor-pointer"
                                >
                                  <PlayCircle size={15} /> Watch recording
                                </a>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-500">
                                  Recording pending
                                </span>
                              )}
                              {docsLink && (
                                <a
                                  href={docsLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#051329] hover:bg-slate-50 transition-colors no-underline cursor-pointer"
                                >
                                  Documents
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ===================== TAB 3: DOCUMENTS ===================== */}
          {activeTab === "Documents" && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#051329]">Cohort Documents &amp; Resources</h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Download official handbooks, lab directories, and export checklists.
                  </p>
                </div>
                <div className="relative w-full sm:w-[260px]">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Search documents..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {dataLoading && documents.length === 0 ? (
                  <div className="col-span-2 py-10 flex justify-center">
                    <Loader2 size={24} className="animate-spin text-[#004B87]" />
                  </div>
                ) : filteredDocs.length === 0 ? (
                  <p className="text-sm text-slate-500 col-span-2 py-8 text-center">
                    {docSearch
                      ? `No documents found matching "${docSearch}".`
                      : "No documents have been uploaded yet."}
                  </p>
                ) : (
                  filteredDocs.map((doc) => (
                    <div
                      key={doc._id}
                      className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4 hover:border-[#004B87]/40 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-[#004B87]/10 text-[#004B87] flex items-center justify-center shrink-0">
                          <FileText size={19} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#051329] truncate">{doc.title}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {doc.category} · {doc.format || "PDF"}
                          </p>
                        </div>
                      </div>
                      <a
                        href={normalizeUrl(doc.href)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#004B87] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#051329] transition-colors shrink-0 no-underline"
                      >
                        <Download size={14} /> Open
                      </a>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ===================== TAB 4: MY PROGRESS ===================== */}
          {activeTab === "My progress" && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#051329]">Overall Cohort Completion</h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      {completedSessions.length} out of {sessions.length} sessions completed
                    </p>
                  </div>
                  <span className="text-2xl font-black text-[#004B87]">{progressPercent}%</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#004B87] rounded-full transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6">
                <h3 className="text-base font-bold text-[#051329] mb-4">Phase-wise Milestone Tracker</h3>
                {sessions.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">No milestones available yet.</p>
                ) : (
                  <div className="space-y-3">
                    {sessions.map((session) => (
                      <div
                        key={session._id}
                        className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200/80 bg-[#F8FAFC]"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                              session.completed
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200 text-slate-500"
                            }`}
                          >
                            {session.completed ? <CheckCircle2 size={15} /> : <Clock size={14} />}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#051329] m-0">
                              {session.phase}: {session.topic}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 m-0">
                              {session.date} · {session.speaker}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${
                            session.completed
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {session.completed ? "Completed" : "Upcoming"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===================== TAB 5: FEEDBACK ===================== */}
          {activeTab === "Feedback" && (
            <div className="max-w-2xl bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
              <h2 className="text-lg font-bold text-[#051329] mb-1">Session Feedback</h2>
              <p className="text-sm text-slate-500 mb-6">
                Share your feedback to help us improve upcoming FTA Accelerator sessions.
              </p>

              <form onSubmit={handleFeedbackSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Select Session
                  </label>
                  <select
                    value={feedbackSession}
                    onChange={(e) => setFeedbackSession(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#004B87]"
                  >
                    {sessions.map((s) => (
                      <option key={s._id} value={s.topic}>
                        {s.phase}: {s.topic}
                      </option>
                    ))}
                    <option value="General Programme Feedback">General Programme Feedback</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Rating
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setFeedbackRating(star)}
                        className="p-1"
                      >
                        <Star
                          size={24}
                          className={
                            star <= feedbackRating
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-300"
                          }
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Your Comments / Suggestions
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="What worked well and what topics would you like covered next?"
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={feedbackLoading}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#004B87] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#051329] transition-colors disabled:opacity-60"
                >
                  {feedbackLoading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    "Submit Feedback"
                  )}
                </button>

                {feedbackMsg && (
                  <div
                    className={`flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold ${
                      feedbackMsg.type === "success"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {feedbackMsg.type === "success" && <CheckCircle2 size={15} />}
                    <span>{feedbackMsg.text}</span>
                  </div>
                )}
              </form>
            </div>
          )}

          {/* ===================== TAB 6: HELP DESK ===================== */}
          {activeTab === "Help desk" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 sm:p-7">
                <h2 className="text-lg font-bold text-[#051329] mb-1">Submit a Help Desk Query</h2>
                <p className="text-sm text-slate-500 mb-4">
                  Your query (HS code, duty rate, certification, Rules of Origin)
                </p>

                <form onSubmit={handleSendQuery} className="space-y-4">
                  <textarea
                    rows={5}
                    required
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Type your export or FTA query here..."
                    className="w-full rounded-lg border border-slate-300 p-3.5 text-sm text-slate-900 outline-none focus:border-[#004B87] focus:ring-2 focus:ring-[#004B87]/20"
                  />

                  <button
                    type="submit"
                    disabled={queryLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#004B87] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#051329] transition-colors disabled:opacity-60"
                  >
                    {queryLoading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <Send size={15} /> Send query
                      </>
                    )}
                  </button>

                  {queryMsg && (
                    <div
                      className={`flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold ${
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

              <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 sm:p-7 space-y-5">
                <h2 className="text-lg font-bold text-[#051329]">FTA / Export Helpline</h2>
                <div className="space-y-4 text-sm text-slate-600">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-lg bg-[#004B87]/10 text-[#004B87]">
                      <Phone size={17} />
                    </div>
                    <div>
                      <p className="font-bold text-[#051329] m-0">Telephone</p>
                      <p className="text-xs m-0 mt-0.5">Tanmay Nigam: +91 89898 99890</p>
                      <p className="text-xs m-0">Toll Free: +91-755-257-7145</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-lg bg-[#004B87]/10 text-[#004B87]">
                      <Mail size={17} />
                    </div>
                    <div>
                      <p className="font-bold text-[#051329] m-0">Email</p>
                      <a
                        href="mailto:export.investment@mpidc.co.in"
                        className="text-xs text-[#004B87] hover:underline"
                      >
                        export.investment@mpidc.co.in
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-lg bg-[#004B87]/10 text-[#004B87]">
                      <Clock size={17} />
                    </div>
                    <div>
                      <p className="font-bold text-[#051329] m-0">Hours</p>
                      <p className="text-xs m-0 mt-0.5">
                        Government Working Days, 10 AM to 6 PM
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}