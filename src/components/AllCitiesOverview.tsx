import React, { useState } from "react";
import { Landmark, Search, ExternalLink, RefreshCw, Compass } from "lucide-react";
import groupsData from "../groups.json";

interface AllCitiesOverviewProps {
  allGarages: any[];
  loading: boolean;
  onSelectGarage: (city: string, id: string) => void;
  onRefresh: () => void;
}

export default function AllCitiesOverview({
  allGarages,
  loading,
  onSelectGarage,
  onRefresh
}: AllCitiesOverviewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCityFilter, setSelectedCityFilter] = useState("All");

  const citiesList: string[] = (groupsData as any)._cities?.map((c: any) => c.name) || ["Basel", "Bern", "Luzern", "St. Gallen", "Zürich"];

  // Calculate global summary metrics
  const totalGaragesCount = allGarages.length;
  const totalCapacity = allGarages.reduce((sum, g) => sum + (g.total_spots || 0), 0);
  const totalOccupied = allGarages.reduce((sum, g) => sum + (g.occupied_spots || 0), 0);
  const totalFree = allGarages.reduce((sum, g) => sum + (g.free_spots || 0), 0);
  const globalOccupancyRate = totalCapacity > 0 ? (totalOccupied / totalCapacity) * 100 : 0;

  // Filter garages based on search and city filters
  const filteredGarages = allGarages.filter((g) => {
    const matchesSearch = g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          g.city.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCity = selectedCityFilter === "All" || g.city === selectedCityFilter;
    return matchesSearch && matchesCity;
  });

  // Calculate city card metrics
  const citySummaries = citiesList.map((city) => {
    const cityGarages = allGarages.filter((g) => g.city === city);
    const capacity = cityGarages.reduce((sum, g) => sum + (g.total_spots || 0), 0);
    const occupied = cityGarages.reduce((sum, g) => sum + (g.occupied_spots || 0), 0);
    const free = cityGarages.reduce((sum, g) => sum + (g.free_spots || 0), 0);
    const count = cityGarages.length;
    const activeCount = cityGarages.filter((g) => g.active !== false).length;
    const inactiveCount = cityGarages.filter((g) => g.active === false).length;
    const rate = capacity > 0 ? (occupied / capacity) * 100 : 0;

    return { city, count, capacity, occupied, free, rate, activeCount, inactiveCount };
  });

  return (
    <div className="space-y-6">
      
      {/* 1. Global KPI Widgets (Bento Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total active garages */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs hover:shadow-md transition-all">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Aktive Parkhäuser</p>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-3xl font-black text-slate-900">{totalGaragesCount}</span>
            <span className="text-xs text-slate-500 font-medium">gesamtschweizerisch</span>
          </div>
          <div className="h-1 w-12 bg-indigo-500 rounded-full mt-3"></div>
        </div>

        {/* KPI 2: Total Capacity */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs hover:shadow-md transition-all">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Gesamtkapazität</p>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-3xl font-black text-slate-900">{totalCapacity.toLocaleString("de-CH")}</span>
            <span className="text-xs text-slate-500 font-medium">Parkplätze</span>
          </div>
          <div className="h-1 w-12 bg-emerald-500 rounded-full mt-3"></div>
        </div>

        {/* KPI 3: Total Free */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs hover:shadow-md transition-all">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Freie Plätze aktuell</p>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-3xl font-black text-emerald-600">{totalFree.toLocaleString("de-CH")}</span>
            <span className="text-xs text-slate-500 font-medium">sofort verfügbar</span>
          </div>
          <div className="h-1 w-12 bg-teal-500 rounded-full mt-3"></div>
        </div>

        {/* KPI 4: Global Occupancy Rate */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs hover:shadow-md transition-all">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Durchschnittliche Auslastung</p>
          <div className="flex items-baseline space-x-1.5 mt-2">
            <span className="text-3xl font-black text-indigo-600">{globalOccupancyRate.toFixed(1)}%</span>
            <span className="text-xs text-slate-500 font-medium">aller Plätze belegt</span>
          </div>
          {/* Progress Bar */}
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3">
            <div
              className={`h-1.5 rounded-full ${
                globalOccupancyRate > 80 ? "bg-rose-500" : globalOccupancyRate > 50 ? "bg-amber-500" : "bg-indigo-600"
              }`}
              style={{ width: `${globalOccupancyRate}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* 2. Cities Overview Cards */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center">
          <Landmark size={14} className="mr-1.5 text-slate-500" />
          Auswertung nach Städten ({citiesList.length})
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {citySummaries.map(({ city, count, capacity, occupied, free, rate, activeCount, inactiveCount }) => (
            <div
              key={city}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs hover:border-slate-300 hover:shadow-xs transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-slate-900 text-base">{city}</h3>
                  <div className="flex flex-col items-end gap-1">
                    {activeCount > 0 && (
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-bold text-[9px] rounded-full border border-emerald-100 flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        {activeCount} PH
                      </span>
                    )}
                    {inactiveCount > 0 && (
                      <span className="px-2 py-0.5 bg-rose-50 text-rose-700 font-bold text-[9px] rounded-full border border-rose-100 flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
                        {inactiveCount} PH
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Kapazität:</span>
                    <span className="font-semibold text-slate-800">{capacity.toLocaleString("de-CH")}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Frei:</span>
                    <span className="font-bold text-emerald-600">{free.toLocaleString("de-CH")}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Belegt:</span>
                    <span className="font-semibold text-slate-800">{occupied.toLocaleString("de-CH")}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                  <span>Auslastung</span>
                  <span className={rate > 80 ? "text-rose-600" : rate > 50 ? "text-amber-600" : "text-indigo-600"}>
                    {rate.toFixed(0)}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      rate > 80 ? "bg-rose-500" : rate > 50 ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${rate}%` }}
                  ></div>
                </div>
                <button
                  onClick={() => {
                    setSelectedCityFilter(city);
                    // scroll to table
                    const tableElement = document.getElementById("garages-table-section");
                    if (tableElement) {
                      tableElement.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                  className="w-full text-center text-[10px] font-bold text-indigo-600 hover:text-indigo-800 mt-3 hover:underline cursor-pointer"
                >
                  Parkhäuser in {city} filtern →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Searchable Real-time Table */}
      <div id="garages-table-section" className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Echtzeit-Liste Parkhäuser</h3>
            <p className="text-xs text-slate-400 mt-0.5">Suchen und filtern Sie quer über alle Schweizer Standorte</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* City select Filter */}
            <select
              value={selectedCityFilter}
              onChange={(e) => setSelectedCityFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:bg-white focus:outline-hidden"
            >
              <option value="All">Alle Städte</option>
              {citiesList.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* Search Input */}
            <div className="relative">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Name oder Stadt suchen..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-50 pl-9 pr-4 py-1.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-hidden transition-all focus:bg-white focus:border-indigo-400 w-52"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <RefreshCw size={24} className="text-indigo-600 animate-spin" />
            <p className="text-xs text-slate-400 mt-2 font-medium">Daten werden geladen...</p>
          </div>
        ) : filteredGarages.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-xs font-bold text-slate-500">Keine Parkhäuser gefunden</p>
            <p className="text-[11px] text-slate-400 mt-1">Ändern Sie Ihre Filter oder Ihren Suchbegriff.</p>
          </div>
        ) : (
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                  <th className="pb-3 pl-2">Parkhaus</th>
                  <th className="pb-3">Stadt</th>
                  <th className="pb-3 text-right">Kapazität</th>
                  <th className="pb-3 text-right">Belegt</th>
                  <th className="pb-3 text-right">Frei</th>
                  <th className="pb-3 text-center w-36">Auslastung</th>
                  <th className="pb-3 pr-2 text-right">Aktion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredGarages.map((g) => {
                  const ratePercent = (g.occupancy_rate || 0) * 100;
                  
                  return (
                    <tr key={g.id} className="hover:bg-slate-50/70 transition-all text-xs group">
                      <td className="py-3 pl-2 font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${
                              g.active !== false ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                            }`}
                            title={g.active !== false ? "Aktiv (Lokale Datenbewegung registriert)" : "Inaktiv (Keine Änderung seit >48h)"}
                          />
                          <span>{g.name}</span>
                        </div>
                      </td>
                      <td className="py-3 text-slate-500">
                        <span className="px-2 py-0.5 bg-slate-50 border border-slate-100 rounded-md font-medium text-[10px]">
                          {g.city}
                        </span>
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-600">
                        {g.total_spots?.toLocaleString("de-CH") || "500"}
                      </td>
                      <td className="py-3 text-right font-semibold text-slate-700">
                        {g.occupied_spots?.toLocaleString("de-CH") || "0"}
                      </td>
                      <td className="py-3 text-right font-extrabold text-emerald-600">
                        {g.free_spots?.toLocaleString("de-CH") || "500"}
                      </td>
                      <td className="py-3 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <span className={`font-mono text-[10px] font-bold w-8 text-right ${ratePercent > 80 ? "text-rose-600" : ratePercent > 50 ? "text-amber-600" : "text-emerald-600"}`}>
                            {ratePercent.toFixed(0)}%
                          </span>
                          <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                ratePercent > 80 ? "bg-rose-500" : ratePercent > 50 ? "bg-amber-500" : "bg-emerald-500"
                              }`}
                              style={{ width: `${ratePercent}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-2 text-right">
                        <button
                          onClick={() => onSelectGarage(g.city, g.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold text-indigo-600 bg-indigo-50/50 hover:bg-indigo-600 hover:text-white rounded-lg transition-all border border-indigo-100 hover:border-transparent cursor-pointer"
                        >
                          Analyse <ExternalLink size={10} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
