import React from "react";
import { OccupancyPoint, WeatherOverview } from "../types.js";
import { Compass, CloudRain, Thermometer, CheckCircle, CircleDot } from "lucide-react";

interface CurrentStatsProps {
  current: OccupancyPoint | null;
  weather: WeatherOverview | null;
  loading: boolean;
}

export default function CurrentStats({ current, weather, loading }: CurrentStatsProps) {
  if (loading || !current) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
        <div className="h-44 bg-slate-100 rounded-2xl"></div>
        <div className="h-44 bg-slate-100 rounded-2xl"></div>
        <div className="h-44 bg-slate-100 rounded-2xl"></div>
      </div>
    );
  }

  const freeSpots = current.total_spots - current.occupied_spots;
  const ratePercent = Math.round(current.occupancy_rate * 100);

  // Dynamic gradient calculation for Swiss theme (low: green, medium: yellow, high: red)
  function getHeatmapColor(percent: number): string {
    const p = Math.max(0, Math.min(percent, 100));
    if (p <= 50) {
      // Interpolate green (46, 204, 113) -> yellow (241, 196, 15)
      const t = p / 50.0;
      const r = Math.round(46 + (241 - 46) * t);
      const g = Math.round(204 + (196 - 204) * t);
      const b = Math.round(113 + (15 - 113) * t);
      return `rgb(${r}, ${g}, ${b})`;
    } else {
      // Interpolate yellow (241, 196, 15) -> red (231, 76, 60)
      const t = (p - 50.0) / 50.0;
      const r = Math.round(241 + (231 - 241) * t);
      const g = Math.round(196 + (76 - 196) * t);
      const b = Math.round(15 + (60 - 15) * t);
      return `rgb(${r}, ${g}, ${b})`;
    }
  }

  const badgeBg = getHeatmapColor(ratePercent);

  // Format local update time
  const updateTimeStr = new Date(current.ts).toLocaleTimeString("de-CH", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Zurich"
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* 1. Auslastung Gauge Card */}
      <div className="bg-white border border-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-xs">
        <div>
          <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">Belegungsgrad</span>
          <h3 className="text-3xl font-bold text-slate-800 mt-1">{ratePercent}%</h3>
          <p className="text-xs text-slate-400 mt-2">Aktualisiert: {updateTimeStr} Uhr</p>
        </div>
        <div className="relative w-20 h-20 flex items-center justify-center">
          {/* Circular SVG Progress Ring */}
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="40"
              cy="40"
              r="34"
              stroke="#F1F5F9"
              strokeWidth="6"
              fill="transparent"
            />
            <circle
              cx="40"
              cy="40"
              r="34"
              stroke={badgeBg}
              strokeWidth="6"
              fill="transparent"
              strokeDasharray={2 * Math.PI * 34}
              strokeDashoffset={2 * Math.PI * 34 * (1 - current.occupancy_rate)}
              strokeLinecap="round"
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <span className="absolute text-sm font-bold text-slate-600">{ratePercent}%</span>
        </div>
      </div>

      {/* 2. Freie Plätze Card */}
      <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">Freie Plätze</span>
          <span className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle size={18} />
          </span>
        </div>
        <div className="mt-4">
          <h3 className="text-3xl font-bold text-slate-800">{freeSpots}</h3>
          <p className="text-xs text-slate-400 mt-2">von insgesamt {current.total_spots} Plätzen</p>
        </div>
      </div>

      {/* 3. Belegte Plätze Card */}
      <div className="bg-white border border-slate-100 p-5 rounded-2xl shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 tracking-wider uppercase">Belegte Plätze</span>
          <span className="p-2 rounded-lg bg-amber-50 text-amber-600">
            <CircleDot size={18} />
          </span>
        </div>
        <div className="mt-4">
          <h3 className="text-3xl font-bold text-slate-800">{current.occupied_spots}</h3>
          <p className="text-xs text-slate-400 mt-2">Belegungsrate im Echtzeit-Raster</p>
        </div>
      </div>
    </div>
  );
}
