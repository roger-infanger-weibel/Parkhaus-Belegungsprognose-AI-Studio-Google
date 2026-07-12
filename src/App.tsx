import React, { useState, useEffect } from "react";
import { ParkhausInfo, OccupancyPoint, ForecastPoint, SaxOverview, WeatherOverview } from "./types.js";
import CurrentStats from "./components/CurrentStats.js";
import ForecastChart from "./components/ForecastChart.js";
import OccupancyHeatmap from "./components/OccupancyHeatmap.js";
import LongTermForecast from "./components/LongTermForecast.js";
import ChatAssistant from "./components/ChatAssistant.js";
import AllCitiesOverview from "./components/AllCitiesOverview.js";
import ForecastQuality from "./components/ForecastQuality.js";
import ModelInfo from "./components/ModelInfo.js";
import CrawlerLogs from "./components/CrawlerLogs.js";
import LocalEventsList from "./components/LocalEventsList.js";
import { Landmark, Compass, CalendarRange, Clock, AlertTriangle, ShieldCheck, RefreshCw, Layers, Sparkles, Info, ExternalLink, LayoutDashboard, Globe, BarChart3, Search, Terminal, Smartphone, Download, X } from "lucide-react";
import groupsData from "./groups.json";

interface Group {
  name: string;
  parkings: string[];
}

const typedGroupsData = groupsData as unknown as Record<string, Group[]>;

// Dynamically build city sources and metadata from groups.json
const citiesMetadata: { key: string; name: string; url: string }[] = (groupsData as any)._cities || [];

const citySources: Record<string, string> = {};
citiesMetadata.forEach((c) => {
  citySources[c.name] = c.url;
});

// Cookie helpers
function getCookie(name: string): string {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return decodeURIComponent(parts.pop()!.split(';').shift()!);
  return "";
}

function setCookie(name: string, value: string, days: number = 365) {
  const d = new Date();
  d.setTime(d.getTime() + (days * 24 * 60 * 60 * 1000));
  const expires = `expires=${d.toUTCString()}`;
  document.cookie = `${name}=${encodeURIComponent(value)}; ${expires}; path=/; SameSite=Lax`;
}

// Mapping helpers
const cityKeyFromDisplayName = (displayName: string): string | null => {
  const match = citiesMetadata.find((c) => c.name.toLowerCase() === displayName.toLowerCase());
  return match ? match.key : null;
};

// Name normalization for robust matching
function normalize(str: string): string {
  if (!str) return "";
  return str
    .toLowerCase()
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/ß/g, "ss")
    .replace(/zürich|zurich/g, "")
    .replace(/luzern/g, "")
    .replace(/basel/g, "")
    .replace(/st\.?\s?gallen/g, "")
    .replace(/parkhaus/g, "")
    .replace(/parkplatz/g, "")
    .replace(/parking/g, "")
    .replace(/\bag\b/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export default function App() {
  // Navigation State
  const [activePage, setActivePage] = useState<"individual" | "all-cities">("individual");
  const [allCitiesTab, setAllCitiesTab] = useState<"grid" | "crawler">("grid");
  const [allGaragesOccupancy, setAllGaragesOccupancy] = useState<any[]>([]);
  const [allGaragesLoading, setAllGaragesLoading] = useState<boolean>(false);

  // Master states
  const [parkhaeuser, setParkhaeuser] = useState<ParkhausInfo[]>([]);
  const [selectedCity, setSelectedCity] = useState<string>("Zürich");
  const [selectedGroup, setSelectedGroup] = useState<string>("All");
  const [selectedGarage, setSelectedGarage] = useState<string>("");
  const [horizonMinutes, setHorizonMinutes] = useState<number>(240); // 4 hours default
  const [historyDays, setHistoryDays] = useState<number>(7); // 7 days history
  
  // Data states
  const [vizTab, setVizTab] = useState<"chart" | "hourly" | "weekly" | "longterm" | "assistant" | "info" | "quality">("hourly");
  const [currentOccupancy, setCurrentOccupancy] = useState<OccupancyPoint | null>(null);
  const [historyData, setHistoryData] = useState<OccupancyPoint[]>([]);
  const [forecastData, setForecastData] = useState<ForecastPoint[]>([]);
  const [weatherData, setWeatherData] = useState<WeatherOverview | null>(null);
  const [saxData, setSaxData] = useState<SaxOverview | null>(null);

  // Loading & error states
  const [initialLoading, setInitialLoading] = useState<boolean>(true);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // PWA states
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState<boolean>(false);
  const [showInstallGuide, setShowInstallGuide] = useState<boolean>(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Only show if not already dismissed in this session
      if (sessionStorage.getItem("pwa_dismissed") !== "true") {
        setShowInstallPrompt(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // If already standalone (installed), make sure it is hidden
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || (window.navigator as any).standalone === true;
    if (isStandalone) {
      setShowInstallPrompt(false);
    } else {
      // For mobile devices, show our helpful install banner as an option if not dismissed
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      if (isMobile && sessionStorage.getItem("pwa_dismissed") !== "true") {
        const timer = setTimeout(() => {
          setShowInstallPrompt(true);
        }, 3000);
        return () => clearTimeout(timer);
      }
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`User choice: ${outcome}`);
      setDeferredPrompt(null);
      setShowInstallPrompt(false);
    } else {
      setShowInstallGuide(true);
    }
  };

  const handleDismissPWA = () => {
    sessionStorage.setItem("pwa_dismissed", "true");
    setShowInstallPrompt(false);
  };

  // 1. Fetch all parkhäuser on load
  useEffect(() => {
    async function initApp() {
      try {
        const response = await fetch("/api/parkhaeuser");
        if (!response.ok) {
          throw new Error("Fehler beim Laden der Parkhäuser-Liste.");
        }
        const data: ParkhausInfo[] = await response.json();
        setParkhaeuser(data);
        
        // Load saved state from cookies
        const cookieCity = getCookie("selectedCity");
        const cookieGroup = getCookie("selectedGroup");
        const cookieGarage = getCookie("selectedGarage");

        const validCities = citiesMetadata.map(c => c.name);
        const initialCity = validCities.includes(cookieCity) ? cookieCity : "Zürich";
        
        const cityKey = cityKeyFromDisplayName(initialCity);
        const groupsForCity = cityKey && typedGroupsData[cityKey] ? typedGroupsData[cityKey] : [];
        let initialGroup = "All";
        if (groupsForCity.some(g => g.name === cookieGroup)) {
          initialGroup = cookieGroup;
        }

        const cityParkings = data.filter(ph => ph.city === initialCity);
        const activeGroupObj = groupsForCity.find(g => g.name === initialGroup);
        const groupParkingNames = activeGroupObj?.parkings || [];

        const filteredParkings = cityParkings.filter(ph => {
          if (initialGroup === "All") return true;
          return groupParkingNames.some(gpName => {
            const normDb = normalize(ph.name);
            const normGp = normalize(gpName);
            return normDb.includes(normGp) || normGp.includes(normDb);
          });
        });

        let initialGarage = "";
        if (filteredParkings.some(ph => ph.id === cookieGarage)) {
          initialGarage = cookieGarage;
        } else if (filteredParkings.length > 0) {
          initialGarage = filteredParkings[0].id;
        } else if (cityParkings.length > 0) {
          initialGarage = cityParkings[0].id;
        }

        setSelectedCity(initialCity);
        setSelectedGroup(initialGroup);
        if (initialGarage) {
          setSelectedGarage(initialGarage);
        }
        
        setError(null);
      } catch (err: any) {
        console.error("Failed to fetch parkhaeuser:", err);
        setError("Der API-Service ist derzeit nicht erreichbar. Bitte stellen Sie sicher, dass der Backend-Server läuft.");
      } finally {
        setInitialLoading(false);
      }
    }
    initApp();
  }, []);

  // 2. Fetch specific garage metrics when garage selection, horizon, or history length changes
  useEffect(() => {
    if (!selectedGarage) return;

    async function fetchGarageData() {
      setDataLoading(true);
      setError(null);
      try {
        // Calculate date ranges
        const today = new Date();
        const pastDate = new Date();
        pastDate.setDate(today.getDate() - historyDays);
        
        const formatDateStr = (d: Date) => d.toISOString().substring(0, 10);
        const von = formatDateStr(pastDate);
        const bis = today.toISOString(); // Use full current ISO timestamp to prevent any visual gap today

        // Fetch parallel endpoints
        const [currRes, histRes, fcRes, weatherRes, saxRes] = await Promise.all([
          fetch(`/api/parkhaus/${selectedGarage}/aktuell`),
          fetch(`/api/parkhaus/${selectedGarage}/verlauf?von=${von}&bis=${bis}`),
          fetch(`/api/parkhaus/${selectedGarage}/prognose?horizon_minutes=${horizonMinutes}`),
          fetch(`/api/parkhaus/${selectedGarage}/wetter`),
          fetch(`/api/parkhaus/${selectedGarage}/sax`)
        ]);

        if (!currRes.ok || !histRes.ok || !fcRes.ok || !weatherRes.ok || !saxRes.ok) {
          throw new Error("Fehler beim Laden einzelner Parkhaus-Metriken.");
        }

        const currData = await currRes.json();
        const histData = await histRes.json();
        const fcData = await fcRes.json();
        const weatherData = await weatherRes.json();
        const saxData = await saxRes.json();

        setCurrentOccupancy(currData);
        setHistoryData(histData);
        setForecastData(fcData.points);
        setWeatherData(weatherData);
        setSaxData(saxData);
        setError(null);
      } catch (err: any) {
        console.error("Error fetching garage metrics:", err);
        setError("Einige Daten konnten für dieses Parkhaus nicht geladen werden. Verwende Fallback-Modus.");
      } finally {
        setDataLoading(false);
      }
    }

    fetchGarageData();
  }, [selectedGarage, horizonMinutes, historyDays]);

  // Fetch all garages current status for aggregate views
  const fetchAllGaragesOccupancy = async () => {
    setAllGaragesLoading(true);
    try {
      const res = await fetch("/api/parkhaeuser/aktuell");
      if (res.ok) {
        const data = await res.json();
        setAllGaragesOccupancy(data);
      }
    } catch (e) {
      console.error("Error fetching all garages occupancy:", e);
    } finally {
      setAllGaragesLoading(false);
    }
  };

  useEffect(() => {
    if (activePage === "all-cities") {
      fetchAllGaragesOccupancy();
    }
  }, [activePage]);

  // Handle manual data refresh
  const triggerRefresh = () => {
    if (activePage === "individual") {
      if (selectedGarage) {
        setSelectedGarage(String(selectedGarage));
      }
    } else {
      fetchAllGaragesOccupancy();
    }
  };

  const handleSelectGarageFromGlobal = (city: string, id: string) => {
    setSelectedCity(city);
    setCookie("selectedCity", city);
    
    // Reset group to All so we don't accidentally hide the newly selected garage
    setSelectedGroup("All");
    setCookie("selectedGroup", "All");
    
    setSelectedGarage(id);
    setCookie("selectedGarage", id);
    
    setActivePage("individual");
  };

  // Valid cities listed in groups.json
  const validCities = citiesMetadata.map(c => c.name);

  // Get active groups for the selected city
  const cityKey = cityKeyFromDisplayName(selectedCity);
  const groupsForCity = cityKey && typedGroupsData[cityKey] ? typedGroupsData[cityKey] : [];
  const availableGroups = groupsForCity.map((g) => g.name);

  // Filter list of garages by both city and active group
  const activeGroupObj = groupsForCity.find((g) => g.name === selectedGroup);
  const groupParkingNames = activeGroupObj?.parkings || [];

  const cityParkings = parkhaeuser.filter((ph) => ph.city === selectedCity);
  const filteredParkhaeuser = cityParkings.filter((ph) => {
    if (selectedGroup === "All") return true;
    return groupParkingNames.some((gpName) => {
      const normDb = normalize(ph.name);
      const normGp = normalize(gpName);
      return normDb.includes(normGp) || normGp.includes(normDb);
    });
  });

  const selectedGarageMeta = parkhaeuser.find((ph) => ph.id === selectedGarage);
  const totalSpots = selectedGarageMeta?.total_spots || 500;

  const lastUpdateStr = (() => {
    if (currentOccupancy && currentOccupancy.ts) {
      try {
        const d = new Date(currentOccupancy.ts);
        return d.toLocaleString("de-CH", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        }) + " Uhr";
      } catch (e) {
        // Fallback
      }
    }
    return new Date().toLocaleString("de-CH", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }) + " Uhr";
  })();

  // Render initialization loading spinner
  if (initialLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <h2 className="text-lg font-bold text-slate-800 mt-4">Parkhaus-Prognose wird geladen...</h2>
        <p className="text-sm text-slate-500 mt-1">Echtzeit-Datenbanken und KI-Modelle werden initialisiert.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-800 pb-16 font-sans">
      {/* 1. Header Banner */}
      <header className="bg-white border-b border-slate-100 py-6 sticky top-0 z-10 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            
            {/* Title / Description */}
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center font-extrabold text-2xl shadow-xs shadow-indigo-200">
                🅿️
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 flex flex-wrap items-center gap-2">
                  <span>Parkhaus-Belegungsprognose</span>
                  <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-100 flex items-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block"></span>
                    <span>Version v1.4.3</span>
                  </span>
                  <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 text-[10px] font-bold rounded-full border border-indigo-100 shrink-0">
                    Datenstand: {lastUpdateStr}
                  </span>
                </h1>
                <p className="text-xs text-slate-400 mt-1">
                  Echtzeit-Auslastung und prädiktive Belegungstrends für Schweizer Städte
                </p>
              </div>
            </div>

            {/* Top Navigation Page Switcher */}
            <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200/60 self-start lg:self-auto shadow-inner">
              <button
                onClick={() => setActivePage("individual")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  activePage === "individual"
                    ? "bg-white text-indigo-600 shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LayoutDashboard size={15} />
                Parkhaus Analyse
              </button>
              <button
                onClick={() => setActivePage("all-cities")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  activePage === "all-cities"
                    ? "bg-white text-indigo-600 shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Globe size={15} />
                Städte-Gesamtübersicht
              </button>
            </div>

          </div>

          {/* Quick Controls Row - Only visible for detailed individual page */}
          {activePage === "individual" ? (
            <>
              <hr className="my-5 border-slate-100" />
              <div className="flex flex-wrap items-center gap-3">
              {/* City Filter */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center">
                  <Landmark size={12} className="mr-1 text-slate-500" />
                  Stadt
                </label>
                <select
                  value={selectedCity}
                  onChange={(e) => {
                    const cityVal = e.target.value;
                    setSelectedCity(cityVal);
                    setCookie("selectedCity", cityVal);
                    
                    // Reset group to "All" when city changes
                    setSelectedGroup("All");
                    setCookie("selectedGroup", "All");

                    // Select first available garage in the newly filtered city/group
                    const cityKey = cityKeyFromDisplayName(cityVal);
                    const groupsForCity = cityKey && typedGroupsData[cityKey] ? typedGroupsData[cityKey] : [];
                    const activeGroupObj = groupsForCity.find(g => g.name === "All");
                    const groupParkingNames = activeGroupObj?.parkings || [];

                    const cityParkings = parkhaeuser.filter(ph => ph.city === cityVal);
                    const filteredByGroup = cityParkings.filter(ph => {
                      if (selectedGroup === "All") return true;
                      return groupParkingNames.some(gpName => {
                        const normDb = normalize(ph.name);
                        const normGp = normalize(gpName);
                        return normDb.includes(normGp) || normGp.includes(normDb);
                      });
                    });

                    if (filteredByGroup.length > 0) {
                      setSelectedGarage(filteredByGroup[0].id);
                      setCookie("selectedGarage", filteredByGroup[0].id);
                    } else if (cityParkings.length > 0) {
                      setSelectedGarage(cityParkings[0].id);
                      setCookie("selectedGarage", cityParkings[0].id);
                    }
                  }}
                  className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-hidden transition-all focus:bg-white"
                >
                  {validCities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                {citySources[selectedCity] && (
                  <a
                    href={citySources[selectedCity]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-indigo-500 hover:text-indigo-700 font-medium mt-1 inline-flex items-center gap-0.5 hover:underline"
                  >
                    <span>Datenquelle: {selectedCity}</span>
                    <ExternalLink size={10} />
                  </a>
                )}
              </div>

              {/* Group Filter */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center">
                  <Layers size={12} className="mr-1 text-slate-500" />
                  Gruppe
                </label>
                <select
                  value={selectedGroup}
                  onChange={(e) => {
                    const groupVal = e.target.value;
                    setSelectedGroup(groupVal);
                    setCookie("selectedGroup", groupVal);

                    // Update Parkhaus selection based on this group
                    const cityKey = cityKeyFromDisplayName(selectedCity);
                    const groupsForCity = cityKey && typedGroupsData[cityKey] ? typedGroupsData[cityKey] : [];
                    const activeGroupObj = groupsForCity.find(g => g.name === groupVal);
                    const groupParkingNames = activeGroupObj?.parkings || [];

                    const cityParkings = parkhaeuser.filter(ph => ph.city === selectedCity);
                    const filteredByGroup = cityParkings.filter(ph => {
                      if (groupVal === "All") return true;
                      return groupParkingNames.some(gpName => {
                        const normDb = normalize(ph.name);
                        const normGp = normalize(gpName);
                        return normDb.includes(normGp) || normGp.includes(normDb);
                      });
                    });

                    if (filteredByGroup.length > 0) {
                      setSelectedGarage(filteredByGroup[0].id);
                      setCookie("selectedGarage", filteredByGroup[0].id);
                    }
                  }}
                  className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-hidden transition-all focus:bg-white min-w-[150px]"
                >
                  {availableGroups.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              {/* Parkhaus Selector */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center">
                  <Compass size={12} className="mr-1 text-slate-500" />
                  Parkhaus
                </label>
                <select
                  value={selectedGarage}
                  onChange={(e) => {
                    const garageVal = e.target.value;
                    setSelectedGarage(garageVal);
                    setCookie("selectedGarage", garageVal);
                  }}
                  className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-hidden transition-all focus:bg-white min-w-[180px]"
                >
                  {filteredParkhaeuser.map((ph) => (
                    <option key={ph.id} value={ph.id}>
                      {ph.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Horizon Slider */}
              <div className="flex flex-col">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center">
                  <Clock size={12} className="mr-1 text-slate-500" />
                  Prognosehorizont
                </label>
                <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                  <input
                    type="range"
                    min="60"
                    max="720"
                    step="60"
                    value={horizonMinutes}
                    onChange={(e) => setHorizonMinutes(parseInt(e.target.value))}
                    className="w-24 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <span className="text-xs font-bold text-indigo-700 min-w-[70px] text-right">
                    {horizonMinutes / 60} {horizonMinutes / 60 === 1 ? "Stunde" : "Stunden"}
                  </span>
                </div>
              </div>

              {/* Refresh button */}
              <button
                onClick={triggerRefresh}
                disabled={dataLoading}
                className="mt-5 p-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 text-slate-600 rounded-xl transition-all cursor-pointer disabled:opacity-50"
                title="Daten aktualisieren"
              >
                <RefreshCw size={16} className={`${dataLoading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </>
        ) : (
          <>
            <hr className="my-5 border-slate-100" />
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs text-slate-500">
                Konsolidierte Echtzeit-Ansicht von <span className="font-semibold text-slate-700">{parkhaeuser.length} Parkhäuser</span> der Schweiz.
              </p>
              <button
                onClick={triggerRefresh}
                disabled={allGaragesLoading}
                className="self-start sm:self-auto px-4 py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 hover:border-indigo-200 text-indigo-700 rounded-xl transition-all cursor-pointer disabled:opacity-50 text-xs font-semibold flex items-center gap-2 shadow-xs shadow-indigo-50"
              >
                <RefreshCw size={13} className={`${allGaragesLoading ? "animate-spin" : ""}`} />
                Daten aktualisieren
              </button>
            </div>
          </>
        )}
        </div>
      </header>

      {/* 2. Main Dashboard Stage */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        
        {/* Warning Notification / Status */}
        {error && (
          <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-start space-x-3 text-amber-800 text-xs">
            <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={16} />
            <div>
              <p className="font-bold">Offline-Modellierungsmodus aktiv</p>
              <p className="mt-0.5 text-amber-700/90 leading-relaxed">
                {error} Die Berechnungen nutzen die mathematische Multi-Step Heuristik der LightGBM-Modellstruktur in Echtzeit.
              </p>
            </div>
          </div>
        )}

        {activePage === "individual" && (
          <>
            {/* Bento Card Row: Current Status & Weather */}
            <CurrentStats
              current={currentOccupancy}
              weather={weatherData}
              loading={dataLoading}
            />

            {/* Charts & Assistant Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main Visualization Tabs Panel */}
              <div className="flex flex-col lg:col-span-2 w-full">
            {/* Hängeregister (Hanging folder style) Tabs Header aligned top-left */}
            <div className="flex flex-wrap -mb-[1px] relative z-10 px-1 gap-1">
              <button
                onClick={() => setVizTab("hourly")}
                className={`px-4 py-2.5 text-xs md:text-sm font-semibold tracking-wide transition-all duration-200 border-t border-l border-r rounded-t-xl flex items-center gap-1.5 relative ${
                  vizTab === "hourly"
                    ? "bg-white text-indigo-600 border-slate-200 border-b-white font-bold shadow-xs"
                    : "bg-slate-100/80 text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-200/50"
                }`}
                style={{
                  borderBottomColor: vizTab === "hourly" ? "#FFFFFF" : "transparent"
                }}
              >
                <Clock size={14} className={vizTab === "hourly" ? "text-indigo-600 animate-pulse" : "text-slate-400"} />
                Aktuelle Tage + Prognose
              </button>
              <button
                onClick={() => setVizTab("chart")}
                className={`px-4 py-2.5 text-xs md:text-sm font-semibold tracking-wide transition-all duration-200 border-t border-l border-r rounded-t-xl flex items-center gap-1.5 relative ${
                  vizTab === "chart"
                    ? "bg-white text-indigo-600 border-slate-200 border-b-white font-bold shadow-xs"
                    : "bg-slate-100/80 text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-200/50"
                }`}
                style={{
                  borderBottomColor: vizTab === "chart" ? "#FFFFFF" : "transparent"
                }}
              >
                <CalendarRange size={14} className={vizTab === "chart" ? "text-indigo-600" : "text-slate-400"} />
                Echtzeit-Verlauf
              </button>
              <button
                onClick={() => setVizTab("weekly")}
                className={`px-4 py-2.5 text-xs md:text-sm font-semibold tracking-wide transition-all duration-200 border-t border-l border-r rounded-t-xl flex items-center gap-1.5 relative ${
                  vizTab === "weekly"
                    ? "bg-white text-indigo-600 border-slate-200 border-b-white font-bold shadow-xs"
                    : "bg-slate-100/80 text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-200/50"
                }`}
                style={{
                  borderBottomColor: vizTab === "weekly" ? "#FFFFFF" : "transparent"
                }}
              >
                <Layers size={14} className={vizTab === "weekly" ? "text-indigo-600" : "text-slate-400"} />
                Wochen-Schnitt
              </button>
              <button
                onClick={() => setVizTab("longterm")}
                className={`px-4 py-2.5 text-xs md:text-sm font-semibold tracking-wide transition-all duration-200 border-t border-l border-r rounded-t-xl flex items-center gap-1.5 relative ${
                  vizTab === "longterm"
                    ? "bg-white text-indigo-600 border-slate-200 border-b-white font-bold shadow-xs"
                    : "bg-slate-100/80 text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-200/50"
                }`}
                style={{
                  borderBottomColor: vizTab === "longterm" ? "#FFFFFF" : "transparent"
                }}
              >
                <Compass size={14} className={vizTab === "longterm" ? "text-indigo-600" : "text-slate-400"} />
                Langzeitprognose
              </button>
              <button
                onClick={() => setVizTab("assistant")}
                className={`px-4 py-2.5 text-xs md:text-sm font-semibold tracking-wide transition-all duration-200 border-t border-l border-r rounded-t-xl flex items-center gap-1.5 relative ${
                  vizTab === "assistant"
                    ? "bg-white text-indigo-600 border-slate-200 border-b-white font-bold shadow-xs"
                    : "bg-slate-100/80 text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-200/50"
                }`}
                style={{
                  borderBottomColor: vizTab === "assistant" ? "#FFFFFF" : "transparent"
                }}
              >
                <Sparkles size={14} className={vizTab === "assistant" ? "text-indigo-600 animate-pulse" : "text-slate-400"} />
                KI-Prognose Assistent
              </button>
              <button
                onClick={() => setVizTab("quality")}
                className={`px-4 py-2.5 text-xs md:text-sm font-semibold tracking-wide transition-all duration-200 border-t border-l border-r rounded-t-xl flex items-center gap-1.5 relative ${
                  vizTab === "quality"
                    ? "bg-white text-indigo-600 border-slate-200 border-b-white font-bold shadow-xs"
                    : "bg-slate-100/80 text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-200/50"
                }`}
                style={{
                  borderBottomColor: vizTab === "quality" ? "#FFFFFF" : "transparent"
                }}
              >
                <ShieldCheck size={14} className={vizTab === "quality" ? "text-indigo-600" : "text-slate-400"} />
                Prognose-Qualität
              </button>
              <button
                onClick={() => setVizTab("info")}
                className={`px-4 py-2.5 text-xs md:text-sm font-semibold tracking-wide transition-all duration-200 border-t border-l border-r rounded-t-xl flex items-center gap-1.5 relative ${
                  vizTab === "info"
                    ? "bg-white text-indigo-600 border-slate-200 border-b-white font-bold shadow-xs"
                    : "bg-slate-100/80 text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-200/50"
                }`}
                style={{
                  borderBottomColor: vizTab === "info" ? "#FFFFFF" : "transparent"
                }}
              >
                <Info size={14} className={vizTab === "info" ? "text-indigo-600" : "text-slate-400"} />
                Info & Modellbaum
              </button>
            </div>

            {/* Main Content Box styled to connect with the active folder tab */}
            <div className="bg-white border border-slate-200 p-5 md:p-6 rounded-b-3xl rounded-tr-3xl shadow-xs">
              {/* Contextual Description Header */}
              <div className="mb-6 pb-4 border-b border-slate-100">
                <p className="text-xs text-slate-400 leading-relaxed">
                  {vizTab === "hourly" && "Übersicht der Auslastungsintensität im Tages- und Wochenvergleich. Zeigt die aktuelle Belegung der letzten 7 Tage und heute inklusive KI-Belegungsprognosen (Zukunft)."}
                  {vizTab === "chart" && "Detaillierter zeitlicher Verlauf der freien Parkplätze und rekursiver Ausblick basierend auf Wetter- und Lagsensitivität."}
                  {vizTab === "weekly" && "Periodischer Wochenschnitt der Auslastungsintensität zur Identifikation von wiederkehrenden Belegungszyklen."}
                  {vizTab === "longterm" && "Statistische Trends und KI-Langzeitauswertung für das ausgewählte Parkhaus."}
                  {vizTab === "assistant" && "Interaktiver KI-Chatbot zur Abfrage von Belegungsprognosen, historischen Highlights und Live-Wettereffekten."}
                  {vizTab === "quality" && "Historische Prognose-Qualität, mittlere Fehlerwerte (MAE/MAPE) und statistische Genauigkeit für dieses Parkhaus."}
                  {vizTab === "info" && "Hintergrundinformationen, interaktiver Szenario-Simulator und technische Dokumentation zur Funktionsweise des KI-Prognosemodells."}
                </p>
              </div>

              {/* Tab Contents */}
              <div>
                {vizTab === "chart" && (
                  <ForecastChart
                    history={historyData}
                    forecast={forecastData}
                    loading={dataLoading}
                    totalSpots={totalSpots}
                    hideHeader={true}
                    city={selectedCity}
                    selectedGarageId={selectedGarage}
                  />
                )}

                {vizTab === "hourly" && (
                  <OccupancyHeatmap
                    history={historyData}
                    forecast={forecastData}
                    saxData={saxData}
                    loading={dataLoading}
                    mode="hourly"
                    hideHeader={true}
                    city={selectedCity}
                    selectedGarageId={selectedGarage}
                  />
                )}

                {vizTab === "weekly" && (
                  <OccupancyHeatmap
                    history={historyData}
                    forecast={forecastData}
                    saxData={saxData}
                    loading={dataLoading}
                    mode="weekly"
                    hideHeader={true}
                    city={selectedCity}
                    selectedGarageId={selectedGarage}
                  />
                )}

                {vizTab === "longterm" && (
                  <LongTermForecast
                    parkhaus={selectedGarageMeta}
                    loading={dataLoading}
                  />
                )}

                {vizTab === "assistant" && (
                  <ChatAssistant
                    parkhausId={selectedGarage}
                    parkhausName={selectedGarageMeta?.name || "Parkhaus"}
                    hideBorder={true}
                  />
                )}

                {vizTab === "quality" && (
                  <ForecastQuality
                    onSelectGarage={handleSelectGarageFromGlobal}
                    selectedCity={selectedCity}
                    selectedGarage={selectedGarage}
                  />
                )}

                {vizTab === "info" && (
                  <div className="space-y-8 pt-2">
                    <div className="text-xs text-slate-500 leading-relaxed space-y-4">
                      <h3 className="font-bold text-slate-800 text-sm flex items-center">
                        <ShieldCheck size={18} className="mr-1.5 text-indigo-600" />
                        Systemdokumentation: So funktioniert die Prognose
                      </h3>
                      <p>
                        Die aktuelle Prognose läuft in zwei Stufen: Für jedes ausgewählte Parkhaus wird ein spezifisches stündliches Belegungsmuster herangezogen, das von Kalendermerkmalen (Wochentag, Uhrzeit) gesteuert und dynamisch durch das Echtzeit-Wetter (von der Open-Meteo API) moduliert wird.
                      </p>
                      <p>
                        Um die Vorhersage für die nächsten Stunden zu erzeugen, berechnen wir eine **rekursive Multi-Step-Prognose**. Dabei dient die vorhergesagte Belegung für einen Zeitpunkt (z.B. t+15 min) als Lag-Feature (Basiswert) für den darauffolgenden Vorhersageschritt. Dieser Ansatz modelliert das dynamische Abklingen von Abweichungen zurück zum typischen Auslastungsmuster.
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 font-mono text-[10px]">
                        <div className="bg-slate-50 p-3 rounded-xl">
                          <span className="font-bold text-slate-700">WETTEREINFLUSS (OPEN-METEO)</span>
                          <ul className="list-disc pl-4 mt-1.5 space-y-1">
                            <li>Niederschlag (Regen/Schnee): Steigert die Belegung um bis zu 18%.</li>
                            <li>Extreme Temperaturen (&lt;5°C / &gt;30°C): Erhöht die Auslastung um ca. 5%.</li>
                          </ul>
                        </div>
                        <div className="bg-slate-50 p-3 rounded-xl">
                          <span className="font-bold text-slate-700">SAX AGGREGATION &amp; HEATMAPS</span>
                          <ul className="list-disc pl-4 mt-1.5 space-y-1">
                            <li>SAX (Symbolic Aggregate Approximation) wandelt Auslastungen in Buchstaben (a-j).</li>
                            <li>Stündliche Belegungsgrade werden farbcodiert von grün (leer) bis rot (voll) dargestellt.</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-6 mt-6">
                      <ModelInfo />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Local Events List Sidebar Panel */}
          <div className="lg:col-span-1">
            <LocalEventsList
              city={selectedCity}
              selectedGarageId={selectedGarage}
            />
          </div>
        </div>
          </>
        )}

        {activePage === "all-cities" && (
          <div className="space-y-6">
            {/* Folder style tabs for All Cities workspace */}
            <div className="flex border-b border-slate-200 gap-1 px-1">
              <button
                onClick={() => setAllCitiesTab("grid")}
                className={`px-5 py-2.5 rounded-t-xl text-xs md:text-sm font-semibold flex items-center gap-2 border transition-all cursor-pointer ${
                  allCitiesTab === "grid"
                    ? "bg-white text-indigo-600 border-slate-200 border-b-white font-bold shadow-xs relative z-10"
                    : "bg-slate-100/80 text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-200/50"
                }`}
                style={{
                  marginBottom: "-1px"
                }}
              >
                <Globe size={15} />
                Gesamtübersicht
              </button>
              <button
                onClick={() => setAllCitiesTab("crawler")}
                className={`px-5 py-2.5 rounded-t-xl text-xs md:text-sm font-semibold flex items-center gap-2 border transition-all cursor-pointer ${
                  allCitiesTab === "crawler"
                    ? "bg-white text-indigo-600 border-slate-200 border-b-white font-bold shadow-xs relative z-10"
                    : "bg-slate-100/80 text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-200/50"
                }`}
                style={{
                  marginBottom: "-1px"
                }}
              >
                <Terminal size={15} />
                Crawler-Logs
              </button>
            </div>

            <div className="bg-white border border-slate-200 p-5 md:p-6 rounded-b-3xl rounded-tr-3xl shadow-xs">
              {allCitiesTab === "grid" ? (
                <AllCitiesOverview
                  allGarages={allGaragesOccupancy}
                  loading={allGaragesLoading}
                  onSelectGarage={handleSelectGarageFromGlobal}
                  onRefresh={fetchAllGaragesOccupancy}
                />
              ) : (
                <CrawlerLogs />
              )}
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 text-center text-[11px] text-slate-400">
        <p>© {new Date().getFullYear()} CAS HZW AI Innovation Project — Roger Infanger Weibel - Parkhaus Prognose. Created with Google AI Studio.</p>
      </footer>

      {/* PWA Install Alert Banner */}
      {showInstallPrompt && (
        <div className="fixed bottom-4 right-4 left-4 md:left-auto md:max-w-md bg-slate-900 text-white rounded-2xl p-4 shadow-2xl border border-slate-800 z-50 flex flex-col gap-3 animate-fade-in animate-duration-300">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center font-bold text-lg text-white">
                🅿️
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">Als Mobile App installieren</h3>
                <p className="text-xs text-slate-400">Schneller Zugriff & Offline-Modus auf Ihrem Android/iOS Gerät.</p>
              </div>
            </div>
            <button 
              onClick={handleDismissPWA}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleInstallPWA}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs shadow-indigo-500/20"
            >
              <Download size={14} />
              Jetzt installieren
            </button>
            <button
              onClick={() => setShowInstallGuide(true)}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Smartphone size={14} />
              Anleitung
            </button>
          </div>
        </div>
      )}

      {/* Manual Install Guide Modal */}
      {showInstallGuide && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 flex flex-col gap-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                  <Smartphone size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">Installationsanleitung</h3>
                  <p className="text-xs text-slate-500">So fügen Sie die App zu Ihrem Startbildschirm hinzu</p>
                </div>
              </div>
              <button 
                onClick={() => setShowInstallGuide(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Android Guide */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  Android (Chrome, Edge, Firefox)
                </h4>
                <ol className="list-decimal pl-4 text-xs text-slate-600 space-y-1.5">
                  <li>Tippen Sie oben rechts auf die <span className="font-semibold">3 Punkte (Menü)</span>.</li>
                  <li>Wählen Sie <span className="font-semibold">"App installieren"</span> oder <span className="font-semibold">"Zum Startbildschirm hinzufügen"</span>.</li>
                  <li>Bestätigen Sie die Installation auf Ihrem Gerät.</li>
                </ol>
              </div>

              {/* iOS / iPhone Guide */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <h4 className="font-bold text-xs text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                  iOS / iPhone (Safari)
                </h4>
                <ol className="list-decimal pl-4 text-xs text-slate-600 space-y-1.5">
                  <li>Tippen Sie unten auf das <span className="font-semibold">Teilen-Symbol</span> (Quadrat mit Pfeil nach oben).</li>
                  <li>Scrollen Sie nach unten und wählen Sie <span className="font-semibold">"Zum Home-Bildschirm"</span>.</li>
                  <li>Tippen Sie oben rechts auf <span className="font-semibold">"Hinzufügen"</span>.</li>
                </ol>
              </div>
            </div>

            <button
              onClick={() => setShowInstallGuide(false)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2.5 rounded-xl transition-all cursor-pointer shadow-xs shadow-indigo-500/10"
            >
              Schließen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
