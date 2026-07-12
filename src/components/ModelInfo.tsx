import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Info, HelpCircle, GitFork, Thermometer, CloudRain, Clock, Sparkles, TrendingUp, RefreshCw, BarChart2, CheckCircle, Database, Cpu, ArrowRight, Server, HardDrive } from "lucide-react";

export default function ModelInfo() {
  // Simulator State
  const [currentOccupancy, setCurrentOccupancy] = useState<number>(380);
  const [totalSpots, setTotalSpots] = useState<number>(500);
  const [baselineOccupancy, setBaselineOccupancy] = useState<number>(250);
  const [temperature, setTemperature] = useState<number>(4); // extreme < 5
  const [precipitation, setPrecipitation] = useState<number>(2.5); // rain > 0
  const [forecastStep, setForecastStep] = useState<number>(4); // step 4 = 1 hour
  const [isDaytime, setIsDaytime] = useState<boolean>(true);
  const [activeEventCategory, setActiveEventCategory] = useState<"None" | "Theater" | "Konzert" | "Messe">("Theater");

  // Compute calculated metrics in real-time
  const initialDeviation = currentOccupancy - baselineOccupancy;
  const initialDeviationPct = parseFloat(((initialDeviation / totalSpots) * 100).toFixed(1));

  // Determine which rule paths are activated
  const isExtremeWeather = temperature < 5 || temperature > 30;
  const isRaining = precipitation > 0.1;
  const decayFactor = isDaytime ? 0.93 : 0.82;
  const stepsCount = forecastStep;
  const arFactor = Math.pow(decayFactor, stepsCount);
  
  // Momentum logic
  const momentumInfluence = stepsCount <= 8 ? (stepsCount * 0.05) : Math.max(0, 0.4 - (stepsCount - 8) * 0.04);
  const momentumCorrection = initialDeviation * momentumInfluence * 0.5;

  // Weather modulation effects
  const weatherModulationPct = useMemo(() => {
    let pct = 0;
    if (isRaining) {
      // up to +18% based on precipitation intensity capped at 10mm/h
      pct += Math.min(18, precipitation * 6);
    }
    if (isExtremeWeather) {
      pct += 5;
    }
    return parseFloat(pct.toFixed(1));
  }, [isRaining, precipitation, isExtremeWeather]);

  // Event modulation effects
  const eventBonusPct = useMemo(() => {
    if (activeEventCategory === "Theater") return 35;
    if (activeEventCategory === "Konzert") return 42;
    if (activeEventCategory === "Messe") return 45;
    return 0;
  }, [activeEventCategory]);

  // Final predicted occupancy rate
  const finalPrediction = useMemo(() => {
    // 1. Calculate baseline rate (including weather modulation and event bonus)
    const baselineRate = baselineOccupancy / totalSpots;
    const modulatedRate = Math.min(1.0, baselineRate + (weatherModulationPct / 100) + (eventBonusPct / 100));
    const baselineOccupied = modulatedRate * totalSpots;

    // 2. Add decayed real-time deviation and momentum
    const predictedOccupied = baselineOccupied + (initialDeviation * arFactor) + momentumCorrection;
    
    // 3. Clamp
    return Math.round(Math.max(0, Math.min(predictedOccupied, totalSpots)));
  }, [baselineOccupancy, totalSpots, weatherModulationPct, eventBonusPct, initialDeviation, arFactor, momentumCorrection]);

  const finalPredictionPct = parseFloat(((finalPrediction / totalSpots) * 100).toFixed(1));

  return (
    <div className="space-y-8 pb-12">
      {/* Header Info Card */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 md:p-8 shadow-md border border-slate-800 flex flex-col md:flex-row gap-6 items-start justify-between">
        <div className="space-y-3 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 border border-indigo-400/20 text-indigo-400 text-[10px] font-bold uppercase tracking-wider rounded-full">
            <Sparkles size={12} />
            Mathematisches Erklärungsmodell
          </div>
          <h2 className="text-xl md:text-2xl font-black tracking-tight">
            Wie entstehen die Parkhaus-Prognosen?
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Unser Hybrid-Prognosemodell kombiniert **historische Saisonalitätsmuster** mit **Echtzeit-Fahrzeugsensorik** und **lokalen Wetterdaten**. Dadurch können wir unerwartete Abweichungen (Staus, Feiertage, Events) in Echtzeit korrigieren, während wir langfristig die typische Wochenend- und Feiertagskurve antizipieren.
          </p>
        </div>
        <div className="bg-indigo-600/10 p-4 rounded-2xl border border-indigo-500/15 flex items-center gap-3">
          <Database className="text-indigo-400 shrink-0" size={24} />
          <div>
            <h4 className="text-xs font-bold">100% Determinismus</h4>
            <p className="text-[10px] text-slate-400">Keine Blackbox. Alle Prognoseschritte sind mathematisch exakt nachvollziehbar.</p>
          </div>
        </div>
      </div>

      {/* 🌐 Big Picture & System-Architektur */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Cpu className="text-indigo-600" size={20} />
            Lösungs-Architektur: Das Big Picture unserer Prognose-Plattform
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Unsere Smart-City-Lösung verbindet vollautomatische, kontinuierliche Echtzeit-Datengewinnung mit einem performanten, deterministischen Prognosealgorithmus.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Step 1 */}
          <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-3 hover:border-indigo-200 hover:bg-indigo-50/10 transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold shrink-0">
                <Server size={20} className="text-indigo-600" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">Schritt 1</span>
                <h4 className="font-bold text-slate-800 text-xs">Der Input: REST-API Web Crawler</h4>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ein vollautomatisierter Hintergrunddienst (Web Crawler) wacht <strong>alle 15 Minuten</strong> auf und fragt über gesicherte öffentliche REST-APIs die aktuellen Parkhaus-Belegungen der Städte Basel, Zürich, Bern, Luzern und St. Gallen ab. Diese Daten (freie Plätze, belegte Plätze, Zeitstempel) werden sofort dauerhaft in unserer Datenbank gespeichert.
            </p>
            <div className="bg-white border border-slate-200/60 p-2.5 rounded-lg font-mono text-[9px] text-slate-500 space-y-1 mt-2">
              <div className="flex justify-between"><span>Aktualisierungszyklus:</span> <span className="font-bold text-slate-700">Alle 15 Minuten</span></div>
              <div className="flex justify-between"><span>Schnittstellen-Typ:</span> <span className="font-bold text-slate-700">HTTP REST (JSON)</span></div>
              <div className="flex justify-between"><span>Datenfluss:</span> <span className="font-bold text-emerald-600">Crawler ➔ API ➔ DB</span></div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-3 hover:border-indigo-200 hover:bg-indigo-50/10 transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold shrink-0">
                <HardDrive size={20} className="text-indigo-600" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">Schritt 2</span>
                <h4 className="font-bold text-slate-800 text-xs">Vorhandener Datenbestand</h4>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Unsere relationale Datenbasis vereint zwei wesentliche Säulen: Zum einen die <strong>historische Zeitreihe</strong> aus Millionen von Messpunkten, aus der wir typische Saisonalitätsmuster (pro Wochentag und Stunde) extrahieren. Zum anderen stündlich synchronisierte <strong>lokale Wetterdaten</strong> (Temperatur und Niederschlag) der Open-Meteo API.
            </p>
            <div className="bg-white border border-slate-200/60 p-2.5 rounded-lg font-mono text-[9px] text-slate-500 space-y-1 mt-2">
              <div className="flex justify-between"><span>Saisonale Profile:</span> <span className="font-bold text-slate-700">Wochentag-Stunden-Schnitt</span></div>
              <div className="flex justify-between"><span>Klimadaten-Quelle:</span> <span className="font-bold text-slate-700">Open-Meteo (60 Min.)</span></div>
              <div className="flex justify-between"><span>Features:</span> <span className="font-bold text-slate-700">Temp, Regen, Schnee</span></div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-3 hover:border-indigo-200 hover:bg-indigo-50/10 transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold shrink-0">
                <GitFork size={20} className="text-indigo-600" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">Schritt 3</span>
                <h4 className="font-bold text-slate-800 text-xs">Die Hybrid-Prognose im Detail</h4>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Die mathematische Berechnungs-Engine kombiniert beide Säulen. Als Basis dient die historische Saisonalität (Wochentag/Uhrzeit). Die aktuelle Abweichung (Lag) zum Live-Sensor wird autoregressiv mit exponentiellem Abklingen (93% am Tag, 82% in der Nacht) eingerechnet, um akute Anomalien abzufedern, und durch Klimaeinflüsse moduliert.
            </p>
            <div className="bg-white border border-slate-200/60 p-2.5 rounded-lg font-mono text-[9px] text-slate-500 space-y-1 mt-2">
              <div className="flex justify-between"><span>Algorithmus-Typ:</span> <span className="font-bold text-indigo-600">Autoregressive Saisonalität</span></div>
              <div className="flex justify-between"><span>Zerfallsdynamik (Decay):</span> <span className="font-bold text-slate-700">Tageszeitabhängig (Tag/Nacht)</span></div>
              <div className="flex justify-between"><span>Multi-Step-Dämpfung:</span> <span className="font-bold text-slate-700">Rekursiv über 12 Std.</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Inputs and Interactive Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Parameters Slider Panel */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs lg:col-span-4 space-y-6">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <GitFork size={16} className="text-indigo-600" />
              Szenario-Simulator
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Passen Sie die Eingabewerte an, um die Reaktionen des Entscheidungsbaums live zu sehen.
            </p>
          </div>

          <div className="space-y-4">
            {/* Real-time Current Occupancy */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1">
                  <Database size={13} className="text-slate-400" />
                  Echtzeit-Messung (Ist)
                </span>
                <span className="font-mono font-bold text-indigo-600">{currentOccupancy} Plätze</span>
              </div>
              <input
                type="range"
                min="0"
                max={totalSpots}
                value={currentOccupancy}
                onChange={(e) => setCurrentOccupancy(parseInt(e.target.value))}
                className="w-full accent-indigo-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                <span>0 (Leer)</span>
                <span>Max ({totalSpots})</span>
              </div>
            </div>

            {/* Historical Baseline */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1">
                  <Clock size={13} className="text-slate-400" />
                  Saisonale Erwartung
                </span>
                <span className="font-mono font-bold text-emerald-600">{baselineOccupancy} Plätze</span>
              </div>
              <input
                type="range"
                min="0"
                max={totalSpots}
                value={baselineOccupancy}
                onChange={(e) => setBaselineOccupancy(parseInt(e.target.value))}
                className="w-full accent-emerald-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                <span>Historisches Mittel zum aktuellen Zeitpunkt</span>
              </div>
            </div>

            {/* Temperature Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1">
                  <Thermometer size={13} className="text-slate-400" />
                  Aussentemperatur
                </span>
                <span className={`font-mono font-bold ${isExtremeWeather ? "text-amber-600" : "text-slate-600"}`}>
                  {temperature}°C
                </span>
              </div>
              <input
                type="range"
                min="-10"
                max="40"
                value={temperature}
                onChange={(e) => setTemperature(parseInt(e.target.value))}
                className="w-full accent-indigo-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                <span>&lt;5°C oder &gt;30°C gilt als extremes Wetter (+5% Auslastung)</span>
              </div>
            </div>

            {/* Precipitation Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1">
                  <CloudRain size={13} className="text-slate-400" />
                  Niederschlag
                </span>
                <span className={`font-mono font-bold ${isRaining ? "text-indigo-600" : "text-slate-600"}`}>
                  {precipitation} mm/h
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                step="0.1"
                value={precipitation}
                onChange={(e) => setPrecipitation(parseFloat(e.target.value))}
                className="w-full accent-indigo-600 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                <span>Regen/Schnee verschiebt Mobilität ins Parkhaus (bis zu +18%)</span>
              </div>
            </div>

            {/* Forecast Steps / Horizon */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1">
                  <TrendingUp size={13} className="text-slate-400" />
                  Prognose-Horizont
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {forecastStep * 15} Minuten ({forecastStep} Schritte)
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="48"
                value={forecastStep}
                onChange={(e) => setForecastStep(parseInt(e.target.value))}
                className="w-full accent-slate-700 h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                <span>Schrittweise Auswertung (15 Min. bis 12 Std.)</span>
              </div>
            </div>

            {/* Daytime/Nighttime Toggle */}
            <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
              <div className="flex items-center space-x-2">
                <Clock size={14} className="text-slate-500" />
                <span className="text-xs font-semibold text-slate-700">Tagesphase</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsDaytime(true)}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                    isDaytime ? "bg-indigo-600 text-white shadow-xs" : "bg-slate-200 text-slate-600 hover:text-slate-800"
                  }`}
                >
                  Tag (06-22h)
                </button>
                <button
                  type="button"
                  onClick={() => setIsDaytime(false)}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                    !isDaytime ? "bg-indigo-600 text-white shadow-xs" : "bg-slate-200 text-slate-600 hover:text-slate-800"
                  }`}
                >
                  Nacht (22-06h)
                </button>
              </div>
            </div>

            {/* Simulated Local Event Selector */}
            <div className="space-y-2 p-2.5 bg-slate-50 border border-slate-100 rounded-xl">
              <div className="flex items-center space-x-2">
                <span>🎭</span>
                <span className="text-xs font-semibold text-slate-700">Lokaler Kulturevent</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(["None", "Theater", "Konzert", "Messe"] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveEventCategory(cat)}
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                      activeEventCategory === cat
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                        : "bg-white text-slate-600 border-slate-200 hover:text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {cat === "None" ? "Kein Event (0%)" :
                     cat === "Theater" ? "Theater/Oper (+35%)" :
                     cat === "Konzert" ? "Concert Peak (+42%)" :
                     "Messe Peak (+45%)"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Real-time Calculation Result Display */}
          <div className="p-4 bg-slate-950 text-slate-200 rounded-2xl border border-slate-800 font-mono space-y-2 text-[11px]">
            <div className="flex justify-between border-b border-slate-800 pb-1.5 mb-1.5 text-xs text-indigo-400 font-bold">
              <span>BERECHNUNGS-METRIK</span>
              <span>WERT</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Start-Abweichung:</span>
              <span className={initialDeviation >= 0 ? "text-emerald-400" : "text-rose-400"}>
                {initialDeviation >= 0 ? "+" : ""}{initialDeviation} Plätze ({initialDeviationPct}%)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Decay-Ratenfaktor (Tag/Nacht):</span>
              <span className="text-white">{decayFactor} / 15m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Autoregressives Abklingen:</span>
              <span className="text-white">{(arFactor * 100).toFixed(1)}% verbleibend</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Momentum-Kompensation:</span>
              <span className="text-white">+{momentumCorrection.toFixed(1)} Plätze</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Wetter-Modulation:</span>
              <span className="text-indigo-300">+{weatherModulationPct}% (+{Math.round(weatherModulationPct / 100 * totalSpots)} Plätze)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Event-Prognoseschutz (Peak):</span>
              <span className="text-indigo-400">+{eventBonusPct}% (+{Math.round(eventBonusPct / 100 * totalSpots)} Plätze)</span>
            </div>
            <div className="flex justify-between border-t border-slate-800 pt-1.5 mt-1.5 text-xs font-bold">
              <span className="text-indigo-400">PROGNOSTIZIERT (t + {forecastStep * 15}m):</span>
              <span className="text-indigo-300">{finalPrediction} Plätze ({finalPredictionPct}%)</span>
            </div>
          </div>
        </div>

        {/* Right Side: The Interactive Decision Tree Path Layout */}
        <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 shadow-xs lg:col-span-8 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <GitFork size={16} className="text-indigo-600" />
                Interaktiver Entscheidungsbaum (Live-Pfad)
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Verfolgen Sie die Verzweigungen. Der leuchtende Pfad repräsentiert die aktuell auf Basis der obigen Parameter durchlaufene Regelkette.
              </p>
            </div>

            {/* Tree UI Container */}
            <div className="space-y-4 pt-2">
              
              {/* Root Node: Data Input and Seasonality Evaluation */}
              <div className="flex flex-col items-center">
                <div className="w-full max-w-md bg-white border border-indigo-200 shadow-sm p-3.5 rounded-2xl relative text-center">
                  <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 bg-indigo-600 text-white rounded-full text-[8px] font-black tracking-wider uppercase">
                    EINGANGS-SCHNITTSTELLE
                  </div>
                  <h4 className="font-bold text-slate-800 text-xs mt-1">Stufe 1: Abruf des saisonalen Erwartungswerts</h4>
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                    Auswertung von Wochentag & Uhrzeit. <br />
                    Eingabe-Wert: <span className="font-bold text-emerald-600 font-mono">{baselineOccupancy} Plätze ({((baselineOccupancy/totalSpots)*100).toFixed(1)}%)</span>
                  </p>
                  <div className="h-4 w-0.5 bg-indigo-500 mx-auto mt-3 animate-pulse"></div>
                </div>
              </div>

              {/* Branch Node 1: Real-time Feedback Loop */}
              <div className="flex flex-col items-center">
                <div className={`w-full max-w-lg bg-white border p-4 rounded-2xl relative transition-all ${
                  Math.abs(initialDeviation) > 0 
                    ? "border-emerald-500 ring-2 ring-emerald-500/10 shadow-md" 
                    : "border-slate-200"
                }`}>
                  <div className="absolute -top-2.5 left-4 px-2 py-0.5 bg-slate-900 text-white rounded-md text-[8px] font-black uppercase">
                    Sensor-Feedback-Abgleich
                  </div>
                  
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <h4 className="font-bold text-slate-800 text-xs">Stufe 2: Liegt eine Sensor-Abweichung vor?</h4>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        Wir vergleichen die Live-Sensorik mit dem historischen Mittelwert.
                      </p>
                    </div>
                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded-md font-bold ${
                      Math.abs(initialDeviation) > 0 
                        ? "bg-emerald-500 text-white" 
                        : "bg-slate-100 text-slate-400"
                    }`}>
                      {Math.abs(initialDeviation) > 0 ? "AKTIV (Abweichung vorhanden)" : "INAKTIV (Keine Abweichung)"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div className={`p-2.5 rounded-xl border text-[10px] leading-relaxed transition-all ${
                      initialDeviation > 0 
                        ? "bg-emerald-50/50 border-emerald-300 text-emerald-900 font-medium" 
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <span className="font-bold block text-[11px] mb-0.5">A: Überbelegung (Ist &gt; Baseline)</span>
                      Abweichung von <span className="font-bold">+{initialDeviation} Plätzen</span> wird als persistenter Trend im Horizont rekursiv heruntergerechnet.
                    </div>
                    <div className={`p-2.5 rounded-xl border text-[10px] leading-relaxed transition-all ${
                      initialDeviation < 0 
                        ? "bg-rose-50 border-rose-300 text-rose-900 font-medium" 
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <span className="font-bold block text-[11px] mb-0.5">B: Unterbelegung (Ist &lt; Baseline)</span>
                      Unerwartet freie Kapazität von <span className="font-bold">{initialDeviation} Plätzen</span> verringert die Prognosewerte schrittweise.
                    </div>
                  </div>

                  <div className="h-4 w-0.5 bg-indigo-500 mx-auto mt-3"></div>
                </div>
              </div>

              {/* Branch Node 2: Weather modulation */}
              <div className="flex flex-col items-center">
                <div className={`w-full max-w-lg bg-white border p-4 rounded-2xl relative transition-all ${
                  isRaining || isExtremeWeather
                    ? "border-indigo-500 ring-2 ring-indigo-500/10 shadow-md"
                    : "border-slate-200"
                }`}>
                  <div className="absolute -top-2.5 left-4 px-2 py-0.5 bg-slate-900 text-white rounded-md text-[8px] font-black uppercase">
                    Umwelt-Modulation (Wetter-Engine)
                  </div>

                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <h4 className="font-bold text-slate-800 text-xs">Stufe 3: Wetterbedingte Belegungsverschiebung</h4>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        Regen und Temperaturextreme treiben den PKW-Individualverkehr an.
                      </p>
                    </div>
                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded-md font-bold ${
                      isRaining || isExtremeWeather
                        ? "bg-indigo-500 text-white"
                        : "bg-slate-100 text-slate-400"
                    }`}>
                      {isRaining || isExtremeWeather ? `AKTIV (+${weatherModulationPct}%)` : "INAKTIV (Standard-Kurve)"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div className={`p-2.5 rounded-xl border text-[10px] leading-relaxed transition-all ${
                      isRaining 
                        ? "bg-indigo-50/50 border-indigo-300 text-indigo-900 font-medium" 
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <span className="font-bold block text-[11px] mb-0.5">Niederschlag-Boost</span>
                      Niederschlag liegt bei <span className="font-bold">{precipitation} mm/h</span>. Erhöhung der Belegung um <span className="font-bold text-indigo-600">+{Math.min(18, precipitation * 6).toFixed(1)}%</span>.
                    </div>
                    <div className={`p-2.5 rounded-xl border text-[10px] leading-relaxed transition-all ${
                      isExtremeWeather 
                        ? "bg-amber-50/50 border-amber-300 text-amber-900 font-medium" 
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <span className="font-bold block text-[11px] mb-0.5">Komfort-Erhöhung (Extreme)</span>
                      Temperatur liegt bei <span className="font-bold">{temperature}°C</span>. Erhöhung der Belegung um <span className="font-bold text-amber-600">+5%</span>.
                    </div>
                  </div>

                  <div className="h-4 w-0.5 bg-indigo-500 mx-auto mt-3"></div>
                </div>
              </div>

              {/* Branch Node 2b: Local Event modulation */}
              <div className="flex flex-col items-center">
                <div className={`w-full max-w-lg bg-white border p-4 rounded-2xl relative transition-all ${
                  activeEventCategory !== "None"
                    ? "border-pink-500 ring-2 ring-pink-500/10 shadow-md"
                    : "border-slate-200"
                }`}>
                  <div className="absolute -top-2.5 left-4 px-2 py-0.5 bg-pink-600 text-white rounded-md text-[8px] font-black uppercase">
                    Event-Matching (Kultur & Grossanlässe)
                  </div>

                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <h4 className="font-bold text-slate-800 text-xs">Stufe 3b: Event-Prognoseschutz (Peak-Abgleich)</h4>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        Kompensation von extremen Kurzzeitpeaks basierend auf dem lokalen Veranstaltungskalender.
                      </p>
                    </div>
                    <span className={`text-[9px] font-mono px-2 py-0.5 rounded-md font-bold ${
                      activeEventCategory !== "None"
                        ? "bg-pink-600 text-white"
                        : "bg-slate-100 text-slate-400"
                    }`}>
                      {activeEventCategory !== "None" ? `AKTIV (+${eventBonusPct}%)` : "INAKTIV (Kein Event-Peak)"}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3">
                    <div className={`p-2 rounded-xl border text-[9px] leading-relaxed transition-all ${
                      activeEventCategory === "Theater"
                        ? "bg-pink-50 border-pink-300 text-pink-950 font-medium"
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <span className="font-bold block text-[10px] mb-0.5">Theater Peak</span>
                      Theater- und Opernbesucher blockieren Parkplätze für 3-4 Stunden. Boost: <span className="font-bold">+35%</span>.
                    </div>
                    <div className={`p-2 rounded-xl border text-[9px] leading-relaxed transition-all ${
                      activeEventCategory === "Konzert"
                        ? "bg-pink-50 border-pink-300 text-pink-950 font-medium"
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <span className="font-bold block text-[10px] mb-0.5">Konzert Peak</span>
                      Gleichzeitige An-/Abreise bei Grosskonzerten bewirkt akuten Platzmangel. Boost: <span className="font-bold">+42%</span>.
                    </div>
                    <div className={`p-2 rounded-xl border text-[9px] leading-relaxed transition-all ${
                      activeEventCategory === "Messe"
                        ? "bg-pink-50 border-pink-300 text-pink-950 font-medium"
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <span className="font-bold block text-[10px] mb-0.5">Messe/Ausstellung</span>
                      Ganztägig erhöhter Grundbedarf durch Messebesucher. Boost: <span className="font-bold">+45%</span>.
                    </div>
                  </div>

                  <div className="h-4 w-0.5 bg-indigo-500 mx-auto mt-3"></div>
                </div>
              </div>

              {/* Branch Node 3: Decay & Persistence based on daytime */}
              <div className="flex flex-col items-center">
                <div className={`w-full max-w-lg bg-white border p-4 rounded-2xl relative transition-all ${
                  isDaytime 
                    ? "border-emerald-500 ring-2 ring-emerald-500/10" 
                    : "border-indigo-950 ring-2 ring-indigo-950/10"
                }`}>
                  <div className="absolute -top-2.5 left-4 px-2 py-0.5 bg-slate-900 text-white rounded-md text-[8px] font-black uppercase">
                    Zeit-Szenario & Trägheit (Decay)
                  </div>

                  <h4 className="font-bold text-slate-800 text-xs">Stufe 4: Bestimmung des Trägheits-Abklingverhaltens</h4>
                  <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                    Echtzeit-Abweichungen flachen im Prognoseverlauf logarithmisch ab. Die Dynamik hängt stark von der Tageszeit ab.
                  </p>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div className={`p-2.5 rounded-xl border text-[10px] leading-relaxed transition-all ${
                      isDaytime 
                        ? "bg-emerald-50/50 border-emerald-300 text-emerald-900 font-semibold" 
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <span className="font-bold block text-[11px] mb-0.5">Tag-Trägheit (93%)</span>
                      Aufgrund hoher Geschäfts- und Parkfrequenzen flachen Abweichungen nur langsam ab. Multiplikative Persistenz pro 15m.
                    </div>
                    <div className={`p-2.5 rounded-xl border text-[10px] leading-relaxed transition-all ${
                      !isDaytime 
                        ? "bg-slate-900 border-indigo-800 text-slate-100 font-semibold" 
                        : "bg-slate-50 border-slate-100 text-slate-400"
                    }`}>
                      <span className="font-bold block text-[11px] mb-0.5 text-indigo-400">Nacht-Trägheit (82%)</span>
                      Nachts verpuffen temporäre Sondereffekte rasch, da wenig Zuflüsse stattfinden. Die Kurve nähert sich schnell dem leeren Basismuster an.
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Final Verification Badge */}
          <div className="mt-6 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="text-indigo-600 shrink-0" size={24} />
              <div>
                <h4 className="text-xs font-bold text-indigo-900">Validiertes Modellergebnis</h4>
                <p className="text-[10px] text-indigo-700 leading-relaxed">
                  Dieses deterministische Entscheidungsbaum-Modell bildet das exakte Verhalten ab, das stündlich im Audit Trail der <strong>Prognose-Qualität</strong> verifiziert wird.
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-xl font-black text-indigo-900">{finalPrediction} Plätze</span>
              <p className="text-[9px] text-indigo-500 font-mono font-bold">({finalPredictionPct}% Auslastung)</p>
            </div>
          </div>
        </div>

      </div>

      {/* Structured Summary: Where the data comes from */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
            <Database size={18} />
          </div>
          <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">1. Saisonalitäts-Datenbank</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Basierend auf tausenden historischen Belegungssätzen der Schweizer Städte (Zürich, Bern, Basel, Luzern, St. Gallen) haben wir für jeden Wochentag und jeden 15-Minuten-Schritt ein stabiles Grundmuster hinterlegt.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
            <CloudRain size={18} />
          </div>
          <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">2. Echtzeit-Wetter (Open-Meteo)</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Wetterdaten werden stündlich live abgerufen. Extremtemperaturen (&lt;5°C oder &gt;30°C) und Regen/Schneefall modulieren die Grundkurven mathematisch nach oben, da Nutzer bei ungemütlichem Wetter vermehrt auf den Individualverkehr ausweichen.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
            <TrendingUp size={18} />
          </div>
          <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">3. Autoregressive Kalibrierung</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Ein reines Geschichtsvorhersagemodell verfehlt Sondereffekte. Daher berechnen wir stündlich die Live-Abweichung der Sensorik und überführen diese mittels exponentiellem Abklingen und Momentum-Erhalt schrittweise in die Zukunft.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="w-8 h-8 rounded-lg bg-pink-50 flex items-center justify-center text-pink-600">
            <Sparkles size={18} />
          </div>
          <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">4. Event-Matching (Peaks)</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Ein lokaler Kalender für Kultur- &amp; Großanlässe (Theater, Oper, Hallenstadion, Messen) wird kontinuierlich abgeglichen. Bei zeitlicher Überlappung schützt das Modell Belegungseinbrüche vorzeitig durch gezielte Peak-Kompensation (+35% bis +45%).
          </p>
        </div>
      </div>
    </div>
  );
}
