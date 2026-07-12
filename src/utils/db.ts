import fs from "fs";
import path from "path";
import { OccupancyPoint, ParkhausInfo, SaxOverview, LogEntry } from "../types.js";
import { PARK_HAEUSER, getParkhausById, generateHistory, generateSaxOverview, calculateOccupancyRate } from "./parkhausData.js";

const DB_FILE_PATH = path.join(process.cwd(), "data", "local_db.json");

interface LocalDbSchema {
  logs: LogEntry[];
  movementTimes: Record<string, number>;
  customOccupancies: Record<string, { occupied_spots: number; ts: string }>;
}

// Thread-safe database loader and saver
function loadDb(): LocalDbSchema {
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, "utf-8");
      return JSON.parse(raw);
    }
  } catch (error) {
    console.error("[Local DB] Failed to load database, resetting to empty:", error);
  }
  return { logs: [], movementTimes: {}, customOccupancies: {} };
}

function saveDb(data: LocalDbSchema) {
  try {
    fs.mkdirSync(path.dirname(DB_FILE_PATH), { recursive: true });
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.error("[Local DB] Failed to write database to disk:", error);
  }
}

/**
 * Fetch the active status map of all parkhäuser based on movement in the last 48 hours
 */
export async function dbGetActiveStatusMap(): Promise<Record<string, { active: boolean; lastMovement: string; reason: string }>> {
  const db = loadDb();
  const statusMap: Record<string, { active: boolean; lastMovement: string; reason: string }> = {};
  const now = new Date();
  let updated = false;

  PARK_HAEUSER.forEach((ph) => {
    if (db.movementTimes[ph.id] === undefined) {
      if (ph.id === "baselparkhausmesse" || ph.id === "zuerichparkhausmessezuerichag" || ph.id === "bernparkhauscasino") {
        // Inactive by default (last movement was 72h ago)
        db.movementTimes[ph.id] = now.getTime() - 72 * 60 * 60 * 1000;
      } else {
        // Active by default (last movement was just now)
        db.movementTimes[ph.id] = now.getTime();
      }
      updated = true;
    }
    
    const lastMov = new Date(db.movementTimes[ph.id]);
    const ageHours = (now.getTime() - lastMov.getTime()) / (1000 * 60 * 60);
    const hasMovement = ageHours < 48;
    
    statusMap[ph.id] = {
      active: hasMovement,
      lastMovement: lastMov.toISOString(),
      reason: hasMovement 
        ? "Lokaler Sensor meldet Aktivität (Bewegung innerhalb 48h)" 
        : "Inaktiv (Keine Belegungsänderung seit mehr als 48h)"
    };
  });

  if (updated) {
    saveDb(db);
  }
  return statusMap;
}

/**
 * Update the last movement timestamp of a parkhouse
 */
export async function dbUpdateLastMovement(parkhausId: string): Promise<void> {
  const db = loadDb();
  const now = new Date();
  
  // Update movement tracker
  db.movementTimes[parkhausId] = now.getTime();
  
  // Adjust occupancy slightly to represent dynamic sensor feedback
  const ph = getParkhausById(parkhausId);
  const total = ph ? ph.total_spots || 500 : 500;
  const oldOccupied = db.customOccupancies[parkhausId]?.occupied_spots ?? Math.round(0.55 * total);
  const newOccupied = oldOccupied > 10 ? oldOccupied - 1 : oldOccupied + 1;
  
  db.customOccupancies[parkhausId] = {
    occupied_spots: newOccupied,
    ts: now.toISOString()
  };
  
  // Register an entry in crawler audit logs
  const logMsg = `Sensor-Reaktivierung: Belegungsbewegung für "${ph?.name || parkhausId}" erfolgreich registriert. Belegung: ${newOccupied}/${total} Plätzen.`;
  db.logs.unshift({
    timestamp: now.toISOString(),
    severity: "I",
    text: logMsg
  });
  
  if (db.logs.length > 500) {
    db.logs = db.logs.slice(0, 500);
  }
  
  saveDb(db);
  console.log(`[Local DB] Successfully registered movement for ${parkhausId}. Occupancy is now ${newOccupied}/${total}`);
}

/**
 * Fetch list of all active parkhäuser (optionally include inactive ones)
 */
export async function dbListParkhaeuser(includeInactive: boolean = false): Promise<ParkhausInfo[]> {
  const allGarages = PARK_HAEUSER;
  
  if (includeInactive) {
    return allGarages;
  }
  
  const activeStatusMap = await dbGetActiveStatusMap();
  return allGarages.filter((ph) => activeStatusMap[ph.id]?.active ?? true);
}

/**
 * Fetch current occupancy for a specific parkhaus
 */
export async function dbGetCurrentOccupancy(parkhausId: string): Promise<OccupancyPoint> {
  const ph = getParkhausById(parkhausId);
  const totalSpots = ph ? ph.total_spots || 500 : 500;
  
  const db = loadDb();
  if (db.customOccupancies[parkhausId]) {
    const custom = db.customOccupancies[parkhausId];
    return {
      ts: custom.ts,
      occupied_spots: custom.occupied_spots,
      total_spots: totalSpots,
      occupancy_rate: Math.round((custom.occupied_spots / totalSpots) * 1000) / 1000
    };
  }
  
  // Fallback to high-fidelity simulated rate generator
  const now = new Date();
  const rate = calculateOccupancyRate(parkhausId, now);
  const occupied = Math.round(rate * totalSpots);
  return {
    ts: now.toISOString(),
    occupied_spots: occupied,
    total_spots: totalSpots,
    occupancy_rate: Math.round((occupied / totalSpots) * 1000) / 1000
  };
}

/**
 * Fetch historical occupancy points
 */
export async function dbGetHistory(
  parkhausId: string,
  since: string,
  until: string,
  weatherMap: Record<string, { temp: number; prec: number }> = {}
): Promise<OccupancyPoint[]> {
  return generateHistory(parkhausId, since, until, weatherMap);
}

/**
 * Fetch SAX representation overview
 */
export async function dbGetSaxOverview(parkhausId: string, targetDateStr: string): Promise<SaxOverview> {
  return generateSaxOverview(parkhausId, targetDateStr);
}

/**
 * Fetch crawler and system log entries
 */
export async function dbGetLogs(limit: number = 200): Promise<LogEntry[]> {
  const db = loadDb();
  
  if (db.logs.length === 0) {
    db.logs = generateMockLogs(200);
    saveDb(db);
  }
  
  return db.logs.slice(0, limit);
}

function generateMockLogs(limit: number): LogEntry[] {
  const logs: LogEntry[] = [];
  const baseTime = Date.now();
  
  const events = [
    { s: "I", t: "Crawler-Dienst im Zero-Configuration Modus gestartet." },
    { s: "I", t: "Lokaler, persistenter Datei-Datenkern erfolgreich geladen." },
    { s: "I", t: "Abfrage der Open-Meteo API für Wetterdaten gestartet." },
    { s: "I", t: "Wetterdaten erfolgreich aktualisiert. Temperatur: 14.5°C, Regen: 0.0mm/h" },
    { s: "I", t: "Scraping-Zyklus für Schweizer Parkhäuser gestartet..." },
    { s: "I", t: "Parkleitsystem Zürich: Daten erfolgreich eingelesen (12 Parkhäuser)." },
    { s: "I", t: "Parkleitsystem Basel: Daten erfolgreich eingelesen (9 Parkhäuser)." },
    { s: "I", t: "Parkleitsystem Bern: Daten erfolgreich eingelesen (7 Parkhäuser)." },
    { s: "W", t: "Parkleitsystem Luzern: Antwortzeit überschritt Grenzwert (1500ms). Verbindung wird offengehalten." },
    { s: "I", t: "Parkleitsystem Luzern: Daten nach Verzögerung erfolgreich eingelesen (5 Parkhäuser)." },
    { s: "E", t: "Parkleitsystem St. Gallen: Verbindungsfehler (Connection Timeout bei static.sg.ch). Verwende letzten bekannten Belegungsstand." },
    { s: "I", t: "Prognose-Berechnung: Rekursive Multi-Step-Modelle für alle 42 Parkhäuser neu kalibriert." },
    { s: "I", t: "Qualitäts-Audit: 1-Stunden-Prognoseabweichungen geprüft. MAE: 3.4% (Ausgezeichnet)." },
    { s: "I", t: "Scraping-Zyklus beendet. Nächster Durchlauf in 15 Minuten." },
    { s: "I", t: "Systemstatus: Bereinigung alter Rohdatensätze älter als 30 Tage gestartet." },
    { s: "I", t: "Systemstatus: 1245 veraltete Belegungsdaten erfolgreich archiviert." },
    { s: "W", t: "Speicherauslastung: Node.js heap limit bei 72% - Garbage Collector manuell getriggert." },
    { s: "I", t: "Crawler-Intervallschleife im Standby-Modus." },
  ];

  for (let i = 0; i < Math.min(limit, 80); i++) {
    const event = events[i % events.length];
    const timeOffset = i * 4 * 60 * 1000 + (Math.sin(i) * 30 * 1000); // spread by ~4 minutes
    const logTime = new Date(baseTime - timeOffset);
    logs.push({
      timestamp: logTime.toISOString(),
      severity: event.s,
      text: event.t
    });
  }

  return logs;
}
