import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { OccupancyPoint, ForecastPoint, SaxOverview } from "../types.js";
import { Grid, CalendarDays, Clock, HelpCircle, Download, GitFork, Cpu } from "lucide-react";
import { getLocalEvents, getEventBonusForTimestamp } from "../utils/eventsData.js";

interface OccupancyHeatmapProps {
  history: OccupancyPoint[];
  forecast: ForecastPoint[];
  saxData: SaxOverview | null;
  loading: boolean;
  mode?: "weekly" | "hourly";
  hideHeader?: boolean;
  city?: string;
  selectedGarageId?: string;
}

export default function OccupancyHeatmap({ history, forecast, saxData, loading, mode, hideHeader, city, selectedGarageId }: OccupancyHeatmapProps) {
  const [activeTab, setActiveTab] = useState<"weekly" | "hourly">("hourly");
  const [showTechnicalDetails, setShowTechnicalDetails] = useState<boolean>(false);
  const currentTab = mode || activeTab;

  const events = React.useMemo(() => {
    if (!city) return [];
    return getLocalEvents(city);
  }, [city]);

  const exportToCSV = () => {
    const rows = [
      ["Zeitpunkt (Europe/Zurich)", "Typ", "Auslastung (%)", "Freie Plätze", "Belegte Plätze"]
    ];

    const sortedHist = [...history].sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());
    sortedHist.forEach(pt => {
      const dateStr = new Date(pt.ts).toLocaleString("de-CH", { timeZone: "Europe/Zurich" });
      const totalSpots = pt.total_spots || 500;
      const free = Math.max(0, totalSpots - pt.occupied_spots);
      rows.push([
        dateStr,
        "Ist-Wert (Sensor)",
        `${Math.round(pt.occupancy_rate * 100)}`,
        `${free}`,
        `${pt.occupied_spots}`
      ]);
    });

    forecast.forEach(pt => {
      const dateStr = new Date(pt.ts).toLocaleString("de-CH", { timeZone: "Europe/Zurich" });
      const free = Math.max(0, pt.total_spots - pt.predicted_occupied_spots);
      rows.push([
        dateStr,
        "KI-Prognose",
        `${Math.round((pt.predicted_occupied_spots / pt.total_spots) * 100)}`,
        `${free}`,
        `${pt.predicted_occupied_spots}`
      ]);
    });

    const csvContent = "\uFEFF" + rows.map(e => e.map(val => `"${val}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Belegungsdaten_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-xs animate-pulse">
        <div className="h-6 w-56 bg-slate-100 rounded-md"></div>
        <div className="h-60 bg-slate-50 rounded-2xl mt-6"></div>
      </div>
    );
  }

  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const weekdaysDeAbbr = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  const weekdaysDeFull = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

  // Continuous color gradient helper (0: green -> 50: yellow -> 100: red)
  function getBadgeStyle(percent: number, isForecast: boolean = false) {
    const val = Math.max(0, Math.min(Math.round(percent), 100));
    let r, g, b;

    if (val <= 50) {
      const t = val / 50.0;
      r = Math.round(46 + (241 - 46) * t);
      g = Math.round(204 + (196 - 204) * t);
      b = Math.round(113 + (15 - 113) * t);
    } else {
      const t = (val - 50.0) / 50.0;
      r = Math.round(241 + (231 - 241) * t);
      g = Math.round(196 + (76 - 196) * t);
      b = Math.round(15 + (60 - 15) * t);
    }

    return {
      backgroundColor: `rgb(${r}, ${g}, ${b})`,
      color: "#FFFFFF",
      border: "none",
      boxShadow: isForecast
        ? "0 0 0 2px #FFFFFF, 0 0 0 4.5px #EF4444, 0 2px 4px rgba(239, 68, 68, 0.3)"
        : "none",
    };
  }

  // Helper to extract date parts consistently in Europe/Zurich timezone
  function getSwissDateParts(dateOrStr: Date | string) {
    const date = typeof dateOrStr === "string" ? new Date(dateOrStr) : dateOrStr;
    const formatter = new Intl.DateTimeFormat("de-CH", {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      hour12: false,
      timeZone: "Europe/Zurich"
    });
    
    const parts = formatter.formatToParts(date);
    const partMap: Record<string, string> = {};
    parts.forEach(p => {
      partMap[p.type] = p.value;
    });
    
    const weekdayShort = partMap.weekday || "Mo";
    const weekdayClean = weekdayShort.replace(".", "");
    const day = partMap.day || "01";
    const month = partMap.month || "01";
    const hour = partMap.hour || "00";
    
    return {
      dayStr: `${day}.${month}.`,
      weekdayAbbr: weekdayClean,
      hourStr: hour.padStart(2, "0"),
      key: `${weekdayClean} ${day}.${month}.`
    };
  }

  // ==========================================
  // MATRIX 1: Tägliche Durchschnittswerte (Weekly Matrix)
  // ==========================================
  // Calculate average occupancy rate for each (weekday, hour) based on history data
  const weeklyMatrix: Record<string, Record<string, { sum: number; count: number }>> = {};
  weekdaysDeAbbr.forEach((day) => {
    weeklyMatrix[day] = {};
    hours.forEach((h) => {
      weeklyMatrix[day][h] = { sum: 0, count: 0 };
    });
  });

  history.forEach((pt) => {
    const { weekdayAbbr, hourStr } = getSwissDateParts(pt.ts);

    if (weeklyMatrix[weekdayAbbr] && weeklyMatrix[weekdayAbbr][hourStr]) {
      weeklyMatrix[weekdayAbbr][hourStr].sum += pt.occupancy_rate;
      weeklyMatrix[weekdayAbbr][hourStr].count += 1;
    }
  });

  // ==========================================
  // MATRIX 2: Stündliche Werte (Hourly Matrix for last 48h + forecasts)
  // ==========================================
  // Build rows of (dateString, weekdayAbbr) and columns of hours
  const hourlyRows: Record<string, { weekday: string; points: Record<string, { value: number; isForecast: boolean; ts?: string }> }> = {};

  // Helper to add a point to our hourly rows
  const addHourlyPoint = (ts: string, rate: number, isForecast: boolean) => {
    const { key, weekdayAbbr, hourStr } = getSwissDateParts(ts);

    if (!hourlyRows[key]) {
      hourlyRows[key] = { weekday: weekdayAbbr, points: {} };
    }
    // Only set if not already set (keep first/latest properly aligned)
    if (hourlyRows[key].points[hourStr] === undefined) {
      hourlyRows[key].points[hourStr] = { value: rate, isForecast, ts };
    }
  };

  // Add historical hourly values (last 7 days for full matrix view)
  const sortedHistory = [...history].sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 days limit
  cutoff.setHours(0, 0, 0, 0); // Ensure we start at midnight to get the full first day
  
  sortedHistory.forEach((pt) => {
    const d = new Date(pt.ts);
    if (d >= cutoff) {
      addHourlyPoint(pt.ts, pt.occupancy_rate, false);
    }
  });

  // Add forecast hourly values
  forecast.forEach((pt) => {
    addHourlyPoint(pt.ts, pt.predicted_occupied_spots / pt.total_spots, true);
  });

  const todayKey = getSwissDateParts(new Date()).key;

  // Get keys sorted descending by timestamp (newest day at top)
  const sortedHourlyKeys = Object.keys(hourlyRows)
    .filter((key) => {
      // Always show today
      if (key === todayKey) return true;
      // For any other day, only show if it has all 24 hours of data
      const hoursCount = Object.keys(hourlyRows[key].points).length;
      return hoursCount === 24;
    })
    .sort((a, b) => {
      // a and b are like "Mi 08.07." -> parse date to sort
      const parseKey = (k: string) => {
        const parts = k.split(" ")[1].split(".");
        const now = new Date();
        return new Date(now.getFullYear(), parseInt(parts[1]) - 1, parseInt(parts[0])).getTime();
      };
      return parseKey(b) - parseKey(a);
    });

  const renderContent = () => (
    <>
      {/* Heatmap Area */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left font-semibold text-slate-500 sticky left-0 bg-white border-b border-slate-100 w-24">
                {currentTab === "weekly" ? "Wochentag" : "Tag"}
              </th>
              {hours.map((hour) => (
                <th key={hour} className="p-2 text-center font-semibold text-slate-500 border-b border-slate-100 min-w-[32px]">
                  {hour}:00
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* WEEKLY MATRIX VIEW */}
            {currentTab === "weekly" &&
              weekdaysDeAbbr.map((day, idx) => (
                <tr key={day} className="hover:bg-slate-50 transition-colors">
                  <td className="p-2 font-medium text-slate-700 border-b border-slate-100 sticky left-0 bg-white">
                    {weekdaysDeFull[idx]}
                  </td>
                  {hours.map((hour) => {
                    const stats = weeklyMatrix[day][hour];
                    const avg = stats.count > 0 ? (stats.sum / stats.count) * 100 : null;

                    return (
                      <td key={hour} className="p-2 text-center border-b border-slate-100">
                        {avg != null ? (
                          <div
                            style={getBadgeStyle(avg)}
                            className="w-7 h-7 mx-auto rounded-lg flex items-center justify-center font-bold text-[10px] select-none"
                            title={`${day}, ${hour}:00 Uhr: Schnitt ${Math.round(avg)}%`}
                          >
                            {Math.round(avg)}
                          </div>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}

            {/* HOURLY MATRIX VIEW */}
            {currentTab === "hourly" && sortedHourlyKeys.length > 0 ? (
              sortedHourlyKeys.map((rowKey) => {
                const row = hourlyRows[rowKey];

                return (
                  <tr key={rowKey} className="hover:bg-slate-50 transition-colors">
                    <td className="p-2 font-medium text-slate-700 border-b border-slate-100 sticky left-0 bg-white whitespace-nowrap">
                      {rowKey}
                    </td>
                    {hours.map((hour) => {
                      const pt = row.points[hour];
                      
                      let hasEvent = false;
                      let eventNames = "";
                      let eventBonusVal = 0;
                      if (pt && pt.ts && selectedGarageId && events.length > 0) {
                        const cellDate = new Date(pt.ts);
                        const { bonus, activeEvents } = getEventBonusForTimestamp(selectedGarageId, cellDate, events);
                        if (activeEvents.length > 0) {
                          hasEvent = true;
                          eventNames = activeEvents.map(e => e.title).join(", ");
                          eventBonusVal = Math.round(bonus * 100);
                        }
                      }

                      return (
                        <td key={hour} className="p-2 text-center border-b border-slate-100">
                          {pt !== undefined ? (
                            <div className="relative inline-block">
                              <div
                                style={getBadgeStyle(pt.value * 100, pt.isForecast)}
                                className={`w-7 h-7 mx-auto rounded-lg flex items-center justify-center font-bold text-[10px] select-none transition-transform hover:scale-110 ${
                                  hasEvent ? "ring-2 ring-pink-400 ring-offset-1" : ""
                                }`}
                                title={`${rowKey}, ${hour}:00 Uhr: ${Math.round(pt.value * 100)}% ${
                                  pt.isForecast ? "(KI-PROGNOSE)" : "(IST-WERT)"
                                }${hasEvent ? ` [🎭 Event: ${eventNames} (+${eventBonusVal}% Belegungs-Peak)]` : ""}`}
                              >
                                {Math.round(pt.value * 100)}
                                {hasEvent && (
                                  <span 
                                    className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-pink-500 text-white font-extrabold rounded-full border border-white flex items-center justify-center text-[7px]"
                                    title={`🎭 Event: ${eventNames} (+${eventBonusVal}% Peak)`}
                                  >
                                    ★
                                  </span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            ) : currentTab === "hourly" ? (
              <tr>
                <td colSpan={25} className="p-8 text-center text-slate-400">
                  Keine stündlichen Werte verfügbar. Laden Sie Verlauf und Prognosen.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* Legend, Instructions & Export */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-400 gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center space-x-3">
            <span>Auslastung:</span>
            <div className="flex items-center space-x-1">
              <span className="w-3 h-3 rounded-md bg-[#2ECC71] inline-block"></span>
              <span>Niedrig (0-30%)</span>
            </div>
            <div className="flex items-center space-x-1">
              <span className="w-3 h-3 rounded-md bg-[#F1C40F] inline-block"></span>
              <span>Mittel (30-70%)</span>
            </div>
            <div className="flex items-center space-x-1">
              <span className="w-3 h-3 rounded-md bg-[#E74C3C] inline-block"></span>
              <span>Hoch (70-100%)</span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span 
              className="w-3.5 h-3.5 rounded-md inline-block mr-1"
              style={{
                backgroundColor: "#94A3B8",
                boxShadow: "0 0 0 1.5px #FFFFFF, 0 0 0 3.5px #EF4444"
              }}
            ></span>
            <span>Rote Umrandung: KI-Belegungsprognosen (Zukunft)</span>
          </div>
          {city && selectedGarageId && (
            <div className="flex items-center space-x-2 bg-pink-50/80 border border-pink-100 px-2 py-0.5 rounded-md text-[10px] font-bold text-pink-700 shrink-0">
              <span className="w-3 h-3 bg-pink-500 text-white rounded-full flex items-center justify-center text-[7px]">★</span>
              <span>Rosa Umrandung / ★: Event-Peaks (z.B. Theater/Konzerte, automatisch kompensiert)</span>
            </div>
          )}
        </div>

        {/* CSV Export Option */}
        <button
          type="button"
          onClick={exportToCSV}
          className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 hover:border-indigo-200 text-indigo-700 hover:text-indigo-800 rounded-xl font-bold transition-all text-xs flex items-center gap-1.5 cursor-pointer shadow-xs shadow-indigo-50"
          title="Historie und Prognosen als CSV herunterladen"
        >
          <Download size={13} />
          <span>Daten exportieren (CSV)</span>
        </button>
      </div>

      {/* Collapsible Technical Explanation for Red Cells */}
      <div className="mt-5 border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
          className="flex items-center justify-between w-full px-4 py-3 bg-slate-50/80 hover:bg-slate-100/60 border border-slate-150 hover:border-indigo-100 rounded-2xl text-xs font-bold text-slate-700 hover:text-indigo-600 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <GitFork size={14} className="text-indigo-600 animate-pulse" />
            <span>🔍 Wie werden diese rot markierten KI-Prognosewerte ermittelt? (Technisches Erklärungsmodell anzeigen)</span>
          </div>
          <span className="text-[10px] text-slate-400 bg-white border border-slate-200 px-2 py-0.5 rounded-md font-semibold">
            {showTechnicalDetails ? "Ausblenden ▲" : "Details einblenden ▼"}
          </span>
        </button>

        <AnimatePresence>
          {showTechnicalDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-4 bg-slate-50/50 border border-slate-150 p-5 rounded-2xl text-xs text-slate-600 space-y-4">
                <p className="leading-relaxed">
                  Jede rot umrandete Zelle repräsentiert eine <strong>schrittweise berechnete KI-Belegungsprognose</strong>. Anstatt auf statische Durchschnittswerte zu vertrauen, verknüpft unser System historische Zeitreihen mit Live-Sensoren über einen <strong>Hybrid-Entscheidungsbaum</strong>:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-3 pt-1 font-mono text-[9px]">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-3xs">
                    <span className="font-bold text-slate-800 block mb-1">1. SAISONALE BASELINE</span>
                    <span>Basiswert aus der Saisonalitäts-DB für diesen Wochentag und diese Uhrzeit.</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-3xs">
                    <span className="font-bold text-slate-800 block mb-1">2. SENSOR-LAG (LIVE)</span>
                    <span>Differenz (Abweichung) zwischen aktuellem Live-Wert und dem historischen Mittelwert.</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-3xs">
                    <span className="font-bold text-slate-800 block mb-1">3. DECAY-TRÄGHEIT</span>
                    <span>Abweichung flacht über den Prognosehorizont exponentiell ab (Tag: 93%, Nacht: 82%).</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-100 shadow-3xs">
                    <span className="font-bold text-slate-800 block mb-1">4. WETTER-EFFEKT</span>
                    <span>Boost bei Regen (bis +18% je mm/h) und Komfort-Temperaturabweichung (+5%).</span>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-150 shadow-3xs font-semibold text-pink-600 border-pink-200 bg-pink-50/10">
                    <span className="font-bold text-pink-700 block mb-1">5. EVENT-PEAKS</span>
                    <span>Prognoseschutz vorzeitiger Einbrüche bei Kulturereignissen (Theater +35%, Konzert +42%).</span>
                  </div>
                </div>

                {/* Interactive / visual decision tree logic chart */}
                <div className="bg-slate-900 text-white rounded-xl p-4 font-mono text-[10px] space-y-3.5 border border-slate-800">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                    <Cpu size={12} className="text-indigo-400" />
                    <span className="font-bold text-indigo-400">EXAKTER MATHEMATISCHER ENTSCHEIDUNGSPFAD</span>
                  </div>
                  
                  <div className="space-y-2 pl-3 border-l-2 border-indigo-500/30">
                    <div>
                      <span className="text-slate-400 font-bold">// Schritt 1: Hole Historischen Mittelwert</span>
                      <div className="text-slate-300">Baseline = DB.getSaisonalitaet(Wochentag, Uhrzeit)</div>
                    </div>
                    
                    <div>
                      <span className="text-slate-400 font-bold">// Schritt 2: Live-Sensor-Offset bestimmen</span>
                      <div className="text-slate-300">Live_Abweichung = Sensor_Aktuell - Baseline_Aktuell</div>
                    </div>

                    <div>
                      <span className="text-slate-400 font-bold">// Schritt 3: Rekursives Abklingen über N Schritte</span>
                      <div className="text-slate-300">Trägheit = Tagesphase === "Tag" ? 0.93 : 0.82</div>
                      <div className="text-indigo-300 font-bold bg-slate-950 px-2 py-1.5 rounded-lg mt-1 inline-block border border-slate-850">
                        Prognose_Roh = Baseline + (Live_Abweichung × Trägheit <sup>Schritte</sup>)
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-400 font-bold">// Schritt 4: Wetter-Einfluss (Open-Meteo API)</span>
                      <div className="text-slate-300">
                        Wetter_Faktor = (Niederschlag &gt; 0 ? Min(18%, Niederschlag × 6) : 0) + (Temperatur &lt; 5°C || Temp &gt; 30°C ? 5% : 0)
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-400 font-bold">// Schritt 5: Event-Peak-Abgleich (Kulturkalender)</span>
                      <div className="text-pink-300">
                        Event_Faktor = getEventBonusForTimestamp(Garage, Zeitpunkt) // z.B. Theater: +35%, Konzert: +42%
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-850 flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      <span className="text-emerald-400 font-bold">Endresultat = (Prognose_Roh × (1 + Wetter_Faktor)) + Event_Faktor × Total_Spots</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );

  if (hideHeader) {
    return renderContent();
  }

  return (
    <div className="bg-white border border-slate-100 p-5 md:p-6 rounded-3xl shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center">
            <Grid size={20} className="mr-2 text-indigo-600" />
            Belegungsniveau &amp; Heatmap
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Übersicht der Auslastungsintensität im Tages- und Wochenvergleich
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl mt-4 sm:mt-0 self-start">
          <button
            onClick={() => setActiveTab("weekly")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              currentTab === "weekly"
                ? "bg-white text-slate-800 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Wochen-Schnitt
          </button>
          <button
            onClick={() => setActiveTab("hourly")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              currentTab === "hourly"
                ? "bg-white text-slate-800 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Aktuelle Tage + Prognose
          </button>
        </div>
      </div>

      {renderContent()}
    </div>
  );
}
