"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search, Eye, X, Building2, User, LayoutGrid, Package,
  Globe, MessageSquare, Download, RefreshCw, FileText,
  FileSpreadsheet, Users, HelpCircle, CheckCircle2, Clock,
  Mail, Phone, MapPin
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("applications"); // "applications" | "participants" | "queries"

  // Data states
  const [applications, setApplications] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [queries, setQueries] = useState([]);

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedApp, setSelectedApp] = useState(null);
  const [updatingQueryId, setUpdatingQueryId] = useState(null);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [appRes, partRes, queryRes] = await Promise.allSettled([
        fetch(`${API_BASE}/fta/apply`).then((r) => r.json()),
        fetch(`${API_BASE}/fta/cohort/participants`).then((r) => r.json()),
        fetch(`${API_BASE}/fta/cohort/helpdesk`).then((r) => r.json()),
      ]);

      if (appRes.status === "fulfilled" && appRes.value?.success) {
        setApplications(appRes.value.data || []);
      }
      if (partRes.status === "fulfilled" && partRes.value?.success) {
        setParticipants(partRes.value.data || []);
      }
      if (queryRes.status === "fulfilled" && queryRes.value?.success) {
        setQueries(queryRes.value.data || []);
      }
    } catch (error) {
      console.error("Error fetching admin data:", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Toggle Help Desk Query Status (Pending <-> Resolved)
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

  // --- FILTERS ---
  const term = searchTerm.toLowerCase();

  const filteredApps = applications.filter((app) =>
    app.firmName?.toLowerCase().includes(term) ||
    app.referenceNumber?.toLowerCase().includes(term) ||
    app.sectorTrack?.toLowerCase().includes(term)
  );

  const filteredParticipants = participants.filter((p) =>
    p.name?.toLowerCase().includes(term) ||
    p.email?.toLowerCase().includes(term) ||
    p.organizationName?.toLowerCase().includes(term) ||
    p.mobile?.toLowerCase().includes(term) ||
    p.designation?.toLowerCase().includes(term)
  );

  const filteredQueries = queries.filter((q) =>
    q.name?.toLowerCase().includes(term) ||
    q.email?.toLowerCase().includes(term) ||
    q.organizationName?.toLowerCase().includes(term) ||
    q.query?.toLowerCase().includes(term) ||
    q.status?.toLowerCase().includes(term)
  );

  const handleDownloadPDF = () => {
    window.print();
  };

  // --- CSV EXPORT HELPER ---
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
      const headers = ["Registered Date", "Name", "Email", "Mobile", "Organization", "Designation", "Address", "Cohort"];
      const rows = filteredParticipants.map((p) => [
        new Date(p.createdAt).toLocaleDateString("en-IN"),
        p.name, p.email, p.mobile, p.organizationName, p.designation, p.address, p.cohort || "Cohort 1"
      ]);
      downloadCSV(headers, rows, "FTA_Cohort_Participants.csv");
    } else {
      const headers = ["Date", "Participant Name", "Organization", "Email", "Query", "Status"];
      const rows = filteredQueries.map((q) => [
        new Date(q.createdAt).toLocaleString("en-IN"),
        q.name, q.organizationName, q.email, q.query, q.status || "Pending"
      ]);
      downloadCSV(headers, rows, "FTA_Helpdesk_Queries.csv");
    }
  };

  const pendingQueriesCount = queries.filter((q) => q.status !== "Resolved").length;

  return (
    <div className={`min-h-screen bg-gray-50 text-gray-900 font-sans ${selectedApp ? "print:bg-white" : ""}`}>
      {/* TOP NAVIGATION */}
      <header className="bg-[#004B87] text-white px-6 py-4 shadow-md flex justify-between items-center print:hidden">
        <div className="flex items-center gap-3">
          <Building2 size={24} className="text-white" />
          <h1 className="font-black text-xl tracking-wide uppercase">FTA Admin Portal</h1>
        </div>
        <Link href="/" className="text-white/80 hover:text-white font-medium text-sm transition-colors flex items-center gap-2">
          <Globe size={16} /> Go to Website
        </Link>
      </header>

      {/* MAIN DASHBOARD */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 print:hidden">
        {/* HEADER + ACTION BAR */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h2 className="text-3xl font-black text-gray-900 tracking-tight">
              {activeTab === "applications" && "Applications Dashboard"}
              {activeTab === "participants" && "Cohort Participants"}
              {activeTab === "queries" && "Cohort Help Desk Queries"}
            </h2>
            <p className="text-gray-500 mt-1 font-medium">
              {activeTab === "applications" && "Review and manage FTA Accelerator enrollments"}
              {activeTab === "participants" && "Registered Cohort 1 participants with dashboard access"}
              {activeTab === "queries" && "Export & FTA queries submitted from the participant dashboard"}
            </p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white font-bold text-sm rounded-lg hover:bg-emerald-700 transition-colors shadow-sm whitespace-nowrap"
            >
              <FileSpreadsheet size={18} /> Export CSV
            </button>

            <div className="relative w-full md:w-[260px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder={
                  activeTab === "applications"
                    ? "Search Firm, Ref, Sector..."
                    : activeTab === "participants"
                    ? "Search Name, Org, Email..."
                    : "Search Query, Name, Status..."
                }
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#004B87] shadow-sm text-sm"
              />
            </div>

            <button
              onClick={fetchAllData}
              className="p-2.5 bg-white border border-gray-200 rounded-lg text-gray-600 hover:text-[#004B87] hover:bg-gray-50 shadow-sm transition-all shrink-0"
              title="Refresh All Data"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-200 pb-3">
          <button
            onClick={() => { setActiveTab("applications"); setSearchTerm(""); }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${
              activeTab === "applications"
                ? "bg-[#004B87] text-white shadow-sm"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            <FileText size={16} />
            Applications
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === "applications" ? "bg-white/20 text-white" : "bg-gray-100 text-gray-700"}`}>
              {applications.length}
            </span>
          </button>

          <button
            onClick={() => { setActiveTab("participants"); setSearchTerm(""); }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${
              activeTab === "participants"
                ? "bg-[#004B87] text-white shadow-sm"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            <Users size={16} />
            Cohort Participants
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === "participants" ? "bg-white/20 text-white" : "bg-gray-100 text-gray-700"}`}>
              {participants.length}
            </span>
          </button>

          <button
            onClick={() => { setActiveTab("queries"); setSearchTerm(""); }}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${
              activeTab === "queries"
                ? "bg-[#004B87] text-white shadow-sm"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            <HelpCircle size={16} />
            Help Desk Queries
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === "queries" ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"}`}>
              {queries.length} {pendingQueriesCount > 0 ? `(${pendingQueriesCount} open)` : ""}
            </span>
          </button>
        </div>

        {/* ================= TAB 1: APPLICATIONS ================= */}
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
                    <tr>
                      <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                        <div className="flex flex-col items-center justify-center">
                          <RefreshCw size={32} className="animate-spin text-[#004B87] mb-3" />
                          <p className="font-medium">Loading applications...</p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredApps.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-12 text-center text-gray-500 font-medium">
                        No applications found.
                      </td>
                    </tr>
                  ) : (
                    filteredApps.map((app) => (
                      <tr key={app._id} className="hover:bg-gray-50 transition-colors group">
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

        {/* ================= TAB 2: COHORT PARTICIPANTS ================= */}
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
                    <tr>
                      <td colSpan="6" className="px-6 py-12 text-center text-gray-500">
                        <RefreshCw size={28} className="animate-spin text-[#004B87] mx-auto mb-2" />
                        Loading participants...
                      </td>
                    </tr>
                  ) : filteredParticipants.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-12 text-center text-gray-500 font-medium">
                        No Cohort participants registered yet.
                      </td>
                    </tr>
                  ) : (
                    filteredParticipants.map((p) => (
                      <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-bold text-gray-900 text-sm m-0">{p.name}</p>
                        </td>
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
                        <td className="px-6 py-4 text-xs text-gray-600 max-w-[240px]">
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

        {/* ================= TAB 3: COHORT HELP DESK QUERIES ================= */}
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
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center text-gray-500">
                        <RefreshCw size={28} className="animate-spin text-[#004B87] mx-auto mb-2" />
                        Loading queries...
                      </td>
                    </tr>
                  ) : filteredQueries.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center text-gray-500 font-medium">
                        No help desk queries found.
                      </td>
                    </tr>
                  ) : (
                    filteredQueries.map((q) => {
                      const isResolved = q.status === "Resolved";
                      return (
                        <tr key={q._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-xs text-gray-600 whitespace-nowrap align-top">
                            {new Date(q.createdAt).toLocaleString("en-IN", {
                              day: "2-digit", month: "short", year: "numeric",
                              hour: "2-digit", minute: "2-digit"
                            })}
                          </td>
                          <td className="px-6 py-4 align-top">
                            <p className="font-bold text-gray-900 text-sm m-0">{q.name}</p>
                            <p className="text-xs text-gray-600 m-0 mt-0.5">{q.organizationName}</p>
                            <a href={`mailto:${q.email}`} className="text-xs text-blue-600 hover:underline">
                              {q.email}
                            </a>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-800 max-w-md align-top leading-relaxed">
                            {q.query}
                          </td>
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
                              {updatingQueryId === q._id
                                ? "Updating..."
                                : isResolved
                                ? "Reopen"
                                : "Mark Resolved"}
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
      </main>

      {/* FULL DETAILS MODAL (STRICT A-G SEQUENCE & PRINT READY) */}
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
                  onClick={handleDownloadPDF}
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
                {/* A. Firm Details Table */}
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

                {/* B. Contact Information Table */}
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

                {/* C & D. Sector & Product Table */}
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

                {/* E. Market Readiness Table */}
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

                {/* F. Final Question */}
                <div className="bg-gray-50 border border-gray-300 p-6 rounded-xl print:border-black print:bg-white print:break-inside-avoid">
                  <h4 className="flex items-center gap-2 text-md font-bold text-gray-900 mb-2">
                    <MessageSquare size={18} className="text-gray-700 print:text-black" />
                    F. One Question: What is the one thing that has stopped you so far?
                  </h4>
                  <p className="text-sm font-medium text-gray-800 leading-relaxed italic pl-6 border-l-4 border-yellow-400 print:border-black">
                    &ldquo;{selectedApp.stoppingFactor}&rdquo;
                  </p>
                </div>

                {/* G. UPLOADED DOCUMENTS TABLE */}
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
    <td className="w-2/3 p-3 text-gray-900 align-top">
      {value}
    </td>
  </tr>
);