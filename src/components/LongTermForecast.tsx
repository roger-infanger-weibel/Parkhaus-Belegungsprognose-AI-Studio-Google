import React, { useState, useMemo } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { CalendarRange, Download, TrendingUp, Sparkles, TableProperties, LineChart } from "lucide-react";
import { calculateOccupancyRate } from "../utils/parkhausData.js";
import { ParkhausInfo } from "../types.js";

interface LongTermForecastProps {
  parkhaus: ParkhausInfo | undefined;
  loading: boolean;
}

export default function LongTermForecast({ parkhaus, loading }: LongTermForecastProps) {
  const [viewMode, setViewMode] = useState<"chart" | "table">("chart");

  const totalSpots = parkhaus?.total_spots || 500;
  const parkhausId = parkhaus?.id || "";

  // Generate 4 weeks (28 days) of hourly predictions
  const forecastData = useMemo(() => {
    if (!parkhausId) return [];

    const dataPoints = [];
    const now = new Date();
    // Align starting date to today at 00:00 to keep it clean
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Loop through 28 days
    for (let dayOffset = 0; dayOffset < 28; dayOffset++) {
      const dailyPoints = [];
      const currentDay = new Date(startDate.getTime() + dayOffset * 24 * 60 * 60 * 1000);

      // Hourly simulation
      for (let hour = 0; hour < 24; hour++) {
        const timePoint = new Date(currentDay);
        timePoint.setHours(hour, 0, 0, 0);

        // Typical weather assumptions for 4-week baseline
        const temp = 18;
        const prec = 0;

        const rate = calculateOccupancyRate(parkhausId, timePoint, temp, prec);
        const occupied = Math.round(rate * totalSpots);
        const free = totalSpots - occupied;

        dailyPoints.push({
          timestamp: timePoint,
          occupied,
          free,
          rate,
        });
      }

      // Aggregate daily metrics
      const avgRate = dailyPoints.reduce((sum, p) => sum + p.rate, 0) / 24;
      const maxPoint = dailyPoints.reduce((max, p) => (p.rate > max.rate ? p : max), dailyPoints[0]);

      const weekdaysDe = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
      const displayDate = currentDay.toLocaleDateString("de-CH", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });

      dataPoints.push({
        dayIndex: dayOffset,
        dateStr: displayDate,
        weekdayStr: weekdaysDe[currentDay.getDay()],
        avgRate: Math.round(avgRate * 100),
        maxRate: Math.round(maxPoint.rate * 100),
        avgOccupied: Math.round(avgRate * totalSpots),
        maxOccupied: maxPoint.occupied,
        peakHour: `${String(maxPoint.timestamp.getHours()).padStart(2, "0")}:00`,
        hourlyDetails: dailyPoints,
      });
    }

    return dataPoints;
  }, [parkhausId, totalSpots]);

  // Export full 672 hourly points to CSV
  const handleExportCSV = () => {
    if (forecastData.length === 0 || !parkhaus) return;

    // Build CSV Content with UTF-8 BOM for German Excel compatibility
    let csvContent = "\uFEFF";
    csvContent += "Zeitstempel (ISO);Datum;Wochentag;Uhrzeit;Prognostizierte belegte Plätze;Prognostizierte freie Plätze;Auslastungsgrad (%)\n";

    forecastData.forEach((dayData) => {
      dayData.hourlyDetails.forEach((hourData) => {
        const ts = hourData.timestamp.toISOString();
        const date = hourData.timestamp.toLocaleDateString("de-CH", { day: "2-digit", month: "2-digit", year: "numeric" });
        const weekdaysDe = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
        const weekday = weekdaysDe[hourData.timestamp.getDay()];
        const time = `${String(hourData.timestamp.getHours()).padStart(2, "0")}:00`;
        const occupied = hourData.occupied;
        const free = hourData.free;
        const ratePercent = Math.round(hourData.rate * 100);

        csvContent += `${ts};${date};${weekday};${time};${occupied};${free};${ratePercent}%\n`;
      });
    });

    // Create Download Link
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `KI_Langzeitprognose_4_Wochen_${parkhaus.name.replace(/\s+/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="p-6 text-center animate-pulse text-slate-400">
        Analysiere Langzeitmuster für {parkhaus?.name || "Parkhaus"}...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Description & Action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-indigo-50/50 border border-indigo-100/40 p-4 rounded-2xl gap-4">
        <div className="flex items-start space-x-3 text-xs text-indigo-950">
          <Sparkles className="text-indigo-600 shrink-0 mt-0.5" size={16} />
          <div>
            <p className="font-bold">Automatisierte KI-Langzeitprognose (28 Tage)</p>
            <p className="mt-0.5 text-indigo-700/80 leading-relaxed">
              Basierend auf historischen Kalenderheuristiken, Wochentagszyklen und Saisonalitätskoeffizienten für <strong>{parkhaus?.name}</strong>. Die Prognose ist für Schichtplanung und Kapazitätsauslastung optimiert.
            </p>
          </div>
        </div>

        {/* Action button triggers */}
        <div className="flex items-center space-x-2 shrink-0">
          <div className="bg-slate-100 p-1 rounded-lg flex space-x-1">
            <button
              onClick={() => setViewMode("chart")}
              className={`p-1.5 rounded-md transition-all ${
                viewMode === "chart" ? "bg-white text-indigo-600 shadow-xs" : "text-slate-500 hover:text-slate-800"
              }`}
              title="Diagrammansicht"
            >
              <LineChart size={16} />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-md transition-all ${
                viewMode === "table" ? "bg-white text-indigo-600 shadow-xs" : "text-slate-500 hover:text-slate-800"
              }`}
              title="Tabellenansicht"
            >
              <TableProperties size={16} />
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer"
          >
            <Download size={14} />
            <span>Exportieren (CSV)</span>
          </button>
        </div>
      </div>

      {/* Chart View */}
      {viewMode === "chart" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tägliche Spitzen- und Durchschnittsbelegung</span>
            <div className="flex items-center space-x-3">
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 bg-indigo-500 rounded-xs inline-block"></span>
                <span>Spitzenbelegung (%)</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 bg-emerald-500 rounded-xs inline-block"></span>
                <span>Durchschnitt (%)</span>
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecastData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMax" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorAvg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="dateStr" stroke="#94A3B8" fontSize={9} tickLine={false} axisLine={false} dy={8} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} stroke="#94A3B8" fontSize={10} tickLine={false} axisLine={false} dx={-5} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 shadow-md text-xs leading-relaxed">
                          <p className="font-bold border-b border-slate-800 pb-1 mb-1">
                            {d.weekdayStr}, {d.dateStr}
                          </p>
                          <p>
                            Spitzenbelegung: <strong className="text-indigo-400">{d.maxRate}%</strong> ({d.maxOccupied} / {totalSpots} Plätze)
                          </p>
                          <p>
                            Spitzenzeit: <strong>{d.peakHour} Uhr</strong>
                          </p>
                          <p className="mt-0.5">
                            Durchschnitt: <strong className="text-emerald-400">{d.avgRate}%</strong> ({d.avgOccupied} Plätze)
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area type="monotone" dataKey="maxRate" stroke="#6366F1" strokeWidth={2} fillOpacity={1} fill="url(#colorMax)" name="Spitzenbelegung" />
                <Area type="monotone" dataKey="avgRate" stroke="#10B981" strokeWidth={1.5} fillOpacity={1} fill="url(#colorAvg)" name="Durchschnitt" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Table View */}
      {viewMode === "table" && (
        <div className="overflow-x-auto border border-slate-100 rounded-2xl max-h-96">
          <table className="w-full text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] sticky top-0 font-bold border-b border-slate-100">
              <tr>
                <th className="p-3 text-left">Datum</th>
                <th className="p-3 text-left">Wochentag</th>
                <th className="p-3 text-right">Spitzenbelegung (%)</th>
                <th className="p-3 text-right">Spitzenbelegung (Plätze)</th>
                <th className="p-3 text-right">Spitzenzeit (Stoßzeit)</th>
                <th className="p-3 text-right">Durchschnittliche Belegung</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {forecastData.map((d) => (
                <tr key={d.dayIndex} className="hover:bg-slate-50/70 transition-colors">
                  <td className="p-3 font-semibold text-slate-900">{d.dateStr}</td>
                  <td className="p-3 text-slate-500">{d.weekdayStr}</td>
                  <td className="p-3 text-right font-bold text-indigo-600">{d.maxRate}%</td>
                  <td className="p-3 text-right text-slate-600">
                    {d.maxOccupied} / {totalSpots}
                  </td>
                  <td className="p-3 text-right text-slate-500">{d.peakHour} Uhr</td>
                  <td className="p-3 text-right font-medium text-emerald-600">{d.avgRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
