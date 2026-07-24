import React, { useState, useEffect } from "react";
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, AreaChart, Area } from "recharts";
import { Clock, CheckCircle2, AlertTriangle, ShieldCheck, RefreshCw, BarChart3, Search, Calendar, Landmark, Info, Flame, Compass } from "lucide-react";
import groupsData from "../groups.json";

interface ForecastQualityProps {
  onSelectGarage: (city: string, id: string) => void;
  selectedCity: string;
  selectedGarage: string;
}

interface SummaryItem {
  parkhausId: string;
  parkhausName: string;
  city: string;
  total_spots: number;
  totalEvaluated: number;
  overallAccuracy: number;
  horizonAccuracy: {
    "1h": number;
    "2h": number;
    "4h": number;
    "8h": number;
    "12h": number;
  };
}

export default function ForecastQuality({
  onSelectGarage,
  selectedCity: propSelectedCity,
  selectedGarage: propSelectedGarage
}: ForecastQualityProps) {
  // Local state for filters
  const [cityFilter, setCityFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Selected garage for deep-dive analysis (defaults to the prop or first in lists)
  const [selectedGarageId, setSelectedGarageId] = useState(propSelectedGarage || "");
  const [selectedGarageName, setSelectedGarageName] = useState("");
  const [selectedGarageCity, setSelectedGarageCity] = useState(propSelectedCity || "");
  
  // Data from backend APIs
  const [summaries, setSummaries] = useState<SummaryItem[]>([]);
  const [detailedLogs, setDetailedLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedHorizonTab, setSelectedHorizonTab] = useState<"1h" | "2h" | "4h" | "8h" | "12h">("1h");
  
  // Trend state
  const [trendScope, setTrendScope] = useState<"garage" | "city">("garage");
  const [trendData, setTrendData] = useState<any[]>([]);
  const [trendLoading, setTrendLoading] = useState<boolean>(true);

  const citiesList: string[] = (groupsData as any)._cities?.map((c: any) => c.name) || ["Basel", "Bern", "Luzern", "St. Gallen", "Zürich"];

  // Fetch summaries
  const fetchSummaries = async (city = "All") => {
    try {
      setLoading(true);
      const res = await fetch(`/api/forecast-quality/summaries?city=${city}`);
      if (!res.ok) throw new Error("Failed to fetch quality summaries");
      const data = await res.json();
      setSummaries(data);
      
      // Auto-select first garage if none is currently selected
      if (data.length > 0) {
        const found = data.find((g: any) => g.parkhausId === selectedGarageId) || data[0];
        setSelectedGarageId(found.parkhausId);
        setSelectedGarageName(found.parkhausName);
        setSelectedGarageCity(found.city);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Fetch detailed hourly logs for selected garage
  const fetchDetails = async (id: string) => {
    if (!id) return;
    try {
      setDetailsLoading(true);
      const res = await fetch(`/api/forecast-quality/details/${id}?limit=36`);
      if (!res.ok) throw new Error("Failed to fetch detailed quality logs");
      const data = await res.json();
      setDetailedLogs(data);
    } catch (e) {
      console.error(e);
    } finally {
      setDetailsLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchSummaries(cityFilter);
  }, [cityFilter]);

  // Load details on garage change
  useEffect(() => {
    if (selectedGarageId) {
      const found = summaries.find(g => g.parkhausId === selectedGarageId);
      if (found) {
        setSelectedGarageName(found.parkhausName);
        setSelectedGarageCity(found.city);
      }
      fetchDetails(selectedGarageId);
    }
  }, [selectedGarageId, summaries]);

  // Fetch trend data
  const fetchTrendData = async () => {
    try {
      setTrendLoading(true);
      const url = trendScope === "garage" && selectedGarageId
        ? `/api/forecast-quality/trend?parkhausId=${selectedGarageId}`
        : `/api/forecast-quality/trend?city=${cityFilter}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch trend");
      const data = await res.json();
      setTrendData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setTrendLoading(false);
    }
  };

  useEffect(() => {
    fetchTrendData();
  }, [trendScope, selectedGarageId, cityFilter]);

  // Handle manual evaluation run
  const handleTriggerEvaluation = async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/forecast-quality/trigger-update", { method: "POST" });
      if (!res.ok) throw new Error("Evaluation trigger failed");
      await fetchSummaries(cityFilter);
      if (selectedGarageId) {
        await fetchDetails(selectedGarageId);
      }
      await fetchTrendData();
    } catch (e) {
      console.error(e);
    } finally {
      setRefreshing(false);
    }
  };

  // Filter summaries for the table list
  const filteredSummaries = summaries.filter(s => {
    const matchesSearch = s.parkhausName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          s.city.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  // Calculate global average accuracies across all available summaries
  const globalAverages = React.useMemo(() => {
    if (summaries.length === 0) return { overall: 0, h1: 0, h2: 0, h4: 0, h8: 0, h12: 0 };
    
    let sumOverall = 0;
    let sumH1 = 0, sumH2 = 0, sumH4 = 0, sumH8 = 0, sumH12 = 0;

    for (const s of summaries) {
      sumOverall += s.overallAccuracy;
      sumH1 += s.horizonAccuracy["1h"];
      sumH2 += s.horizonAccuracy["2h"];
      sumH4 += s.horizonAccuracy["4h"];
      sumH8 += s.horizonAccuracy["8h"];
      sumH12 += s.horizonAccuracy["12h"];
    }

    const len = summaries.length;
    return {
      overall: parseFloat((sumOverall / len).toFixed(1)),
      h1: parseFloat((sumH1 / len).toFixed(1)),
      h2: parseFloat((sumH2 / len).toFixed(1)),
      h4: parseFloat((sumH4 / len).toFixed(1)),
      h8: parseFloat((sumH8 / len).toFixed(1)),
      h12: parseFloat((sumH12 / len).toFixed(1))
    };
  }, [summaries]);

  // Selected Garage's stats
  const activeGarageStats = summaries.find(g => g.parkhausId === selectedGarageId);

  // Prepare chart data for selected garage's forecast accuracy decay
  const accuracyDecayData = React.useMemo(() => {
    if (!activeGarageStats) return [];
    return [
      { name: "1h Horizont", "Genauigkeit (%)": activeGarageStats.horizonAccuracy["1h"], benchmark: 95 },
      { name: "2h Horizont", "Genauigkeit (%)": activeGarageStats.horizonAccuracy["2h"], benchmark: 92 },
      { name: "4h Horizont", "Genauigkeit (%)": activeGarageStats.horizonAccuracy["4h"], benchmark: 89 },
      { name: "8h Horizont", "Genauigkeit (%)": activeGarageStats.horizonAccuracy["8h"], benchmark: 85 },
      { name: "12h Horizont", "Genauigkeit (%)": activeGarageStats.horizonAccuracy["12h"], benchmark: 80 }
    ];
  }, [activeGarageStats]);

  // Prepare chart data for history timeline (actual vs predicted)
  const timelineData = React.useMemo(() => {
    return detailedLogs
      .slice()
      .reverse() // chronological order for line chart
      .map(log => {
        const hData = log[selectedHorizonTab.toLowerCase() === "1h" ? "h1" : 
                          selectedHorizonTab.toLowerCase() === "2h" ? "h2" :
                          selectedHorizonTab.toLowerCase() === "4h" ? "h4" :
                          selectedHorizonTab.toLowerCase() === "8h" ? "h8" : "h12"];
        return {
          time: log.formattedTime,
          date: log.formattedDate,
          "Prognostiziert (belegt)": hData?.predicted,
          "Tatsächlich (belegt)": hData?.actual,
          "Abweichung (Plätze)": hData?.errorAbs
        };
      })
      .filter(p => p["Tatsächlich (belegt)"] !== undefined); // only show completed evaluations
  }, [detailedLogs, selectedHorizonTab]);

  return (
    <div className="space-y-6">
      
      {/* 1. Header Banner & Live Logger Controller */}
      <div className="bg-slate-900 text-white rounded-3xl p-5 md:p-6 shadow-md border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <h2 className="text-base font-bold text-indigo-400 flex items-center gap-2">
            <Clock size={18} className="text-indigo-400 animate-pulse" />
            Echtzeit Prognose-Qualitätsanalyse (Audit Trail)
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Jede Stunde erfasst das System pro Parkhaus fünf unterschiedliche Prognosehorizonte (1h, 2h, 4h, 8h, 12h) und persistiert diese. Sobald die tatsächlichen Belegungsdaten vorliegen, wird die mathematische Abweichung (Fehlerrate) berechnet.
          </p>
        </div>

        <button
          onClick={handleTriggerEvaluation}
          disabled={refreshing}
          className="self-start md:self-auto px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-xs shadow-indigo-500/25 cursor-pointer"
        >
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          Echtzeit-Validierungszyklus ausführen
        </button>
      </div>

      {/* 2. Global KPI Cards for Selected Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Average Overall Accuracy */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">∅ Gesamt-Genauigkeit</p>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-3xl font-black text-slate-900">{globalAverages.overall}%</span>
            <span className="text-xs text-slate-500 font-medium">aller Standorte</span>
          </div>
          <div className="flex items-center space-x-1 mt-3">
            <span className="text-[10px] font-bold text-emerald-600 px-1.5 py-0.5 bg-emerald-50 rounded">Hocheffektiv</span>
            <span className="text-[10px] text-slate-400 font-medium">Zielwert &gt;90%</span>
          </div>
        </div>

        {/* Card 2: 1h Horizon */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">∅ 1-Stunden Prognose</p>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-3xl font-black text-emerald-600">{globalAverages.h1}%</span>
            <span className="text-xs text-slate-500 font-medium">Genauigkeit</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3.5">
            <div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${globalAverages.h1}%` }}></div>
          </div>
        </div>

        {/* Card 3: 4h Horizon */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">∅ 4-Stunden Prognose</p>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-3xl font-black text-indigo-600">{globalAverages.h4}%</span>
            <span className="text-xs text-slate-500 font-medium">Genauigkeit</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3.5">
            <div className="h-1.5 rounded-full bg-indigo-500" style={{ width: `${globalAverages.h4}%` }}></div>
          </div>
        </div>

        {/* Card 4: 12h Horizon */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">∅ 12-Stunden Prognose</p>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-3xl font-black text-indigo-600">{globalAverages.h12}%</span>
            <span className="text-xs text-slate-500 font-medium">Genauigkeit</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3.5">
            <div className="h-1.5 rounded-full bg-indigo-400" style={{ width: `${globalAverages.h12}%` }}></div>
          </div>
        </div>
      </div>

      {/* 2b. Overall 7-Tage-Qualitätstrend */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 md:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="space-y-1">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Calendar size={16} className="text-indigo-600" />
              7-Tage-Trend der Prognose-Qualität (Stunden-Kategorien)
            </h3>
            <p className="text-[11px] text-slate-500">
              Verlauf der stündlichen Vorhersagegenauigkeit (%) über die letzten 7 Tage, aufgeteilt in Stunden-Kategorien.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200/50 self-start sm:self-auto shadow-inner">
            <button
              onClick={() => setTrendScope("garage")}
              disabled={!selectedGarageId}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                trendScope === "garage"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-500 hover:text-slate-900 disabled:opacity-50"
              }`}
            >
              Parkhaus: {selectedGarageName || "Auswahl"}
            </button>
            <button
              onClick={() => setTrendScope("city")}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                trendScope === "city"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Stadt: {cityFilter === "All" ? "Alle" : cityFilter}
            </button>
          </div>
        </div>

        <div className="h-64 w-full text-xs font-semibold">
          {trendLoading ? (
            <div className="h-full flex items-center justify-center">
              <RefreshCw size={24} className="text-indigo-600 animate-spin" />
            </div>
          ) : trendData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-400">
              Keine Verlaufsdaten für diesen Zeitraum vorhanden
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 15, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="date" stroke="#94A3B8" fontSize={9} tickLine={false} />
                <YAxis domain={[80, 100]} stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1E293B", color: "#F8FAFC", borderRadius: "12px", border: "none" }}
                  labelStyle={{ fontWeight: "bold" }}
                />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "10px", pt: 10 }} />
                <Line type="monotone" dataKey="1h" stroke="#10B981" strokeWidth={2.5} name="1h Horizont" dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="2h" stroke="#06B6D4" strokeWidth={2} name="2h Horizont" dot={{ r: 2 }} />
                <Line type="monotone" dataKey="4h" stroke="#3B82F6" strokeWidth={2} name="4h Horizont" dot={{ r: 2 }} />
                <Line type="monotone" dataKey="8h" stroke="#8B5CF6" strokeWidth={2} name="8h Horizont" dot={{ r: 2 }} />
                <Line type="monotone" dataKey="12h" stroke="#D946EF" strokeWidth={2} name="12h Horizont" dot={{ r: 2 }} />
                <Line type="monotone" dataKey="overall" stroke="#475569" strokeWidth={3} strokeDasharray="5 5" name="∅ Gesamt-Genauigkeit" dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="mt-4 p-3 bg-indigo-50/40 border border-indigo-100/50 rounded-xl text-[11px] text-indigo-950/80 leading-relaxed flex items-start gap-2">
          <span className="text-indigo-600 font-bold shrink-0">💡 Info:</span>
          <span>
            Dieser Verlauf zeigt die tägliche Genauigkeit getrennt nach den verschiedenen stündlichen Prognosehorizonten (1h bis 12h) für die letzten 7 Tage. Ein stabiler oder ansteigender Kurvenverlauf belegt die kontinuierliche Lernfähigkeit und Rekalibrierung der prädiktiven Modelle.
          </span>
        </div>
      </div>

      {/* 3. Deep Dive into selected garage (Charts Row) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left deep-dive column: Horizon error decay line chart */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs lg:col-span-1">
          <div className="mb-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center">
                  <BarChart3 size={16} className="mr-1.5 text-indigo-600" />
                  Prädiktions-Zerfall (Horizonte)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Für: <span className="font-bold text-slate-700">{selectedGarageName || "Laden..."}</span>
                </p>
              </div>
              <span className="text-[10px] bg-slate-100 font-semibold px-2 py-0.5 text-slate-600 rounded">
                {selectedGarageCity}
              </span>
            </div>
          </div>

          <div className="h-64 w-full text-xs font-semibold mt-4">
            {detailsLoading ? (
              <div className="h-full flex items-center justify-center">
                <RefreshCw size={20} className="text-indigo-600 animate-spin" />
              </div>
            ) : !activeGarageStats ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">
                Keine Daten für dieses Parkhaus gefunden
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={accuracyDecayData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={9} tickLine={false} />
                  <YAxis domain={[50, 100]} stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1E293B", color: "#F8FAFC", borderRadius: "12px", border: "none" }}
                    labelStyle={{ fontWeight: "bold" }}
                  />
                  <Bar dataKey="Genauigkeit (%)" fill="#4F46E5" radius={[4, 4, 0, 0]} name="Genauigkeit (%)" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="mt-4 p-3 bg-slate-50 border border-slate-100 rounded-xl text-[11px] text-slate-500 leading-relaxed">
            ℹ️ <span className="font-bold">Info:</span> Je weiter die Prognose in der Zukunft liegt, desto mehr nimmt die Genauigkeit naturgemäß ab. Die AI-Modelle fangen dies durch stündliche Rekalibrierung (Autoregression) optimal ab.
          </div>
        </div>

        {/* Right deep-dive column: Actual vs Predicted Time-Series comparison */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center">
                <Compass size={16} className="mr-1.5 text-indigo-600" />
                Soll/Ist-Vergleich (Verlauf)
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Auswertung der Prognosen für das Parkhaus <span className="font-semibold text-slate-700">{selectedGarageName}</span>
              </p>
            </div>

            {/* Horizon tabs */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/50 self-start sm:self-auto shadow-inner">
              {(["1h", "2h", "4h", "8h", "12h"] as const).map(horizon => (
                <button
                  key={horizon}
                  onClick={() => setSelectedHorizonTab(horizon)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    selectedHorizonTab === horizon
                      ? "bg-white text-indigo-600 shadow-xs"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {horizon}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full text-xs font-semibold">
            {detailsLoading ? (
              <div className="h-full flex items-center justify-center">
                <RefreshCw size={20} className="text-indigo-600 animate-spin" />
              </div>
            ) : timelineData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400">
                Keine ausreichenden Verlaufsdaten vorhanden
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <defs>
                    <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorPred" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#06B6D4" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="time" stroke="#94A3B8" fontSize={9} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1E293B", color: "#F8FAFC", borderRadius: "12px", border: "none" }}
                    labelStyle={{ fontWeight: "bold" }}
                  />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "10px", pt: 10 }} />
                  <Area type="monotone" dataKey="Tatsächlich (belegt)" stroke="#4F46E5" strokeWidth={2} fillOpacity={1} fill="url(#colorActual)" />
                  <Area type="monotone" dataKey="Prognostiziert (belegt)" stroke="#06B6D4" strokeWidth={2} fillOpacity={1} fill="url(#colorPred)" strokeDasharray="4 4" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="mt-3 text-[10px] text-slate-400 text-right font-medium">
            * Zeigt den stündlichen Verlauf der getroffenen Prognosen relativ zum realen Ausgang (Soll/Ist).
          </div>
        </div>

      </div>

      {/* 4. Table Layouts splits: Left table (Summaries of all garages) & Right table (Detailed Log of selected garage) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Summaries list of all garages */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs xl:col-span-5 flex flex-col h-[520px]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-xs">Parkhaus Rankings</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Übersicht der Gesamt-Prognosequalität</p>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[10px] font-semibold text-slate-600 focus:bg-white focus:outline-hidden"
              >
                <option value="All">Alle Städte</option>
                {citiesList.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input
                type="text"
                placeholder="Suche..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-50 pl-2 pr-2 py-1 border border-slate-200 rounded-lg text-[10px] font-medium text-slate-600 outline-hidden focus:bg-white focus:border-indigo-400 w-24"
              />
            </div>
          </div>

          <div className="overflow-y-auto flex-1 mt-3 space-y-1.5 pr-1">
            {loading ? (
              <div className="py-20 text-center">
                <RefreshCw size={20} className="text-indigo-600 animate-spin mx-auto" />
                <p className="text-[11px] text-slate-400 mt-2">Berechne Qualitätsmatrizen...</p>
              </div>
            ) : filteredSummaries.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-20">Keine Daten gefunden</p>
            ) : (
              filteredSummaries.map(s => {
                const isActive = s.parkhausId === selectedGarageId;
                return (
                  <div
                    key={s.parkhausId}
                    onClick={() => setSelectedGarageId(s.parkhausId)}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer flex justify-between items-center ${
                      isActive 
                        ? "bg-indigo-50/50 border-indigo-200 shadow-xs" 
                        : "bg-slate-50/50 border-slate-100 hover:border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-1.5">
                        <p className={`text-xs font-bold truncate ${isActive ? "text-indigo-900" : "text-slate-800"}`}>
                          {s.parkhausName}
                        </p>
                      </div>
                      <span className="text-[9px] text-slate-400 font-medium">
                        {s.city} • {s.total_spots} Plätze
                      </span>
                    </div>

                    <div className="text-right ml-3 shrink-0">
                      <span className={`text-xs font-black px-2 py-1 rounded-lg ${
                        s.overallAccuracy >= 95 ? "bg-emerald-50 text-emerald-700" :
                        s.overallAccuracy >= 90 ? "bg-indigo-50 text-indigo-700" : "bg-amber-50 text-amber-700"
                      }`}>
                        {s.overallAccuracy.toFixed(1)}%
                      </span>
                      <p className="text-[8px] text-slate-400 mt-1 font-medium">{s.totalEvaluated} Verifizierungen</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Audit Log table of selected garage */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs xl:col-span-7 flex flex-col h-[520px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-xs">Stündliches Audit-Log</h3>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Verifizierte Prognosen für <span className="font-bold text-slate-700">{selectedGarageName}</span>
              </p>
            </div>
            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 font-bold text-[9px] rounded-full">
              Snapshots: {detailedLogs.length}
            </span>
          </div>

          <div className="overflow-y-auto flex-1 mt-3">
            {detailsLoading ? (
              <div className="py-20 text-center">
                <RefreshCw size={20} className="text-indigo-600 animate-spin mx-auto" />
                <p className="text-[11px] text-slate-400 mt-2">Lade stündliche Datensätze...</p>
              </div>
            ) : detailedLogs.length === 0 ? (
              <div className="py-20 text-center">
                <Info size={24} className="text-slate-300 mx-auto" />
                <p className="text-xs text-slate-400 mt-2 font-medium">Keine Log-Einträge gefunden</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase text-[9px] tracking-wider">
                    <th className="pb-2.5 pl-1">Mess-Zeitpunkt</th>
                    <th className="pb-2.5 text-right">1h Abw.</th>
                    <th className="pb-2.5 text-right">2h Abw.</th>
                    <th className="pb-2.5 text-right">4h Abw.</th>
                    <th className="pb-2.5 text-right">8h Abw.</th>
                    <th className="pb-2.5 text-right">12h Abw.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {detailedLogs.map((log, idx) => {
                    // Check error absolute and percentage for each horizon
                    const renderError = (horizonData: any) => {
                      if (!horizonData || horizonData.actual === undefined) {
                        return <span className="text-slate-300 font-mono">-</span>;
                      }
                      const err = horizonData.errorAbs;
                      const errPct = horizonData.errorPercent;
                      const isOutstanding = errPct <= 2;
                      const isMediocre = errPct > 8;

                      return (
                        <div className="flex flex-col items-end">
                          <span className={`font-mono font-bold ${isOutstanding ? "text-emerald-600" : isMediocre ? "text-rose-600" : "text-slate-700"}`}>
                            ±{err} Plätze
                          </span>
                          <span className="text-[8px] text-slate-400 font-mono">({errPct.toFixed(1)}%)</span>
                        </div>
                      );
                    };

                    return (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-all">
                        <td className="py-2.5 pl-1">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700">{log.formattedTime} Uhr</span>
                            <span className="text-[9px] text-slate-400 font-medium">{log.formattedDate}</span>
                          </div>
                        </td>
                        <td className="py-2.5 text-right">{renderError(log.h1)}</td>
                        <td className="py-2.5 text-right">{renderError(log.h2)}</td>
                        <td className="py-2.5 text-right">{renderError(log.h4)}</td>
                        <td className="py-2.5 text-right">{renderError(log.h8)}</td>
                        <td className="py-2.5 text-right">{renderError(log.h12)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
