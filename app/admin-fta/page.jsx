"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search, Eye, X, Building2, User, LayoutGrid, Package,
  Globe, MessageSquare, Download, RefreshCw, FileText,
  FileSpreadsheet, Users, HelpCircle, CheckCircle2, Clock,
  Mail, Phone, MapPin, Video, Plus, Trash2, Star,
  FolderPlus, Menu, ExternalLink, Inbox, Upload, Pencil
} from "lucide-react";

import { API_BASE } from "../../utils/api";

const normalizeUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed || trimmed === "#") return "";
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")) return trimmed;
  return `https://${trimmed}`;
};

export default function AdminDashboard() {
  // GET tabs: "applications" | "participants" | "contacts" | "queries" | "feedbacks"
  // POST tabs: "manage-sessions" | "manage-documents"
  const [activeTab, setActiveTab] = useState("applications");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // GET Data States
  const [applications, setApplications] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [queries, setQueries] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [documents, setDocuments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedApp, setSelectedApp] = useState(null);
  const [updatingQueryId, setUpdatingQueryId] = useState(null);

  // POST Form: Session
  const [sessionForm, setSessionForm] = useState({
    phase: "Phase 1",
    topic: "",
    date: "",
    time: "3:00 PM IST",
    duration: "1 hr 00 mins",
    speaker: "",
    completed: false,
    joinUrl: "",
    recordingUrl: "",
    docsUrl: "",
  });
  const [sessionSubmitting, setSessionSubmitting] = useState(false);
  const [sessionFeedback, setSessionFeedback] = useState(null);
  const [sessionListFeedback, setSessionListFeedback] = useState(null);

  // EDIT Modal State for Session
  const [editingSession, setEditingSession] = useState(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editFeedback, setEditFeedback] = useState(null);

  // POST Form: Document (Direct Cloudinary File Upload)
  const [docForm, setDocForm] = useState({
    title: "",
    category: "Phase 1 · Handbook",
    format: "PDF",
  });
  const [docFile, setDocFile] = useState(null);
  const [docSubmitting, setDocSubmitting] = useState(false);
  const [docFeedback, setDocFeedback] = useState(null);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [appRes, partRes, contactRes, queryRes, fbRes, sessRes, docRes] =
        await Promise.allSettled([
          fetch(`${API_BASE}/fta/apply`, { cache: "no-store" }).then((r) => r.json()),
          fetch(`${API_BASE}/fta/cohort/participants`, { cache: "no-store" }).then((r) => r.json()),
          fetch(`${API_BASE}/fta/getcontact`, { cache: "no-store" }).then((r) => r.json()),
          fetch(`${API_BASE}/fta/cohort/helpdesk`, { cache: "no-store" }).then((r) => r.json()),
          fetch(`${API_BASE}/fta/cohort/feedback`, { cache: "no-store" }).then((r) => r.json()),
          fetch(`${API_BASE}/fta/cohort/sessions`, { cache: "no-store" }).then((r) => r.json()),
          fetch(`${API_BASE}/fta/cohort/documents`, { cache: "no-store" }).then((r) => r.json()),
        ]);

      if (appRes.status === "fulfilled" && appRes.value?.success) setApplications(appRes.value.data || []);
      if (partRes.status === "fulfilled" && partRes.value?.success) setParticipants(partRes.value.data || []);
      if (contactRes.status === "fulfilled" && contactRes.value?.success) setContacts(contactRes.value.data || []);
      if (queryRes.status === "fulfilled" && queryRes.value?.success) setQueries(queryRes.value.data || []);
      if (fbRes.status === "fulfilled" && fbRes.value?.success) setFeedbacks(fbRes.value.data || []);
      if (sessRes.status === "fulfilled" && sessRes.value?.success) setSessions(sessRes.value.data || []);
      if (docRes.status === "fulfilled" && docRes.value?.success) setDocuments(docRes.value.data || []);
    } catch (error) {
      console.error("Error fetching admin data:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // ================= ACTIONS =================
  const handleToggleQueryStatus = async (queryItem) => {
    const nextStatus = queryItem.status === "Resolved" ? "Pending" : "Resolved";
    setUpdatingQueryId(queryItem._id);
    try {
      const res = await fetch(`${API_BASE}/fta/cohort/helpdesk/${queryItem._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setQueries((prev) =>
          prev.map((q) => (q._id === queryItem._id ? { ...q, status: nextStatus } : q))
        );
      }
    } catch (error) {
      console.error("Failed to update status:", error);
    } finally {
      setUpdatingQueryId(null);
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    setSessionSubmitting(true);
    setSessionFeedback(null);
    try {
      const payload = {
        ...sessionForm,
        joinUrl: normalizeUrl(sessionForm.joinUrl),
        recordingUrl: normalizeUrl(sessionForm.recordingUrl),
        docsUrl: normalizeUrl(sessionForm.docsUrl),
      };

      const res = await fetch(`${API_BASE}/fta/cohort/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setSessions((prev) => [...prev, result.data]);
        setSessionForm({
          phase: "Phase 1",
          topic: "",
          date: "",
          time: "3:00 PM IST",
          duration: "1 hr 00 mins",
          speaker: "",
          completed: false,
          joinUrl: "",
          recordingUrl: "",
          docsUrl: "",
        });
        setSessionFeedback({ type: "success", text: "Session published to Cohort Dashboard!" });
      } else {
        setSessionFeedback({ type: "error", text: result.message || "Failed to add session." });
      }
    } catch {
      setSessionFeedback({ type: "error", text: "Server error while creating session." });
    } finally {
      setSessionSubmitting(false);
    }
  };

  // Open Edit Modal (for editing any session or adding recording to upcoming session)
  const openEditSession = (session, markAsRecorded = false) => {
    setEditFeedback(null);
    setSessionListFeedback(null);
    setEditingSession({
      _id: session._id,
      phase: session.phase || "Phase 1",
      topic: session.topic || "",
      date: session.date || "",
      time: session.time || "3:00 PM IST",
      duration: session.duration || "1 hr 00 mins",
      speaker: session.speaker || "",
      completed: markAsRecorded ? true : Boolean(session.completed),
      joinUrl: session.joinUrl || "",
      recordingUrl: session.recordingUrl || "",
      docsUrl: session.docsUrl || "",
    });
  };

  const handleUpdateSession = async (e) => {
    e.preventDefault();
    if (!editingSession?._id) return;

    const cleanRecordingUrl = normalizeUrl(editingSession.recordingUrl);
    if (editingSession.completed && !cleanRecordingUrl) {
      setEditFeedback({
        type: "error",
        text: "Please enter a valid Recording URL (YouTube / Google Drive link) before marking as recorded.",
      });
      return;
    }

    setEditSubmitting(true);
    setEditFeedback(null);
    try {
      const payload = {
        phase: editingSession.phase.trim(),
        topic: editingSession.topic.trim(),
        date: editingSession.date.trim(),
        time: editingSession.time.trim(),
        duration: editingSession.duration.trim(),
        speaker: editingSession.speaker.trim(),
        completed: Boolean(editingSession.completed),
        joinUrl: normalizeUrl(editingSession.joinUrl),
        recordingUrl: cleanRecordingUrl,
        docsUrl: normalizeUrl(editingSession.docsUrl),
      };

      const res = await fetch(`${API_BASE}/fta/cohort/sessions/${editingSession._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();

      if (res.ok && result.success) {
        setSessions((prev) =>
          prev.map((s) => (s._id === editingSession._id ? result.data : s))
        );
        setSessionListFeedback({
          type: "success",
          text: `"${result.data.topic}" updated successfully!`,
        });
        setEditingSession(null);
      } else {
        setEditFeedback({
          type: "error",
          text: result.message || "Update failed. Please check backend logs.",
        });
      }
    } catch {
      setEditFeedback({
        type: "error",
        text: "Network/CORS error while updating session. Make sure backend allows PATCH.",
      });
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDeleteSession = async (id) => {
    if (!window.confirm("Delete this session permanently?")) return;
    try {
      const res = await fetch(`${API_BASE}/fta/cohort/sessions/${id}`, { method: "DELETE" });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s._id !== id));
        setSessionListFeedback({ type: "success", text: "Session deleted." });
      } else {
        setSessionListFeedback({ type: "error", text: "Failed to delete session." });
      }
    } catch (error) {
      console.error("Delete session failed:", error);
      setSessionListFeedback({ type: "error", text: "Server error while deleting session." });
    }
  };

  // Document File Selection Helper
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocFile(file);

    const ext = file.name.split(".").pop()?.toUpperCase();
    const cleanName = file.name.replace(/\.[^/.]+$/, "");
    setDocForm((prev) => ({
      ...prev,
      title: prev.title || cleanName,
      format: ["PDF", "XLSX", "DOCX", "ZIP", "PNG", "JPG", "PPTX"].includes(ext) ? ext : prev.format,
    }));
  };

  const handleCreateDocument = async (e) => {
    e.preventDefault();
    if (!docFile) {
      setDocFeedback({ type: "error", text: "Please select a document file to upload." });
      return;
    }

    setDocSubmitting(true);
    setDocFeedback(null);
    try {
      const formData = new FormData();
      formData.append("title", docForm.title);
      formData.append("category", docForm.category);
      formData.append("format", docForm.format);
      formData.append("document", docFile);

      const res = await fetch(`${API_BASE}/fta/cohort/documents`, {
        method: "POST",
        body: formData,
      });
      const result = await res.json();

      if (res.ok && result.success) {
        setDocuments((prev) => [result.data, ...prev]);
        setDocForm({ title: "", category: "Phase 1 · Handbook", format: "PDF" });
        setDocFile(null);
        const fileInput = document.getElementById("cohort-doc-file");
        if (fileInput) fileInput.value = "";
        setDocFeedback({ type: "success", text: "Document uploaded to Cloudinary & Cohort Library!" });
      } else {
        setDocFeedback({ type: "error", text: result.message || "Failed to upload document." });
      }
    } catch {
      setDocFeedback({ type: "error", text: "Server error while uploading document." });
    } finally {
      setDocSubmitting(false);
    }
  };

  const handleDeleteDocument = async (id) => {
    if (!window.confirm("Delete this document?")) return;
    try {
      const res = await fetch(`${API_BASE}/fta/cohort/documents/${id}`, { method: "DELETE" });
      if (res.ok) setDocuments((prev) => prev.filter((d) => d._id !== id));
    } catch (error) {
      console.error("Delete doc failed:", error);
    }
  };

  // ================= FILTERS =================
  const term = searchTerm.toLowerCase();

  const filteredApps = applications.filter(
    (app) =>
      app.firmName?.toLowerCase().includes(term) ||
      app.referenceNumber?.toLowerCase().includes(term) ||
      app.sectorTrack?.toLowerCase().includes(term)
  );

  const filteredParticipants = participants.filter(
    (p) =>
      p.name?.toLowerCase().includes(term) ||
      p.email?.toLowerCase().includes(term) ||
      p.organizationName?.toLowerCase().includes(term) ||
      p.mobile?.toLowerCase().includes(term)
  );

  const filteredContacts = contacts.filter(
    (c) =>
      c.name?.toLowerCase().includes(term) ||
      c.firm?.toLowerCase().includes(term) ||
      c.email?.toLowerCase().includes(term) ||
      c.question?.toLowerCase().includes(term)
  );

  const filteredQueries = queries.filter(
    (q) =>
      q.name?.toLowerCase().includes(term) ||
      q.email?.toLowerCase().includes(term) ||
      q.organizationName?.toLowerCase().includes(term) ||
      q.query?.toLowerCase().includes(term) ||
      q.status?.toLowerCase().includes(term)
  );

  const filteredFeedbacks = feedbacks.filter(
    (f) =>
      f.name?.toLowerCase().includes(term) ||
      f.organizationName?.toLowerCase().includes(term) ||
      f.sessionTopic?.toLowerCase().includes(term) ||
      f.comment?.toLowerCase().includes(term)
  );

  // ================= CSV EXPORT =================
  const escapeCSV = (str) => {
    if (str === null || str === undefined) return '""';
    const stringVal = String(str);
    if (stringVal.includes('"') || stringVal.includes(",") || stringVal.includes("\n")) {
      return `"${stringVal.replace(/"/g, '""')}"`;
    }
    return stringVal;
  };

  const downloadCSV = (headers, rows, filename) => {
    const csvRows = [headers.join(","), ...rows.map((r) => r.map(escapeCSV).join(","))];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (activeTab === "applications") {
      const headers = [
        "Reference No", "Date", "Firm Name", "IEC Code", "GSTIN", "Enterprise Size", "Udyam Number",
        "Firm Type", "District", "Address", "Website", "Export Council",
        "Primary Contact Name", "Primary Contact Desig", "Primary Contact Mobile", "Primary Contact Email",
        "Secondary Contact Name", "Secondary Contact Desig", "Secondary Contact Mobile", "Secondary Contact Email",
        "Sector Track", "Primary Product Desc", "Primary Product HS",
        "Additional Product 1 Desc", "Additional Product 1 HS",
        "Additional Product 2 Desc", "Additional Product 2 HS",
        "Made in MP", "Imported Inputs", "Certifications",
        "Target Market", "Second Market", "Buyer Status", "Exported Before", "Exports FY25-26",
        "Claimed FTA", "Trade Connect", "Status Holder", "Stopping Factor"
      ];
      const rows = filteredApps.map((app) => {
        const district = app.district === "Other MP District" ? app.otherDistrictName : app.district;
        const certs = app.certifications ? app.certifications.join(", ") : "";
        const addP1 = app.additionalProducts?.[0] || {};
        const addP2 = app.additionalProducts?.[1] || {};
        return [
          app.referenceNumber, new Date(app.createdAt).toLocaleDateString("en-IN"),
          app.firmName, app.iecCode || "N/A", app.gstin, app.enterpriseSize, app.udyamNumber,
          app.firmType, district, app.address, app.website, app.exportCouncil,
          app.primaryContact?.name, app.primaryContact?.designation, app.primaryContact?.mobile, app.primaryContact?.email,
          app.secondaryContact?.name, app.secondaryContact?.designation, app.secondaryContact?.mobile, app.secondaryContact?.email,
          app.sectorTrack, app.primaryProduct?.description, app.primaryProduct?.hsCode,
          addP1.description, addP1.hsCode, addP2.description, addP2.hsCode,
          app.madeInMp, app.importedInputs, certs, app.targetMarket, app.secondMarket,
          app.buyerStatus, app.exportedBefore, app.exportsLastFy, app.claimedFtaBefore,
          app.tradeConnectRegistered, app.statusHolder, app.stoppingFactor
        ];
      });
      downloadCSV(headers, rows, "FTA_Applications.csv");
    } else if (activeTab === "participants") {
      downloadCSV(
        ["Registered Date", "Name", "Email", "Mobile", "Organization", "Designation", "Address", "Cohort"],
        filteredParticipants.map((p) => [
          new Date(p.createdAt).toLocaleDateString("en-IN"),
          p.name, p.email, p.mobile, p.organizationName, p.designation, p.address, p.cohort || "Cohort 1",
        ]),
        "FTA_Cohort_Participants.csv"
      );
    } else if (activeTab === "contacts") {
      downloadCSV(
        ["Date", "Name", "Firm", "Mobile", "Email", "Question"],
        filteredContacts.map((c) => [
          new Date(c.createdAt).toLocaleString("en-IN"),
          c.name, c.firm, c.mobile, c.email, c.question,
        ]),
        "FTA_Contact_Messages.csv"
      );
    } else if (activeTab === "queries") {
      downloadCSV(
        ["Date", "Participant Name", "Organization", "Email", "Query", "Status"],
        filteredQueries.map((q) => [
          new Date(q.createdAt).toLocaleString("en-IN"),
          q.name, q.organizationName, q.email, q.query, q.status || "Pending",
        ]),
        "FTA_Helpdesk_Queries.csv"
      );
    } else if (activeTab === "feedbacks") {
      downloadCSV(
        ["Date", "Participant", "Organization", "Session", "Rating", "Comment"],
        filteredFeedbacks.map((f) => [
          new Date(f.createdAt).toLocaleString("en-IN"),
          f.name, f.organizationName, f.sessionTopic, f.rating, f.comment,
        ]),
        "FTA_Session_Feedback.csv"
      );
    }
  };

  const pendingQueriesCount = queries.filter((q) => q.status !== "Resolved").length;
  const isGetTab = ["applications", "participants", "contacts", "queries", "feedbacks"].includes(activeTab);

  const getNavItems = [
    { id: "applications", label: "Applications", icon: FileText, count: applications.length },
    { id: "participants", label: "Cohort Users", icon: Users, count: participants.length },
    { id: "contacts", label: "Contact Messages", icon: Inbox, count: contacts.length },
    { id: "queries", label: "Help Desk Queries", icon: HelpCircle, count: queries.length, badgeAlert: pendingQueriesCount > 0 },
    { id: "feedbacks", label: "Session Feedback", icon: Star, count: feedbacks.length },
  ];

  const postNavItems = [
    { id: "manage-sessions", label: "Manage Sessions", icon: Video, count: sessions.length },
    { id: "manage-documents", label: "Manage Documents", icon: FolderPlus, count: documents.length },
  ];

  return (
    <div className={`min-h-screen flex bg-gray-50 text-gray-900 font-sans ${selectedApp ? "print:bg-white print:block" : ""}`}>
      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-black/50 lg:hidden print:hidden" />
      )}

      {/* LEFT SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 inset-y-0 left-0 z-40 h-screen w-[260px] shrink-0 bg-[#051329] text-white flex flex-col justify-between transition-transform duration-200 print:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="overflow-y-auto">
          <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <Building2 size={22} className="text-blue-400" />
              <div>
                <h1 className="font-black text-base tracking-wide uppercase leading-none m-0">FTA Admin</h1>
                <span className="text-[10px] text-slate-400 uppercase tracking-widest">MPIDC Control Panel</span>
              </div>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-white/70 hover:text-white">
              <X size={20} />
            </button>
          </div>

          <div className="px-3 pt-5">
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              View Records (GET)
            </p>
            <nav className="space-y-1">
              {getNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => { setActiveTab(item.id); setSearchTerm(""); setSidebarOpen(false); }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      active ? "bg-[#004B87] text-white shadow-sm" : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={16} />
                      {item.label}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : item.badgeAlert
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-white/10 text-slate-300"
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="px-3 pt-6 pb-4">
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              Manage Content (POST)
            </p>
            <nav className="space-y-1">
              {postNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => { setActiveTab(item.id); setSearchTerm(""); setSidebarOpen(false); }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      active ? "bg-[#004B87] text-white shadow-sm" : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={16} />
                      {item.label}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${active ? "bg-white/20 text-white" : "bg-white/10 text-slate-300"}`}>
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-white/10">
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/90 hover:bg-[#004B87] hover:border-[#004B87] transition-colors no-underline"
          >
            <Globe size={14} /> Go to Website
          </Link>
        </div>
      </aside>

      {/* RIGHT MAIN CONTENT */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 print:hidden">
        <div className="max-w-7xl mx-auto">
          {/* TOP HEADER BAR */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-white border border-gray-200 text-gray-700"
              >
                <Menu size={20} />
              </button>
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight m-0">
                  {activeTab === "applications" && "Applications Dashboard"}
                  {activeTab === "participants" && "Cohort Registered Users"}
                  {activeTab === "contacts" && "Website Contact Messages"}
                  {activeTab === "queries" && "Cohort Help Desk Queries"}
                  {activeTab === "feedbacks" && "Participant Session Feedback"}
                  {activeTab === "manage-sessions" && "Manage Sessions & Recordings"}
                  {activeTab === "manage-documents" && "Manage Cohort Documents"}
                </h2>
                <p className="text-gray-500 text-sm mt-0.5 font-medium m-0">
                  {isGetTab
                    ? "View, search, and export incoming portal records"
                    : "Publish & update dynamic content directly on the Cohort Dashboard"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto">
              {isGetTab && (
                <>
                  <button
                    onClick={handleExportExcel}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white font-bold text-xs sm:text-sm rounded-lg hover:bg-emerald-700 transition-colors shadow-sm whitespace-nowrap"
                  >
                    <FileSpreadsheet size={17} /> Export CSV
                  </button>

                  <div className="relative flex-1 md:w-[240px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input
                      type="text"
                      placeholder="Search records..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#004B87] shadow-sm text-sm"
                    />
                  </div>
                </>
              )}

              <button
                onClick={fetchAllData}
                className="p-2.5 bg-white border border-gray-200 rounded-lg text-gray-600 hover:text-[#004B87] hover:bg-gray-50 shadow-sm transition-all shrink-0"
                title="Refresh All Data"
              >
                <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
              </button>
            </div>
          </div>

          {/* ===================== GET 1: APPLICATIONS ===================== */}
          {activeTab === "applications" && (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-200">
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Ref No.</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Date</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Firm Details</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Sector Track</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Contact Person</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                      <tr><td colSpan="6" className="px-6 py-12 text-center text-gray-500">Loading applications...</td></tr>
                    ) : filteredApps.length === 0 ? (
                      <tr><td colSpan="6" className="px-6 py-12 text-center text-gray-500 font-medium">No applications found.</td></tr>
                    ) : (
                      filteredApps.map((app) => (
                        <tr key={app._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <span className="inline-block px-2.5 py-1 bg-blue-50 text-[#004B87] font-mono text-xs font-bold rounded-md border border-blue-100">
                              {app.referenceNumber}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                            {new Date(app.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                          </td>
                          <td className="px-6 py-4">
                            <p className="font-bold text-gray-900 text-sm m-0">{app.firmName}</p>
                            <p className="text-xs text-gray-500 m-0 mt-0.5">
                              {app.district === "Other MP District" ? app.otherDistrictName : app.district} • {app.enterpriseSize}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-purple-50 text-purple-700 text-xs font-bold rounded-full border border-purple-100">
                              <LayoutGrid size={12} /> {app.sectorTrack}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <p className="font-medium text-gray-900 text-sm m-0">{app.primaryContact?.name}</p>
                            <p className="text-xs text-gray-500 m-0 mt-0.5">{app.primaryContact?.mobile}</p>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => setSelectedApp(app)}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-[#004B87] font-bold text-sm rounded-lg hover:bg-blue-50 hover:border-blue-200 transition-all shadow-sm"
                            >
                              <Eye size={16} /> View
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================== GET 2: COHORT USERS ===================== */}
          {activeTab === "participants" && (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-200">
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Participant</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Organization &amp; Role</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Contact</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Address</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Cohort</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                      <tr><td colSpan="6" className="px-6 py-12 text-center text-gray-500">Loading users...</td></tr>
                    ) : filteredParticipants.length === 0 ? (
                      <tr><td colSpan="6" className="px-6 py-12 text-center text-gray-500 font-medium">No Cohort users registered yet.</td></tr>
                    ) : (
                      filteredParticipants.map((p) => (
                        <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 font-bold text-gray-900 text-sm">{p.name}</td>
                          <td className="px-6 py-4">
                            <p className="font-semibold text-gray-900 text-sm m-0">{p.organizationName}</p>
                            <p className="text-xs text-gray-500 m-0 mt-0.5">{p.designation}</p>
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-700 space-y-1">
                            <div className="flex items-center gap-1.5">
                              <Mail size={13} className="text-[#004B87]" />
                              <a href={`mailto:${p.email}`} className="hover:underline text-blue-700">{p.email}</a>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Phone size={13} className="text-[#004B87]" />
                              <a href={`tel:${p.mobile}`} className="hover:underline">{p.mobile}</a>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-600 max-w-[220px]">
                            <div className="flex items-start gap-1.5">
                              <MapPin size={13} className="text-gray-400 shrink-0 mt-0.5" />
                              <span>{p.address}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-block px-2.5 py-1 bg-blue-50 text-[#004B87] text-xs font-bold rounded-full border border-blue-100 whitespace-nowrap">
                              {p.cohort || "Cohort 1"}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-600 whitespace-nowrap">
                            {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================== GET 3: WEBSITE CONTACT MESSAGES ===================== */}
          {activeTab === "contacts" && (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-200">
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Date</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Sender &amp; Firm</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Contact</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Question / Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                      <tr><td colSpan="4" className="px-6 py-12 text-center text-gray-500">Loading messages...</td></tr>
                    ) : filteredContacts.length === 0 ? (
                      <tr><td colSpan="4" className="px-6 py-12 text-center text-gray-500 font-medium">No contact messages found.</td></tr>
                    ) : (
                      filteredContacts.map((c) => (
                        <tr key={c._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-xs text-gray-600 whitespace-nowrap align-top">
                            {new Date(c.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                          </td>
                          <td className="px-6 py-4 align-top">
                            <p className="font-bold text-gray-900 text-sm m-0">{c.name}</p>
                            <p className="text-xs text-gray-500 m-0 mt-0.5">{c.firm}</p>
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-700 space-y-1 align-top">
                            <div><a href={`mailto:${c.email}`} className="text-blue-700 hover:underline">{c.email}</a></div>
                            <div><a href={`tel:${c.mobile}`} className="hover:underline">{c.mobile}</a></div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-800 max-w-md align-top leading-relaxed">{c.question}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================== GET 4: HELP DESK QUERIES ===================== */}
          {activeTab === "queries" && (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-200">
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Date</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Participant</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Query</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Status</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                      <tr><td colSpan="5" className="px-6 py-12 text-center text-gray-500">Loading queries...</td></tr>
                    ) : filteredQueries.length === 0 ? (
                      <tr><td colSpan="5" className="px-6 py-12 text-center text-gray-500 font-medium">No help desk queries found.</td></tr>
                    ) : (
                      filteredQueries.map((q) => {
                        const isResolved = q.status === "Resolved";
                        return (
                          <tr key={q._id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 text-xs text-gray-600 whitespace-nowrap align-top">
                              {new Date(q.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                            </td>
                            <td className="px-6 py-4 align-top">
                              <p className="font-bold text-gray-900 text-sm m-0">{q.name}</p>
                              <p className="text-xs text-gray-600 m-0 mt-0.5">{q.organizationName}</p>
                              <a href={`mailto:${q.email}`} className="text-xs text-blue-600 hover:underline">{q.email}</a>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-800 max-w-md align-top leading-relaxed">{q.query}</td>
                            <td className="px-6 py-4 align-top">
                              {isResolved ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 size={13} /> Resolved
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  <Clock size={13} /> Pending
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right align-top">
                              <button
                                disabled={updatingQueryId === q._id}
                                onClick={() => handleToggleQueryStatus(q)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors border disabled:opacity-50 ${
                                  isResolved
                                    ? "bg-white border-gray-300 text-gray-700 hover:bg-gray-100"
                                    : "bg-[#004B87] border-[#004B87] text-white hover:bg-[#051329]"
                                }`}
                              >
                                {updatingQueryId === q._id ? "Updating..." : isResolved ? "Reopen" : "Mark Resolved"}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================== GET 5: SESSION FEEDBACK ===================== */}
          {activeTab === "feedbacks" && (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-200">
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Date</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Participant</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Session</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Rating</th>
                      <th className="px-6 py-4 font-bold text-gray-500 text-xs uppercase tracking-wider">Comment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                      <tr><td colSpan="5" className="px-6 py-12 text-center text-gray-500">Loading feedback...</td></tr>
                    ) : filteredFeedbacks.length === 0 ? (
                      <tr><td colSpan="5" className="px-6 py-12 text-center text-gray-500 font-medium">No feedback submitted yet.</td></tr>
                    ) : (
                      filteredFeedbacks.map((f) => (
                        <tr key={f._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-xs text-gray-600 whitespace-nowrap align-top">
                            {new Date(f.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                          </td>
                          <td className="px-6 py-4 align-top">
                            <p className="font-bold text-gray-900 text-sm m-0">{f.name}</p>
                            <p className="text-xs text-gray-500 m-0">{f.organizationName}</p>
                          </td>
                          <td className="px-6 py-4 text-sm font-medium text-[#004B87] align-top">{f.sessionTopic}</td>
                          <td className="px-6 py-4 align-top whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                              <Star size={12} className="fill-amber-400 text-amber-400" /> {f.rating} / 5
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-700 max-w-md align-top">{f.comment}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================== POST 1: MANAGE SESSIONS ===================== */}
          {activeTab === "manage-sessions" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* CREATE SESSION FORM */}
              <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
                <h3 className="text-lg font-bold text-[#051329] mb-1 flex items-center gap-2">
                  <Plus size={18} className="text-[#004B87]" /> Add New Session
                </h3>
                <p className="text-xs text-gray-500 mb-5">
                  Publish an upcoming live session or a completed recording directly to the Cohort Dashboard.
                </p>

                <form onSubmit={handleCreateSession} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Phase *</label>
                      <select
                        value={sessionForm.phase}
                        onChange={(e) => setSessionForm({ ...sessionForm, phase: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                      >
                        <option>Phase 1</option>
                        <option>Phase 2</option>
                        <option>Phase 3</option>
                        <option>Phase 4</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Status</label>
                      <select
                        value={sessionForm.completed ? "completed" : "upcoming"}
                        onChange={(e) => setSessionForm({ ...sessionForm, completed: e.target.value === "completed" })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                      >
                        <option value="upcoming">Upcoming</option>
                        <option value="completed">Completed (Recorded)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Session Topic *</label>
                    <input
                      type="text"
                      required
                      value={sessionForm.topic}
                      onChange={(e) => setSessionForm({ ...sessionForm, topic: e.target.value })}
                      placeholder="e.g. Tariff Concession & HS Code Classification"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Speaker / Organization *</label>
                    <input
                      type="text"
                      required
                      value={sessionForm.speaker}
                      onChange={(e) => setSessionForm({ ...sessionForm, speaker: e.target.value })}
                      placeholder="e.g. DGFT & MPIDC Export Cell"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Date *</label>
                      <input
                        type="text"
                        required
                        value={sessionForm.date}
                        onChange={(e) => setSessionForm({ ...sessionForm, date: e.target.value })}
                        placeholder="22 Dec 2026"
                        className="w-full rounded-lg border border-gray-300 px-2.5 py-2 text-xs outline-none focus:border-[#004B87]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Time</label>
                      <input
                        type="text"
                        value={sessionForm.time}
                        onChange={(e) => setSessionForm({ ...sessionForm, time: e.target.value })}
                        placeholder="3:00 PM IST"
                        className="w-full rounded-lg border border-gray-300 px-2.5 py-2 text-xs outline-none focus:border-[#004B87]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Duration</label>
                      <input
                        type="text"
                        value={sessionForm.duration}
                        onChange={(e) => setSessionForm({ ...sessionForm, duration: e.target.value })}
                        placeholder="1 hr 15 mins"
                        className="w-full rounded-lg border border-gray-300 px-2.5 py-2 text-xs outline-none focus:border-[#004B87]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Live Join Link (Zoom / Meet)</label>
                    <input
                      type="text"
                      value={sessionForm.joinUrl}
                      onChange={(e) => setSessionForm({ ...sessionForm, joinUrl: e.target.value })}
                      placeholder="https://meet.google.com/..."
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Recording URL (YouTube / Drive)</label>
                    <input
                      type="text"
                      value={sessionForm.recordingUrl}
                      onChange={(e) => setSessionForm({ ...sessionForm, recordingUrl: e.target.value })}
                      placeholder="https://youtu.be/..."
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Session Slides / Docs URL</label>
                    <input
                      type="text"
                      value={sessionForm.docsUrl}
                      onChange={(e) => setSessionForm({ ...sessionForm, docsUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sessionSubmitting}
                    className="w-full rounded-xl bg-[#004B87] py-2.5 text-sm font-bold text-white hover:bg-[#051329] transition-colors disabled:opacity-60"
                  >
                    {sessionSubmitting ? "Publishing..." : "Publish Session"}
                  </button>

                  {sessionFeedback && (
                    <div
                      className={`rounded-lg px-3.5 py-2.5 text-xs font-semibold ${
                        sessionFeedback.type === "success"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}
                    >
                      {sessionFeedback.text}
                    </div>
                  )}
                </form>
              </div>

              {/* PUBLISHED SESSIONS LIST */}
              <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
                <h3 className="text-lg font-bold text-[#051329] mb-4">
                  Published Sessions ({sessions.length})
                </h3>

                {sessionListFeedback && (
                  <div
                    className={`mb-4 rounded-lg px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between ${
                      sessionListFeedback.type === "success"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    <span>{sessionListFeedback.text}</span>
                    <button onClick={() => setSessionListFeedback(null)} className="ml-2">
                      <X size={14} />
                    </button>
                  </div>
                )}

                {sessions.length === 0 ? (
                  <p className="text-sm text-gray-500 py-10 text-center">No sessions added yet.</p>
                ) : (
                  <div className="space-y-3">
                    {sessions.map((s) => {
                      const joinLink = normalizeUrl(s.joinUrl);
                      const recLink = normalizeUrl(s.recordingUrl);
                      const docLink = normalizeUrl(s.docsUrl);

                      return (
                        <div key={s._id} className="rounded-xl border border-gray-200 p-4 flex flex-col gap-3 bg-gray-50/50">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-[#004B87]">
                                  {s.phase}
                                </span>
                                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                  s.completed ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-800 border border-amber-200"
                                }`}>
                                  {s.completed ? "Recorded" : "Upcoming"}
                                </span>
                              </div>
                              <p className="font-bold text-sm text-gray-900 m-0">{s.topic}</p>
                              <p className="text-xs text-gray-500 m-0 mt-1">
                                {s.date} · {s.time} · {s.speaker}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {!s.completed && (
                                <button
                                  onClick={() => openEditSession(s, true)}
                                  className="px-3 py-1.5 rounded-lg bg-[#004B87] text-white text-xs font-bold hover:bg-[#051329] transition-colors"
                                >
                                  Add Recording
                                </button>
                              )}
                              <button
                                onClick={() => openEditSession(s, false)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-bold text-[#004B87] hover:bg-blue-50 transition-colors"
                              >
                                <Pencil size={12} /> Edit
                              </button>
                              <button
                                onClick={() => handleDeleteSession(s._id)}
                                className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                                title="Delete Session"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>

                          {/* LINK PREVIEW ROW (VERIFY DIRECTLY IN ADMIN) */}
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-200/70 text-[11px]">
                            {joinLink && (
                              <a href={joinLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-gray-200 text-[#004B87] font-semibold hover:bg-blue-50 no-underline">
                                Join Link <ExternalLink size={11} />
                              </a>
                            )}
                            {recLink ? (
                              <a href={recLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold hover:bg-emerald-100 no-underline">
                                Recording Link <ExternalLink size={11} />
                              </a>
                            ) : s.completed ? (
                              <span className="px-2.5 py-1 rounded-md bg-red-50 border border-red-200 text-red-600 font-semibold">
                                Recording URL missing — click Edit
                              </span>
                            ) : null}
                            {docLink && (
                              <a href={docLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-gray-200 text-gray-700 font-semibold hover:bg-gray-100 no-underline">
                                Docs Link <ExternalLink size={11} />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ===================== POST 2: MANAGE DOCUMENTS (DIRECT UPLOAD) ===================== */}
          {activeTab === "manage-documents" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
                <h3 className="text-lg font-bold text-[#051329] mb-1 flex items-center gap-2">
                  <FolderPlus size={18} className="text-[#004B87]" /> Upload New Document
                </h3>
                <p className="text-xs text-gray-500 mb-5">
                  Upload handbooks, checklists, or templates directly to Cloudinary for Cohort participants.
                </p>

                <form onSubmit={handleCreateDocument} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Upload Document File * (Max 5 MB)
                    </label>
                    <label
                      htmlFor="cohort-doc-file"
                      className="flex flex-col items-center justify-center w-full rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/70 px-4 py-5 cursor-pointer hover:border-[#004B87] hover:bg-blue-50/30 transition-colors"
                    >
                      <Upload size={22} className="text-[#004B87] mb-1.5" />
                      {docFile ? (
                        <div className="text-center">
                          <p className="text-xs font-bold text-[#051329] m-0 break-all">{docFile.name}</p>
                          <p className="text-[11px] text-emerald-700 font-semibold m-0 mt-0.5">
                            {(docFile.size / 1024 / 1024).toFixed(2)} MB · Ready to upload
                          </p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <p className="text-xs font-semibold text-gray-700 m-0">
                            Click to choose PDF, DOCX, XLSX or Image
                          </p>
                          <p className="text-[11px] text-gray-400 m-0 mt-0.5">
                            Uploads directly to Cloudinary
                          </p>
                        </div>
                      )}
                      <input
                        id="cohort-doc-file"
                        type="file"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.jpg,.jpeg,.png"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Document Title *</label>
                    <input
                      type="text"
                      required
                      value={docForm.title}
                      onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                      placeholder="e.g. FTA Handbook for Exporters"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Category *</label>
                      <input
                        type="text"
                        required
                        value={docForm.category}
                        onChange={(e) => setDocForm({ ...docForm, category: e.target.value })}
                        placeholder="Phase 1 · Handbook"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">Format</label>
                      <select
                        value={docForm.format}
                        onChange={(e) => setDocForm({ ...docForm, format: e.target.value })}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                      >
                        <option>PDF</option>
                        <option>XLSX</option>
                        <option>DOCX</option>
                        <option>PPTX</option>
                        <option>ZIP</option>
                        <option>PNG</option>
                        <option>JPG</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={docSubmitting}
                    className="w-full rounded-xl bg-[#004B87] py-2.5 text-sm font-bold text-white hover:bg-[#051329] transition-colors disabled:opacity-60"
                  >
                    {docSubmitting ? "Uploading..." : "Upload Document"}
                  </button>

                  {docFeedback && (
                    <div
                      className={`rounded-lg px-3.5 py-2.5 text-xs font-semibold ${
                        docFeedback.type === "success"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}
                    >
                      {docFeedback.text}
                    </div>
                  )}
                </form>
              </div>

              <div className="lg:col-span-7 bg-white border border-gray-200 rounded-2xl shadow-sm p-6">
                <h3 className="text-lg font-bold text-[#051329] mb-4">
                  Published Documents ({documents.length})
                </h3>

                {documents.length === 0 ? (
                  <p className="text-sm text-gray-500 py-10 text-center">No documents published yet.</p>
                ) : (
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <div key={doc._id} className="rounded-xl border border-gray-200 p-4 flex items-center justify-between gap-4 bg-gray-50/50">
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-gray-900 truncate m-0">{doc.title}</p>
                          <p className="text-xs text-gray-500 m-0 mt-0.5">{doc.category} · {doc.format}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={normalizeUrl(doc.href)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-xs font-bold text-[#004B87] hover:bg-blue-50 no-underline"
                          >
                            Open <ExternalLink size={12} />
                          </a>
                          <button
                            onClick={() => handleDeleteDocument(doc._id)}
                            className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                            title="Delete Document"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ===================== EDIT SESSION MODAL ===================== */}
      {editingSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm">
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
              <h3 className="text-lg font-black text-[#051329] m-0">Edit Session / Add Recording</h3>
              <button
                onClick={() => setEditingSession(null)}
                className="p-1.5 rounded-full text-gray-500 hover:text-red-600 hover:bg-red-50"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateSession} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Phase *</label>
                  <select
                    value={editingSession.phase}
                    onChange={(e) => setEditingSession({ ...editingSession, phase: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                  >
                    <option>Phase 1</option>
                    <option>Phase 2</option>
                    <option>Phase 3</option>
                    <option>Phase 4</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Status</label>
                  <select
                    value={editingSession.completed ? "completed" : "upcoming"}
                    onChange={(e) => setEditingSession({ ...editingSession, completed: e.target.value === "completed" })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="completed">Completed (Recorded)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Session Topic *</label>
                <input
                  type="text"
                  required
                  value={editingSession.topic}
                  onChange={(e) => setEditingSession({ ...editingSession, topic: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Speaker *</label>
                <input
                  type="text"
                  required
                  value={editingSession.speaker}
                  onChange={(e) => setEditingSession({ ...editingSession, speaker: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Date *</label>
                  <input
                    type="text"
                    required
                    value={editingSession.date}
                    onChange={(e) => setEditingSession({ ...editingSession, date: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-2.5 py-2 text-xs outline-none focus:border-[#004B87]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Time</label>
                  <input
                    type="text"
                    value={editingSession.time}
                    onChange={(e) => setEditingSession({ ...editingSession, time: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-2.5 py-2 text-xs outline-none focus:border-[#004B87]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Duration</label>
                  <input
                    type="text"
                    value={editingSession.duration}
                    onChange={(e) => setEditingSession({ ...editingSession, duration: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-2.5 py-2 text-xs outline-none focus:border-[#004B87]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Recording URL (YouTube / Google Drive) {editingSession.completed ? "*" : ""}
                </label>
                <input
                  type="text"
                  value={editingSession.recordingUrl}
                  onChange={(e) => setEditingSession({ ...editingSession, recordingUrl: e.target.value })}
                  placeholder="https://youtu.be/... or https://drive.google.com/..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Live Join Link (Zoom / Meet)</label>
                <input
                  type="text"
                  value={editingSession.joinUrl}
                  onChange={(e) => setEditingSession({ ...editingSession, joinUrl: e.target.value })}
                  placeholder="https://meet.google.com/..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Session Slides / Docs URL</label>
                <input
                  type="text"
                  value={editingSession.docsUrl}
                  onChange={(e) => setEditingSession({ ...editingSession, docsUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#004B87]"
                />
              </div>

              {editFeedback && (
                <div className="rounded-lg px-3.5 py-2.5 text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                  {editFeedback.text}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSession(null)}
                  className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-bold text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="px-5 py-2 rounded-lg bg-[#004B87] text-white text-xs font-bold hover:bg-[#051329] transition-colors disabled:opacity-60"
                >
                  {editSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FULL APPLICATION DETAILS MODAL (STRICT A-G SEQUENCE & PRINT READY) */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 print:absolute print:inset-0 print:p-0 print:block print:bg-white print:overflow-visible">
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm print:hidden" onClick={() => setSelectedApp(null)}></div>

          <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 print:shadow-none print:rounded-none print:block print:w-full print:max-w-none print:overflow-visible">
            <div className="flex items-center justify-between px-8 py-5 border-b border-gray-200 bg-gray-50 print:bg-white print:border-b-2 print:border-black print:pb-4">
              <div>
                <h3 className="text-2xl font-black text-[#004B87] print:text-black">Application Report</h3>
                <p className="text-sm text-gray-600 font-mono mt-1 print:text-black">
                  Ref: <strong>{selectedApp.referenceNumber}</strong> | Submitted: {new Date(selectedApp.createdAt).toLocaleString("en-IN")}
                </p>
              </div>
              <div className="flex items-center gap-4 print:hidden">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#004B87] text-white font-bold text-sm rounded-lg hover:bg-[#003865] transition-colors shadow-sm"
                >
                  <Download size={16} /> Download PDF
                </button>
                <button
                  onClick={() => setSelectedApp(null)}
                  className="p-2 bg-white border border-gray-300 rounded-full text-gray-500 hover:text-red-500 hover:bg-red-50 transition-colors shadow-sm"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-8 overflow-y-auto max-h-[calc(90vh-85px)] print:max-h-none print:overflow-visible print:h-auto print:p-2">
              <div className="flex flex-col gap-8 print:gap-6">
                <div className="print:break-inside-avoid">
                  <h4 className="flex items-center gap-2 text-lg font-black text-gray-900 mb-3 border-b-2 border-[#004B87] pb-2 inline-block print:border-black">
                    <Building2 size={20} className="text-[#004B87] print:text-black" /> A. Firm Details
                  </h4>
                  <table className="w-full text-sm text-left border-collapse border border-gray-300">
                    <tbody>
                      <TabularRow label="Firm Name" value={selectedApp.firmName} />
                      <TabularRow label="Importer-Exporter Code (IEC)" value={selectedApp.iecCode || "N/A"} />
                      <TabularRow label="GSTIN" value={selectedApp.gstin} />
                      <TabularRow label="Enterprise Size" value={selectedApp.enterpriseSize} />
                      <TabularRow label="Udyam Number" value={selectedApp.udyamNumber || "N/A"} />
                      <TabularRow label="Type of Firm" value={selectedApp.firmType} />
                      <TabularRow label="District" value={selectedApp.district === "Other MP District" ? `${selectedApp.otherDistrictName} (Other)` : selectedApp.district} />
                      <TabularRow label="Factory/Office Address" value={selectedApp.address} />
                      <TabularRow label="Website/Catalogue" value={selectedApp.website || "N/A"} />
                      <TabularRow label="Export Council" value={selectedApp.exportCouncil || "N/A"} />
                    </tbody>
                  </table>
                </div>

                <div className="print:break-inside-avoid">
                  <h4 className="flex items-center gap-2 text-lg font-black text-gray-900 mb-3 border-b-2 border-[#059669] pb-2 inline-block print:border-black">
                    <User size={20} className="text-[#059669] print:text-black" /> B. The Person Who Will Attend
                  </h4>
                  <table className="w-full text-sm text-left border-collapse border border-gray-300">
                    <thead>
                      <tr className="bg-gray-100 print:bg-gray-100">
                        <th className="border border-gray-300 p-3 font-bold text-gray-700 w-1/4">Contact Type</th>
                        <th className="border border-gray-300 p-3 font-bold text-gray-700 w-1/4">Name</th>
                        <th className="border border-gray-300 p-3 font-bold text-gray-700 w-1/4">Designation</th>
                        <th className="border border-gray-300 p-3 font-bold text-gray-700 w-1/4">Mobile &amp; Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-gray-300 p-3 font-semibold text-gray-700 bg-gray-50 print:bg-transparent">Primary Contact</td>
                        <td className="border border-gray-300 p-3">{selectedApp.primaryContact?.name}</td>
                        <td className="border border-gray-300 p-3">{selectedApp.primaryContact?.designation}</td>
                        <td className="border border-gray-300 p-3">
                          {selectedApp.primaryContact?.mobile}<br />
                          <span className="text-blue-600 print:text-black">{selectedApp.primaryContact?.email}</span>
                        </td>
                      </tr>
                      {selectedApp.secondaryContact?.name && (
                        <tr>
                          <td className="border border-gray-300 p-3 font-semibold text-gray-700 bg-gray-50 print:bg-transparent">Secondary Contact</td>
                          <td className="border border-gray-300 p-3">{selectedApp.secondaryContact.name}</td>
                          <td className="border border-gray-300 p-3">{selectedApp.secondaryContact.designation || "N/A"}</td>
                          <td className="border border-gray-300 p-3">
                            {selectedApp.secondaryContact.mobile || "N/A"}<br />
                            <span className="text-blue-600 print:text-black">{selectedApp.secondaryContact.email || "N/A"}</span>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="print:break-inside-avoid">
                  <h4 className="flex items-center gap-2 text-lg font-black text-gray-900 mb-3 border-b-2 border-purple-500 pb-2 inline-block print:border-black">
                    <Package size={20} className="text-purple-600 print:text-black" /> C &amp; D. Sector &amp; Product Details
                  </h4>
                  <table className="w-full text-sm text-left border-collapse border border-gray-300">
                    <tbody>
                      <TabularRow label="C. Sector Track" value={<span className="font-bold text-[#004B87] print:text-black">{selectedApp.sectorTrack}</span>} />
                      <TabularRow label="D. Primary Product" value={`${selectedApp.primaryProduct?.description} (HS: ${selectedApp.primaryProduct?.hsCode})`} />
                      {selectedApp.additionalProducts?.some((p) => p.description) && (
                        <TabularRow
                          label="D. Additional Products"
                          value={
                            <ul className="list-disc pl-4 m-0">
                              {selectedApp.additionalProducts.map((p, i) => p.description && (
                                <li key={i}>{p.description} <span className="text-gray-500 print:text-gray-800">(HS: {p.hsCode})</span></li>
                              ))}
                            </ul>
                          }
                        />
                      )}
                      <TabularRow label="Made in MP?" value={selectedApp.madeInMp} />
                      <TabularRow label="Imported Inputs" value={selectedApp.importedInputs || "None"} />
                      <TabularRow label="Certifications Held" value={selectedApp.certifications?.length > 0 ? selectedApp.certifications.join(", ") : "None"} />
                    </tbody>
                  </table>
                </div>

                <div className="print:break-inside-avoid">
                  <h4 className="flex items-center gap-2 text-lg font-black text-gray-900 mb-3 border-b-2 border-blue-500 pb-2 inline-block print:border-black">
                    <Globe size={20} className="text-blue-500 print:text-black" /> E. The Market &amp; Buyer
                  </h4>
                  <table className="w-full text-sm text-left border-collapse border border-gray-300">
                    <tbody>
                      <TabularRow label="Target Market (1st Shipment)" value={selectedApp.targetMarket} />
                      <TabularRow label="Second Market" value={selectedApp.secondMarket || "N/A"} />
                      <TabularRow label="Buyer/Lead Status" value={selectedApp.buyerStatus} />
                      <TabularRow label="Past Export Experience" value={selectedApp.exportedBefore} />
                      <TabularRow label="Exports in FY 2025-26" value={selectedApp.exportsLastFy} />
                      <TabularRow label="Claimed FTA Preference?" value={selectedApp.claimedFtaBefore} />
                      <TabularRow label="Registered on Trade Connect?" value={selectedApp.tradeConnectRegistered || "N/A"} />
                      <TabularRow label="Status Holder Certificate?" value={selectedApp.statusHolder || "N/A"} />
                    </tbody>
                  </table>
                </div>

                <div className="bg-gray-50 border border-gray-300 p-6 rounded-xl print:border-black print:bg-white print:break-inside-avoid">
                  <h4 className="flex items-center gap-2 text-md font-bold text-gray-900 mb-2">
                    <MessageSquare size={18} className="text-gray-700 print:text-black" />
                    F. One Question: What is the one thing that has stopped you so far?
                  </h4>
                  <p className="text-sm font-medium text-gray-800 leading-relaxed italic pl-6 border-l-4 border-yellow-400 print:border-black">
                    &ldquo;{selectedApp.stoppingFactor}&rdquo;
                  </p>
                </div>

                {selectedApp.documents && selectedApp.documents.length > 0 && (
                  <div className="print:break-inside-avoid">
                    <h4 className="flex items-center gap-2 text-lg font-black text-gray-900 mb-3 border-b-2 border-slate-500 pb-2 inline-block print:border-black">
                      <FileText size={20} className="text-slate-600 print:text-black" /> G. Documents Uploaded
                    </h4>
                    <table className="w-full text-sm text-left border-collapse border border-gray-300">
                      <tbody>
                        {selectedApp.documents.map((doc, index) => (
                          <tr key={index} className="border-b border-gray-300">
                            <th className="w-1/3 bg-gray-50 border-r border-gray-300 p-3 text-gray-700 font-semibold align-middle print:bg-gray-100">
                              Document {index + 1}
                            </th>
                            <td className="w-2/3 p-3 text-gray-900 align-middle">
                              <a
                                href={doc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:text-blue-800 underline font-medium print:text-black print:no-underline"
                              >
                                {doc.name || `View File ${index + 1}`}
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const TabularRow = ({ label, value }) => (
  <tr className="border-b border-gray-300">
    <th className="w-1/3 bg-gray-50 border-r border-gray-300 p-3 text-gray-700 font-semibold align-top print:bg-gray-100">
      {label}
    </th>
    <td className="w-2/3 p-3 text-gray-900 align-top">{value}</td>
  </tr>
);