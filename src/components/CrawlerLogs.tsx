import React, { useState, useEffect, useMemo } from "react";
import { LogEntry } from "../types";
import { getParkhausById } from "../utils/parkhausData.js";
import { 
  Terminal, 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  RefreshCw, 
  Search, 
  Database, 
  ShieldAlert, 
  CheckCircle, 
  Download, 
  Activity, 
  Sparkles, 
  Clock, 
  Power
} from "lucide-react";

export default function CrawlerLogs() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // Tab control
  const [activeTab, setActiveTab] = useState<"logs" | "sensors">("logs");

  // Filtering & Search states for LOGS
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("ALL"); // ALL, I, W, E
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [limit, setLimit] = useState<number>(200);

  // Sensor activity state
  const [statusMap, setStatusMap] = useState<Record<string, { active: boolean; lastMovement: string; reason: string }>>({});
  const [statusLoading, setStatusLoading] = useState<boolean>(true);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [sensorSearch, setSensorSearch] = useState<string>("");
  const [sensorFilter, setSensorFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);
  const [showToast, setShowToast] = useState<string | null>(null);

  // Fetch logs from our API endpoint
  const fetchLogs = async (silent: boolean = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/logs?limit=${limit}`);
      if (!res.ok) {
        throw new Error(`Fehler beim Laden der Logs: ${res.statusText}`);
      }
      const data = await res.json();
      setLogs(data);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Unbekannter Fehler");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Fetch sensor active status map
  const fetchStatusMap = async (silent: boolean = false) => {
    if (!silent) setStatusLoading(true);
    try {
      const res = await fetch("/api/parkhaeuser/status");
      if (!res.ok) {
        throw new Error(`Fehler beim Laden der Sensor-Zustände: ${res.statusText}`);
      }
      const data = await res.json();
      setStatusMap(data);
      setStatusError(null);
    } catch (err: any) {
      console.error(err);
      setStatusError(err.message || "Unbekannter Fehler");
    } finally {
      if (!silent) setStatusLoading(false);
    }
  };

  // Initial fetch on load
  useEffect(() => {
    fetchLogs();
    fetchStatusMap();
  }, [limit]);

  // Auto-refresh interval (every 10 seconds for whatever tab/state is active)
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(() => {
      fetchLogs(true);
      fetchStatusMap(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [autoRefresh, limit]);

  // Compute stats on ALL loaded logs
  const logStats = useMemo(() => {
    const counts = { info: 0, warning: 0, error: 0, total: logs.length };
    logs.forEach((log) => {
      if (log.severity === "E") counts.error++;
      else if (log.severity === "W") counts.warning++;
      else counts.info++;
    });
    return counts;
  }, [logs]);

  // Compute stats on sensors/garages
  const sensorStats = useMemo(() => {
    const entries = Object.entries(statusMap) as [string, { active: boolean; lastMovement: string; reason: string }][];
    const total = entries.length;
    const active = entries.filter(([_, value]) => value.active).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [statusMap]);

  // Filter logs based on search term and selected severity
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesSeverity = selectedSeverity === "ALL" || log.severity === selectedSeverity;
      const matchesSearch = log.text.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            log.severity.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            new Date(log.timestamp).toLocaleString().includes(searchTerm);
      return matchesSeverity && matchesSearch;
    });
  }, [logs, selectedSeverity, searchTerm]);

  // Filter sensors based on search and filter options
  const filteredSensors = useMemo(() => {
    // We want to combine the raw info of the parkhouses with their activity status
    // To do this, let's translate the statusMap into an array
    return (Object.entries(statusMap) as [string, { active: boolean; lastMovement: string; reason: string }][]).map(([id, details]) => {
      // Find matching metadata or fall back to parsed ID
      const ph = getParkhausById(id);
      const name = ph ? ph.name : id.replace(/^(basel|zuerich|bern|luzern|stgallen)parkhaus/, " ").trim();
      const city = ph ? ph.city : "Unbekannt";
      
      return {
        id,
        name: ph ? name : name.charAt(0).toUpperCase() + name.slice(1),
        city,
        active: details.active,
        lastMovement: details.lastMovement,
        reason: details.reason
      };
    }).filter((sensor) => {
      const matchesSearch = sensor.name.toLowerCase().includes(sensorSearch.toLowerCase()) || 
                            sensor.city.toLowerCase().includes(sensorSearch.toLowerCase());
      
      const matchesFilter = sensorFilter === "ALL" || 
                            (sensorFilter === "ACTIVE" && sensor.active) || 
                            (sensorFilter === "INACTIVE" && !sensor.active);
      
      return matchesSearch && matchesFilter;
    }).sort((a, b) => {
      // Show inactive ones first, then alphabetical
      if (a.active !== b.active) {
        return a.active ? 1 : -1;
      }
      return a.name.localeCompare(b.name);
    });
  }, [statusMap, sensorSearch, sensorFilter]);

  // Trigger sensor reactivation/movement simulation
  const handleReactivate = async (id: string, name: string) => {
    setReactivatingId(id);
    try {
      const res = await fetch(`/api/parkhaus/${id}/reaktivieren`, { method: "POST" });
      if (!res.ok) throw new Error("Fehler beim Reaktivieren");
      
      await fetchStatusMap(true);
      
      // Flash Toast
      setShowToast(`Erfolgreich! Bewegung für "${name}" registriert. Sensor ist wieder aktiv.`);
      setTimeout(() => setShowToast(null), 5000);
      
      // Also fetch logs to see the update
      fetchLogs(true);
    } catch (err: any) {
      console.error(err);
      alert(`Fehler beim Simulieren der Bewegung: ${err.message}`);
    } finally {
      setReactivatingId(null);
    }
  };

  // Helper to get formatted severity badge
  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case "E":
        return {
          bg: "bg-rose-500/10 border-rose-500/20 text-rose-500",
          text: "ERROR",
          icon: <AlertCircle size={12} className="shrink-0" />,
          rowBg: "hover:bg-rose-500/[0.02]"
        };
      case "W":
        return {
          bg: "bg-amber-500/10 border-amber-500/20 text-amber-500",
          text: "WARN",
          icon: <AlertTriangle size={12} className="shrink-0" />,
          rowBg: "hover:bg-amber-500/[0.02]"
        };
      default:
        return {
          bg: "bg-sky-500/10 border-sky-500/20 text-sky-400",
          text: "INFO",
          icon: <Info size={12} className="shrink-0" />,
          rowBg: "hover:bg-slate-400/[0.02]"
        };
    }
  };

  // Export logs to a text file
  const handleExport = () => {
    const rawText = filteredLogs.map(log => `[${log.timestamp}] [${log.severity}] ${log.text}`).join("\n");
    const blob = new Blob([rawText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `swiss-parkhaus-crawler-logs-${new Date().toISOString().substring(0, 10)}.log`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Helper for formatting relative times
  const formatRelativeTime = (isoString: string, isActive: boolean) => {
    if (!isoString) return "Keine Daten";
    const date = new Date(isoString);
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (!isActive) {
      return `Inaktiv (Keine Bewegung seit ${diffDays >= 1 ? `${diffDays} Tag(en)` : `${diffHours} Std.`})`;
    }

    if (diffMins < 1) return "Gerade eben";
    if (diffMins < 60) return `Vor ${diffMins} Min.`;
    if (diffHours < 24) return `Vor ${diffHours} Std.`;
    return `Vor ${diffDays} Tag(en)`;
  };

  return (
    <div className="space-y-6 relative">
      {/* Dynamic Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-emerald-500/30 text-slate-100 px-5 py-4 rounded-2xl shadow-2xl max-w-md flex items-start gap-3 animate-fade-in-up">
          <div className="w-6 h-6 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
            <CheckCircle size={14} />
          </div>
          <div>
            <p className="text-xs font-bold text-emerald-400">Sensor reaktiviert</p>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">{showToast}</p>
          </div>
        </div>
      )}

      {/* Overview Card */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 md:p-8 shadow-md border border-slate-800 flex flex-col md:flex-row gap-6 items-start justify-between">
        <div className="space-y-3 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-500/10 border border-sky-400/20 text-sky-400 text-[10px] font-bold uppercase tracking-wider rounded-full">
            <Terminal size={12} />
            System-Monitoring & Belegungsaudit
          </div>
          <h2 className="text-xl md:text-2xl font-black tracking-tight">
            Crawler & Sensor Audit-Log
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Echtzeit-Überwachung der Schweizer Parkhaus-Datenströme. Unser Crawler prüft kontinuierlich die Belegungssensoren. Parkhäuser, die **seit über 48 Stunden keine Belegungsänderung (Bewegung)** aufweisen, werden automatisch als inaktiv markiert und ausgeblendet. Sobald eine neue Aktivität registriert wird, kehren sie sofort dynamisch in die Ansicht zurück.
          </p>
        </div>
        <div className="flex gap-2 shrink-0 self-end md:self-auto">
          <button
            type="button"
            onClick={() => {
              fetchLogs();
              fetchStatusMap();
            }}
            disabled={loading || statusLoading}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 hover:border-slate-600 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading || statusLoading ? "animate-spin" : ""} />
            Aktualisieren
          </button>
        </div>
      </div>

      {/* Tab Selectors */}
      <div className="flex border-b border-slate-200 gap-1 select-none">
        <button
          onClick={() => setActiveTab("logs")}
          className={`px-5 py-3 text-xs md:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === "logs"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Terminal size={15} />
          System-Protokolle (Crawler Logs)
          <span className="ml-1 bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full text-[10px]">
            {logStats.total}
          </span>
        </button>
        <button
          onClick={() => setActiveTab("sensors")}
          className={`px-5 py-3 text-xs md:text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === "sensors"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Activity size={15} />
          Sensor-Zustände (48h Bewegungsaudit)
          {sensorStats.inactive > 0 && (
            <span className="ml-1 bg-amber-500 text-white font-black px-1.5 py-0.5 rounded-full text-[10px]">
              {sensorStats.inactive} inaktiv
            </span>
          )}
        </button>
      </div>

      {/* METRICS & VIEWS BASED ON ACTIVE TAB */}
      {activeTab === "logs" ? (
        <>
          {/* Logs Metrics Counter */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Count */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center gap-4">
              <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-700">
                <Database size={20} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ausgelesene Einträge</p>
                <p className="text-lg font-black text-slate-900 font-mono">{logStats.total}</p>
              </div>
            </div>

            {/* Info Count */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center gap-4">
              <div className="w-10 h-10 bg-sky-50 rounded-xl flex items-center justify-center text-sky-600">
                <Info size={20} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Erfolgreiche Events</p>
                <p className="text-lg font-black text-slate-900 font-mono">{logStats.info}</p>
              </div>
            </div>

            {/* Warning Count */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center gap-4">
              <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-600">
                <AlertTriangle size={20} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Warnungen</p>
                <p className={`text-lg font-black font-mono ${logStats.warning > 0 ? "text-amber-600" : "text-slate-900"}`}>
                  {logStats.warning}
                </p>
              </div>
            </div>

            {/* Error Count */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center gap-4">
              <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600">
                <AlertCircle size={20} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Verbindungsfehler</p>
                <p className={`text-lg font-black font-mono ${logStats.error > 0 ? "text-rose-600" : "text-slate-900"}`}>
                  {logStats.error}
                </p>
              </div>
            </div>
          </div>

          {/* Terminal Controls & Console Display */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Severity Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-2">Filter:</span>
                <button
                  onClick={() => setSelectedSeverity("ALL")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedSeverity === "ALL"
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Alle ({logStats.total})
                </button>
                <button
                  onClick={() => setSelectedSeverity("I")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    selectedSeverity === "I"
                      ? "bg-sky-600 text-white shadow-xs"
                      : "bg-sky-50 text-sky-700 hover:bg-sky-100"
                  }`}
                >
                  <Info size={13} />
                  Info ({logStats.info})
                </button>
                <button
                  onClick={() => setSelectedSeverity("W")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    selectedSeverity === "W"
                      ? "bg-amber-600 text-white shadow-xs"
                      : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                  }`}
                >
                  <AlertTriangle size={13} />
                  Warnung ({logStats.warning})
                </button>
                <button
                  onClick={() => setSelectedSeverity("E")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    selectedSeverity === "E"
                      ? "bg-rose-600 text-white shadow-xs"
                      : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                  }`}
                >
                  <AlertCircle size={13} />
                  Fehler ({logStats.error})
                </button>
              </div>

              {/* Search bar & export & Auto-Refresh */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Logmeldungen durchsuchen..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 pr-4 py-1.5 w-60 text-xs bg-slate-50 border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 rounded-xl"
                  />
                  <Search className="absolute left-2.5 top-2 text-slate-400" size={13} />
                </div>

                {/* Auto refresh toggle */}
                <label className="flex items-center space-x-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-600 select-none cursor-pointer hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                    className="rounded-sm border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="font-medium">Auto-Refresh (10s)</span>
                </label>

                {/* Limit selector */}
                <select
                  value={limit}
                  onChange={(e) => setLimit(parseInt(e.target.value))}
                  className="px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  <option value={50}>Letzte 50</option>
                  <option value={100}>Letzte 100</option>
                  <option value={200}>Letzte 200</option>
                  <option value={500}>Letzte 500</option>
                </select>

                {/* Export button */}
                <button
                  onClick={handleExport}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold flex items-center gap-1.5 rounded-xl cursor-pointer transition-all"
                  title="Gefilterte Logs als .log herunterladen"
                >
                  <Download size={13} />
                  Export
                </button>
              </div>
            </div>

            {/* Live Terminal Log Display */}
            <div className="bg-slate-950 border border-slate-900 rounded-2xl shadow-inner overflow-hidden font-mono text-xs text-slate-300">
              {/* Header Bar */}
              <div className="bg-slate-900 px-4 py-2 flex items-center justify-between border-b border-slate-950 text-slate-400 select-none text-[10px] font-bold">
                <div className="flex items-center space-x-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                  <span className="pl-2 tracking-wider text-slate-500 uppercase">SWISS-PLS-SCRAPER-DAEMON@CRAWLER01</span>
                </div>
                <div className="flex items-center space-x-3 text-[10px] font-mono">
                  <span className="text-emerald-500 animate-pulse">● SERVICE ONLINE</span>
                  <span>LINES: {filteredLogs.length}</span>
                </div>
              </div>

              {/* Console Output Area */}
              <div className="p-4 overflow-y-auto max-h-[500px] space-y-1 bg-slate-950">
                {loading && logs.length === 0 ? (
                  <div className="py-20 text-center space-y-3">
                    <RefreshCw className="animate-spin text-slate-500 mx-auto" size={24} />
                    <p className="text-slate-500">Lade Logeinträge aus der Datenbank...</p>
                  </div>
                ) : error ? (
                  <div className="py-20 text-center space-y-3">
                    <AlertCircle className="text-rose-500 mx-auto" size={24} />
                    <p className="text-rose-400 font-bold">Fehler beim Verbindungsaufbau</p>
                    <p className="text-slate-500 text-xs max-w-md mx-auto">{error}</p>
                    <button
                      onClick={() => fetchLogs()}
                      className="px-3 py-1 bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 rounded-lg text-xs"
                    >
                      Erneut versuchen
                    </button>
                  </div>
                ) : filteredLogs.length === 0 ? (
                  <div className="py-20 text-center space-y-2">
                    <Terminal className="text-slate-600 mx-auto" size={24} />
                    <p className="text-slate-500">Keine Log-Einträge gefunden, die den Suchkriterien entsprechen.</p>
                  </div>
                ) : (
                  filteredLogs.map((log, idx) => {
                    const sev = getSeverityStyle(log.severity);
                    return (
                      <div key={idx} className={`flex items-start gap-3 py-1 px-2 rounded-md font-mono ${sev.rowBg} transition-all`}>
                        {/* Date timestamp */}
                        <span className="text-slate-500 select-none shrink-0 text-[10px]">
                          {new Date(log.timestamp).toLocaleString("de-CH", {
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit"
                          })}
                        </span>
                        
                        {/* Severity label badge */}
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider uppercase inline-flex items-center gap-1 shrink-0 ${sev.bg}`}>
                          {sev.icon}
                          {sev.text}
                        </span>

                        {/* Log text content */}
                        <span className="text-slate-200 select-text break-all whitespace-pre-wrap leading-relaxed text-[11px]">
                          {log.text}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Sensors tab view */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Active count card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                  <Activity size={24} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Aktive Parkhäuser</h4>
                  <p className="text-2xl font-black text-slate-900 font-mono mt-0.5">{sensorStats.active}</p>
                </div>
              </div>
              <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
                Senden Belegungsdaten
              </span>
            </div>

            {/* Inactive count card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500">
                  <Power size={24} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Ausgeblendete Sensoren</h4>
                  <p className="text-2xl font-black text-amber-600 font-mono mt-0.5">{sensorStats.inactive}</p>
                </div>
              </div>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                sensorStats.inactive > 0 ? "bg-amber-100 text-amber-800 animate-pulse" : "bg-slate-100 text-slate-600"
              }`}>
                {sensorStats.inactive > 0 ? "Aktion erforderlich" : "Alles optimal"}
              </span>
            </div>

            {/* Inactive details explanation */}
            <div className="bg-indigo-900 text-indigo-100 rounded-2xl p-5 shadow-xs flex items-start gap-4 col-span-1 md:col-span-1">
              <ShieldAlert size={26} className="text-indigo-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-indigo-200">Automatische Filterung</h4>
                <p className="text-[10px] text-indigo-100 leading-relaxed">
                  Parkhäuser mit **mehr als 48h ohne Änderung** (z.B. defekter API-Sensor oder stillgelegtes Parkhaus) werden **automatisch gefiltert**, damit die Charts und Durchschnitte nicht verfälscht werden. Mit den Buttons unten können Sie **manuell Aktivität simulieren**!
                </p>
              </div>
            </div>
          </div>

          {/* Active / Inactive list filtering panel */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                  Parkhaus-Auditliste ({filteredSensors.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Prüfung der Sensor-Datenpunkte auf Bewegungsänderungen innerhalb der letzten 48 Stunden.
                </p>
              </div>

              {/* Filters & Search bar */}
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="relative flex-1 md:flex-initial">
                  <input
                    type="text"
                    placeholder="Parkhaus oder Stadt suchen..."
                    value={sensorSearch}
                    onChange={(e) => setSensorSearch(e.target.value)}
                    className="pl-8 pr-4 py-1.5 w-full md:w-60 text-xs bg-slate-50 border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 rounded-xl"
                  />
                  <Search className="absolute left-2.5 top-2.5 text-slate-400" size={13} />
                </div>

                <select
                  value={sensorFilter}
                  onChange={(e) => setSensorFilter(e.target.value as any)}
                  className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  <option value="ALL">Alle Sensoren ({sensorStats.total})</option>
                  <option value="ACTIVE">Nur Aktive ({sensorStats.active})</option>
                  <option value="INACTIVE">Nur Inaktive / Ausgeblendete ({sensorStats.inactive})</option>
                </select>
              </div>
            </div>

            {/* Status alert if there are inactive sensors */}
            {sensorStats.inactive > 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200/50 rounded-2xl flex items-start gap-3 text-amber-800">
                <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={16} />
                <div className="text-xs leading-relaxed">
                  <span className="font-bold">Achtung:</span> Folgende Parkhäuser sind derzeit <span className="font-bold underline">inaktiv</span> (keine Belegungsänderung in den letzten 48 Stunden) und wurden **automatisch aus allen Dashboards, Statistiken und Belegungskarten entfernt**:
                  <ul className="list-disc pl-5 mt-1.5 font-semibold text-[11px] grid grid-cols-1 sm:grid-cols-3 gap-1">
                    {filteredSensors.filter(s => !s.active).map(s => (
                      <li key={s.id}>{s.name} ({s.city})</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* List Table */}
            <div className="overflow-x-auto border border-slate-100 rounded-2xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-4">Parkhaus</th>
                    <th className="p-4">Stadt</th>
                    <th className="p-4">Letzte Aktivität</th>
                    <th className="p-4">Überwachungs-Status</th>
                    <th className="p-4 text-right">Aktion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {statusLoading && filteredSensors.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-20 text-center text-slate-400 font-medium">
                        <RefreshCw className="animate-spin text-slate-500 mx-auto mb-2" size={24} />
                        Prüfe Sensor-Aktivitäten...
                      </td>
                    </tr>
                  ) : statusError ? (
                    <tr>
                      <td colSpan={5} className="py-20 text-center text-rose-500 font-bold">
                        <AlertCircle className="mx-auto text-rose-400 mb-2" size={24} />
                        Fehler beim Einlesen: {statusError}
                      </td>
                    </tr>
                  ) : filteredSensors.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-20 text-center text-slate-400">
                        Keine Parkhäuser gefunden, die den Suchkriterien entsprechen.
                      </td>
                    </tr>
                  ) : (
                    filteredSensors.map((sensor) => {
                      return (
                        <tr 
                          key={sensor.id} 
                          className={`transition-all hover:bg-slate-50/50 ${
                            !sensor.active ? "bg-amber-50/10 hover:bg-amber-50/20" : ""
                          }`}
                        >
                          <td className="p-4 font-bold text-slate-900">
                            <div className="flex items-center gap-2">
                              <span>{sensor.name}</span>
                              {!sensor.active && (
                                <span className="text-[9px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded-md">
                                  Hingezogen
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-slate-600 font-medium">{sensor.city}</td>
                          <td className="p-4 text-slate-700 font-mono">
                            <div className="flex items-center gap-1.5">
                              <Clock size={12} className="text-slate-400" />
                              <span className={!sensor.active ? "text-amber-600 font-bold" : ""}>
                                {formatRelativeTime(sensor.lastMovement, sensor.active)}
                              </span>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <span className={`w-2.5 h-2.5 rounded-full ${
                                sensor.active ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                              }`} />
                              <span className={`font-semibold ${
                                sensor.active ? "text-emerald-700" : "text-amber-700"
                              }`}>
                                {sensor.active ? "Aktiv (Sichtbar)" : "Inaktiv (Ausgeblendet)"}
                              </span>
                            </div>
                          </td>
                          <td className="p-4 text-right">
                            {sensor.active ? (
                              <button
                                disabled
                                className="px-3 py-1 bg-slate-100 text-slate-400 border border-slate-200/50 rounded-lg font-medium cursor-not-allowed text-[11px]"
                              >
                                Aktiv
                              </button>
                            ) : (
                              <button
                                onClick={() => handleReactivate(sensor.id, sensor.name)}
                                disabled={reactivatingId === sensor.id}
                                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs hover:shadow-md cursor-pointer transition-all text-[11px] flex items-center gap-1.5 inline-flex"
                              >
                                {reactivatingId === sensor.id ? (
                                  <>
                                    <RefreshCw size={11} className="animate-spin" />
                                    Aktivierung...
                                  </>
                                ) : (
                                  <>
                                    <Sparkles size={11} />
                                    Bewegung simulieren
                                  </>
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Info footer box */}
      <div className="p-5 bg-indigo-50 border border-indigo-100 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldAlert className="text-indigo-600 shrink-0" size={24} />
          <div>
            <h4 className="text-xs font-bold text-indigo-900">Datenintegrität & Sensorausfälle</h4>
            <p className="text-[10px] text-indigo-700 leading-relaxed max-w-2xl">
              Um Fehlberechnungen bei den KI-Trendanalysen und Prognosen vorzubeugen, blockiert unser Datenkern alle Parkhäuser, deren Belegungsdaten über 48 Stunden statisch bleiben. Ein Klick auf <span className="font-bold italic">"Bewegung simulieren"</span> speist eine neue Belegungsänderung ein und holt das jeweilige Parkhaus sofort zurück in die Berechnungen.
            </p>
          </div>
        </div>
        <div className="bg-indigo-600/10 px-3 py-1 rounded-xl border border-indigo-500/15 text-[10px] text-indigo-800 font-mono font-bold">
          Echtzeit Auditschleife
        </div>
      </div>
    </div>
  );
}
