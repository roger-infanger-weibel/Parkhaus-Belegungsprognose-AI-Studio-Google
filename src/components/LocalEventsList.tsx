import React from "react";
import { getLocalEvents } from "../utils/eventsData.js";
import { Calendar, MapPin, TrendingUp, AlertCircle, Clock, Sparkles } from "lucide-react";
import { LocalEvent } from "../types.js";

interface LocalEventsListProps {
  city: string;
  selectedGarageId: string;
}

export default function LocalEventsList({ city, selectedGarageId }: LocalEventsListProps) {
  const allEvents = getLocalEvents(city);
  
  // Filter events that affect the currently selected garage
  const affectedEvents = allEvents.filter(e => e.garageIds.includes(selectedGarageId));
  // Other events in the same city
  const otherCityEvents = allEvents.filter(e => !e.garageIds.includes(selectedGarageId));

  const formatEventTime = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString("de-CH", {
        hour: "2-digit",
        minute: "2-digit"
      }) + " Uhr";
    } catch (e) {
      return "";
    }
  };

  const getEventDayLabel = (isoStr: string) => {
    try {
      const eventDate = new Date(isoStr);
      const today = new Date();
      const tomorrow = new Date();
      tomorrow.setDate(today.getDate() + 1);

      if (eventDate.toDateString() === today.toDateString()) {
        return "Heute";
      } else if (eventDate.toDateString() === tomorrow.toDateString()) {
        return "Morgen";
      } else {
        return eventDate.toLocaleDateString("de-CH", { weekday: "long", day: "2-digit", month: "2-digit" });
      }
    } catch (e) {
      return "Demnächst";
    }
  };

  const isCurrentlyActive = (startStr: string, endStr: string) => {
    const now = new Date().getTime();
    const start = new Date(startStr).getTime();
    const end = new Date(endStr).getTime();
    return now >= start && now <= end;
  };

  const renderEventCard = (event: LocalEvent, isPrimary: boolean) => {
    const isActive = isCurrentlyActive(event.startTime, event.endTime);
    const dayLabel = getEventDayLabel(event.startTime);
    const timeLabel = `${formatEventTime(event.startTime)} - ${formatEventTime(event.endTime)}`;

    return (
      <div 
        key={event.id} 
        className={`p-3.5 rounded-2xl border transition-all duration-300 ${
          isPrimary 
            ? "bg-slate-50 border-indigo-100 hover:border-indigo-200 hover:bg-indigo-50/10 shadow-xs" 
            : "bg-white border-slate-100 hover:border-slate-200"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase ${
            event.category === "Theater" ? "bg-purple-50 text-purple-700 border border-purple-100" :
            event.category === "Konzert" ? "bg-pink-50 text-pink-700 border border-pink-100" :
            event.category === "Messe" ? "bg-amber-50 text-amber-700 border border-amber-100" :
            "bg-blue-50 text-blue-700 border border-blue-100"
          }`}>
            {event.category}
          </span>
          
          {isActive ? (
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-extrabold rounded-full animate-pulse border border-emerald-200 shrink-0 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full"></span>
              Live Aktiv
            </span>
          ) : (
            <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50/50 px-1.5 py-0.5 rounded-md border border-indigo-100">
              {dayLabel}
            </span>
          )}
        </div>

        <h4 className="text-xs font-bold text-slate-800 mt-2 tracking-tight leading-snug">
          {event.title}
        </h4>

        <div className="space-y-1 mt-2 text-[11px] text-slate-500">
          <p className="flex items-center gap-1.5">
            <Clock size={11} className="text-slate-400 shrink-0" />
            <span>{timeLabel}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <MapPin size={11} className="text-slate-400 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </p>
        </div>

        <p className="text-[10px] text-slate-400 mt-2 leading-relaxed bg-white/50 p-1.5 rounded-lg border border-slate-100/50">
          {event.description}
        </p>

        {isPrimary && (
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 font-medium flex items-center gap-1">
              <TrendingUp size={12} className="text-indigo-600" />
              Peak-Einfluss:
            </span>
            <span className="font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
              +{Math.round(event.peakOccupancyBonus * 100)}% Auslastung
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-5 md:p-6 shadow-xs h-full flex flex-col">
      {/* Header */}
      <div className="mb-4">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <span>🎭</span>
          <span>Lokale Events & Peak-Abgleich</span>
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Einfluss von Kultur & Events auf die Parkhaus-Auslastungsspitzen
        </p>
      </div>

      {/* Primary / Direct Affected Events */}
      <div className="space-y-3 flex-1 overflow-y-auto pr-1">
        {affectedEvents.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-600 uppercase tracking-wider mb-1">
              <Sparkles size={12} />
              <span>Direkter Einfluss (Dieses Parkhaus)</span>
            </div>
            {affectedEvents.map(e => renderEventCard(e, true))}
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-center">
            <p className="text-xs font-semibold text-slate-600">Keine direkten Events heute</p>
            <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
              Aktuell sind keine Grossveranstaltungen in unmittelbarer Nähe dieses Parkhauses gemeldet. Die Prognose basiert auf Standard-Wochentagsmustern und Wetterdaten.
            </p>
          </div>
        )}

        {/* Other Events in same City */}
        {otherCityEvents.length > 0 && (
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
              <Calendar size={12} />
              <span>Weitere Events in {city}</span>
            </div>
            <div className="space-y-2">
              {otherCityEvents.map(e => renderEventCard(e, false))}
            </div>
          </div>
        )}
      </div>

      {/* Explanatory footer */}
      <div className="mt-5 pt-3 border-t border-slate-100 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 text-[10px] text-slate-500 leading-relaxed flex gap-2">
        <AlertCircle size={14} className="text-slate-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-700">Modell-Abgleich:</span> Das KI-Modell (v1.4) erkennt Veranstaltungsorte (wie das Theater 11 oder das Opernhaus) in der Nähe und kalibriert die Prognose-Peaks automatisch für die An- und Abreisezeiten.
        </div>
      </div>
    </div>
  );
}
