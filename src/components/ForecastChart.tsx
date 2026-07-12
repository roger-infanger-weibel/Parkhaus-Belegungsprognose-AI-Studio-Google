import React from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Legend, ReferenceArea } from "recharts";
import { OccupancyPoint, ForecastPoint } from "../types.js";
import { TrendingUp, Sparkles } from "lucide-react";
import { getLocalEvents } from "../utils/eventsData.js";

interface ForecastChartProps {
  history: OccupancyPoint[];
  forecast: ForecastPoint[];
  loading: boolean;
  totalSpots: number;
  hideHeader?: boolean;
  city?: string;
  selectedGarageId?: string;
}

export default function ForecastChart({ history, forecast, loading, totalSpots, hideHeader, city, selectedGarageId }: ForecastChartProps) {
  if (loading) {
    return (
      <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-xs">
        <div className="h-6 w-48 bg-slate-100 rounded-md animate-pulse"></div>
        <div className="h-80 bg-slate-50 rounded-2xl mt-6 animate-pulse"></div>
      </div>
    );
  }

  // Combine and format data for Recharts
  // To avoid gaps, stitch them together
  const chartData = [
    ...history.map((pt) => ({
      timestamp: new Date(pt.ts).getTime(),
      displayTime: new Date(pt.ts).toLocaleTimeString("de-CH", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Zurich"
      }),
      displayDate: new Date(pt.ts).toLocaleDateString("de-CH", {
        day: "2-digit",
        month: "2-digit",
        timeZone: "Europe/Zurich"
      }),
      freiePlaetzeHist: pt.total_spots - pt.occupied_spots,
      freiePlaetzeFc: null,
      type: "Historie",
    })),
    // Connector point
    ...(history.length > 0 && forecast.length > 0
      ? [
          {
            timestamp: new Date(history[history.length - 1].ts).getTime(),
            displayTime: new Date(history[history.length - 1].ts).toLocaleTimeString("de-CH", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Europe/Zurich"
            }),
            displayDate: new Date(history[history.length - 1].ts).toLocaleDateString("de-CH", {
              day: "2-digit",
              month: "2-digit",
              timeZone: "Europe/Zurich"
            }),
            freiePlaetzeHist: history[history.length - 1].total_spots - history[history.length - 1].occupied_spots,
            freiePlaetzeFc: history[history.length - 1].total_spots - history[history.length - 1].occupied_spots,
            type: "Connector",
          },
        ]
      : []),
    ...forecast.map((pt) => ({
      timestamp: new Date(pt.ts).getTime(),
      displayTime: new Date(pt.ts).toLocaleTimeString("de-CH", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Zurich"
      }),
      displayDate: new Date(pt.ts).toLocaleDateString("de-CH", {
        day: "2-digit",
        month: "2-digit",
        timeZone: "Europe/Zurich"
      }),
      freiePlaetzeHist: null,
      freiePlaetzeFc: pt.predicted_free_spots,
      type: "Prognose",
    })),
  ];

  // Get local events for this garage
  const events = city ? getLocalEvents(city) : [];
  const activeEventsForGarage = events.filter(e => e.garageIds.includes(selectedGarageId || ""));

  // Custom Formatter for X-Axis labels (e.g. only show hour if today, or date if multiple days)
  const formatXAxis = (tickItem: number) => {
    const d = new Date(tickItem);
    return d.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" });
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const isForecast = data.type === "Prognose";
      const value = isForecast ? data.freiePlaetzeFc : data.freiePlaetzeHist;
      
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 shadow-lg text-xs leading-relaxed">
          <p className="font-bold border-b border-slate-800 pb-1.5 mb-1.5">
            {data.displayDate}, {data.displayTime} Uhr
          </p>
          <p className="flex items-center space-x-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isForecast ? "bg-red-500 animate-pulse" : "bg-sky-500"
              }`}
            ></span>
            <span>
              {isForecast ? "Prognose" : "Historie"}: <strong>{value} freie Plätze</strong>
            </span>
          </p>
          <p className="text-slate-400 mt-1">Kapazität: {totalSpots} Plätze</p>
        </div>
      );
    }
    return null;
  };

  const renderContent = () => (
    <div className="h-80 w-full">
      {chartData.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorHist" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2E86AB" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#2E86AB" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="colorFc" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#E63946" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#E63946" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
            <XAxis
              dataKey="timestamp"
              scale="time"
              type="number"
              domain={["auto", "auto"]}
              tickFormatter={formatXAxis}
              stroke="#94A3B8"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              dy={10}
            />
            <YAxis
              domain={[0, totalSpots]}
              stroke="#94A3B8"
              fontSize={10}
              tickLine={false}
              axisLine={false}
              dx={-10}
            />
            <Tooltip content={<CustomTooltip />} />
            
            {activeEventsForGarage.map((event) => {
              const startMs = new Date(event.startTime).getTime();
              const endMs = new Date(event.endTime).getTime();
              
              // Only render if it falls within the current chart data range
              const timestamps = chartData.map(d => d.timestamp);
              const minTs = Math.min(...timestamps);
              const maxTs = Math.max(...timestamps);
              
              if (endMs < minTs || startMs > maxTs) return null;
              
              // Clamp reference area to chart boundaries
              const clampedStart = Math.max(minTs, startMs);
              const clampedEnd = Math.min(maxTs, endMs);
              
              const RefArea = ReferenceArea as any;
              return (
                <RefArea
                  key={event.id}
                  x1={clampedStart}
                  x2={clampedEnd}
                  stroke="#818CF8"
                  strokeOpacity={0.2}
                  fill="#818CF8"
                  fillOpacity={0.06}
                  label={{
                    value: `🎭 Peak: ${event.title.split(' - ')[0]}`,
                    position: "insideTopLeft",
                    fill: "#4F46E5",
                    fontSize: 10,
                    fontWeight: 700,
                    offset: 10,
                    style: { pointerEvents: 'none' }
                  }}
                />
              );
            })}

            <Line
              type="monotone"
              dataKey="freiePlaetzeHist"
              stroke="#2E86AB"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 4 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="freiePlaetzeFc"
              stroke="#E63946"
              strokeDasharray="4 4"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 4 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <div className="flex items-center justify-center h-full text-slate-400 text-sm">
          Keine Verlaufsdaten verfügbar.
        </div>
      )}
    </div>
  );

  if (hideHeader) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs gap-3 bg-indigo-50/50 border border-indigo-100/40 p-4 rounded-2xl">
          <p className="text-indigo-950/80 leading-relaxed">
            Verlauf der freien Parkplätze und rekursiver KI-Ausblick basierend auf Wetter- und Lagsensitivität.
          </p>
          <div className="flex items-center space-x-4 shrink-0 text-xs font-semibold">
            <div className="flex items-center space-x-1.5">
              <span className="w-3 h-0.5 bg-[#2E86AB] inline-block"></span>
              <span className="text-slate-600">Historie (freie Plätze)</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="w-3 h-0.5 bg-[#E63946] border-t border-dashed inline-block"></span>
              <span className="text-slate-600">KI-Prognose (freie Plätze)</span>
            </div>
          </div>
        </div>
        {renderContent()}
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-100 p-5 md:p-6 rounded-3xl shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center">
            <TrendingUp size={20} className="mr-2 text-indigo-600" />
            Echtzeit-Verlauf &amp; Belegungsprognose
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Verlauf der freien Parkplätze und rekursiver KI-Ausblick
          </p>
        </div>
        <div className="flex items-center space-x-4 mt-3 sm:mt-0 text-xs">
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-0.5 bg-[#2E86AB] inline-block"></span>
            <span className="text-slate-500">Historie (freie Plätze)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-0.5 bg-[#E63946] border-t border-dashed inline-block"></span>
            <span className="text-slate-500">KI-Prognose (freie Plätze)</span>
          </div>
        </div>
      </div>

      {renderContent()}
    </div>
  );
}
