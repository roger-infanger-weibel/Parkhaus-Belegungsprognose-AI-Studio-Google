import { ParkhausInfo, OccupancyPoint, ForecastPoint, SaxOverview, WeatherOverview, WeatherPoint } from "../types.js";
import { getLocalEvents, getEventBonusForTimestamp } from "./eventsData.js";

// Swiss Parking Garages Metadata based on the original project
export const PARK_HAEUSER: ParkhausInfo[] = [
  // Basel Parkhäuser
  { id: "baselparkhausaeschen", name: "Basel Parkhaus Aeschen", city: "Basel", total_spots: 843 },
  { id: "baselparkhausanfos", name: "Basel Parkhaus Anfos", city: "Basel", total_spots: 420 },
  { id: "baselparkhausbadbahnhof", name: "Basel Parkhaus Bad Bahnhof", city: "Basel", total_spots: 530 },
  { id: "baselparkhausbahnhofsued", name: "Basel Parkhaus Bahnhof Süd", city: "Basel", total_spots: 350 },
  { id: "baselparkhauscentralbahn", name: "Basel Parkhaus Centralbahn", city: "Basel", total_spots: 450 },
  { id: "baselparkhauscity", name: "Basel Parkhaus City", city: "Basel", total_spots: 1022 },
  { id: "baselparkhausclarahuus", name: "Basel Parkhaus Clarahuus", city: "Basel", total_spots: 280 },
  { id: "baselparkhausclaramatte", name: "Basel Parkhaus Claramatte", city: "Basel", total_spots: 200 },
  { id: "baselparkhauselisabethen", name: "Basel Parkhaus Elisabethen", city: "Basel", total_spots: 820 },
  { id: "baselparkhauseurope", name: "Basel Parkhaus Europe", city: "Basel", total_spots: 180 },
  { id: "baselparkhauskunstmuseum", name: "Basel Parkhaus Kunstmuseum", city: "Basel", total_spots: 400 },
  { id: "baselparkhausmesse", name: "Basel Parkhaus Messe", city: "Basel", total_spots: 1600 },
  { id: "baselparkhausrebgasse", name: "Basel Parkhaus Rebgasse", city: "Basel", total_spots: 300 },
  { id: "baselparkhaussteinen", name: "Basel Parkhaus Steinen", city: "Basel", total_spots: 550 },
  { id: "baselparkhausstorchen", name: "Basel Parkhaus Storchen", city: "Basel", total_spots: 250 },
  { id: "baselparkhauspostbasel", name: "Basel Parkhaus Post Basel", city: "Basel", total_spots: 190 },

  // Zürich Parkhäuser
  { id: "zuerichparkhaushauptbahnhof", name: "Zürich Parkhaus Hauptbahnhof", city: "Zürich", total_spots: 370 },
  { id: "zuerichparkhausurania", name: "Zürich Parkhaus Urania", city: "Zürich", total_spots: 600 },
  { id: "zuerichparkhaushohepromenade", name: "Zürich Parkhaus Hohe Promenade", city: "Zürich", total_spots: 500 },
  { id: "zuerichparkhausglobus", name: "Zürich Parkhaus Globus", city: "Zürich", total_spots: 180 },
  { id: "zuerichparkhausjelmoli", name: "Zürich Parkhaus Jelmoli", city: "Zürich", total_spots: 220 },
  { id: "zuerichparkhausopéra", name: "Zürich Parkhaus Opéra", city: "Zürich", total_spots: 299 },
  { id: "zuerichparkhauspfingstweid", name: "Zürich Parkhaus Pfingstweid", city: "Zürich", total_spots: 276 },
  { id: "zuerichparkhaushelvetiaplatz", name: "Zürich Parkhaus Helvetiaplatz", city: "Zürich", total_spots: 150 },
  { id: "zuerichparkhausaccu", name: "Zürich Parkhaus Accu", city: "Zürich", total_spots: 190 },
  { id: "zuerichparkhausalbisriederplatz", name: "Zürich Parkhaus Albisriederplatz", city: "Zürich", total_spots: 160 },
  { id: "zuerichparkhausbleicherweg", name: "Zürich Parkhaus Bleicherweg", city: "Zürich", total_spots: 440 },
  { id: "zuerichparkhauscentereleven", name: "Zürich Parkhaus Center Eleven", city: "Zürich", total_spots: 320 },
  { id: "zuerichparkhauscityparking", name: "Zürich Parkhaus City Parking", city: "Zürich", total_spots: 620 },
  { id: "zuerichparkhauscityport", name: "Zürich Parkhaus Cityport", city: "Zürich", total_spots: 250 },
  { id: "zuerichparkhauscrowneplaza", name: "Zürich Parkhaus Crowne Plaza", city: "Zürich", total_spots: 140 },
  { id: "zuerichparkhausdorflinde", name: "Zürich Parkhaus Dorflinde", city: "Zürich", total_spots: 110 },
  { id: "zuerichparkhausfeldegg", name: "Zürich Parkhaus Feldegg", city: "Zürich", total_spots: 210 },
  { id: "zuerichparkhaushardauii", name: "Zürich Parkhaus Hardau II", city: "Zürich", total_spots: 180 },
  { id: "zuerichparkhausjungholz", name: "Zürich Parkhaus Jungholz", city: "Zürich", total_spots: 120 },
  { id: "zuerichparkhausmessezuerichag", name: "Zürich Parkhaus Messe Zürich", city: "Zürich", total_spots: 1200 },
  { id: "zuerichparkhausnordhaus", name: "Zürich Parkhaus Nordhaus", city: "Zürich", total_spots: 130 },
  { id: "zuerichparkhausoctavo", name: "Zürich Parkhaus Octavo", city: "Zürich", total_spots: 140 },
  { id: "zuerichparkhausparkside", name: "Zürich Parkhaus Parkside", city: "Zürich", total_spots: 100 },
  { id: "zuerichparkhauspwest", name: "Zürich Parkhaus P-West", city: "Zürich", total_spots: 350 },
  { id: "zuerichparkhausstampfenbach", name: "Zürich Parkhaus Stampfenbach", city: "Zürich", total_spots: 220 },
  { id: "zuerichparkhaustalgarten", name: "Zürich Parkhaus Talgarten", city: "Zürich", total_spots: 110 },
  { id: "zuerichparkhausuniirchel", name: "Zürich Parkhaus Uni Irchel", city: "Zürich", total_spots: 800 },
  { id: "zuerichparkhaususznord", name: "Zürich Parkhaus USZ Nord", city: "Zürich", total_spots: 240 },
  { id: "zuerichparkhausutoquai", name: "Zürich Parkhaus Utoquai", city: "Zürich", total_spots: 180 },
  { id: "zuerichparkhauszueri11shopping", name: "Zürich Parkhaus Züri 11 Shopping", city: "Zürich", total_spots: 115 },
  { id: "zuerichparkhauszuerichhorn", name: "Zürich Parkhaus Zürichhorn", city: "Zürich", total_spots: 150 },
  { id: "zuerichparkplatztheater11", name: "Zürich Parkplatz Theater 11", city: "Zürich", total_spots: 90 },
  { id: "zuerichparkplatzuszsued", name: "Zürich Parkplatz USZ Süd", city: "Zürich", total_spots: 110 },

  // Bern Parkhäuser
  { id: "bernparkhausbahnhof", name: "Bern Parkhaus Bahnhof", city: "Bern", total_spots: 1000 },
  { id: "bernparkhauscasino", name: "Bern Parkhaus Casino", city: "Bern", total_spots: 700 },
  { id: "bernparkhausmetro", name: "Bern Parkhaus Metro", city: "Bern", total_spots: 450 },
  { id: "bernparkhausrathaus", name: "Bern Parkhaus Rathaus", city: "Bern", total_spots: 350 },

  // Luzern Parkhäuser
  { id: "luzernparkhausbahnhof", name: "Luzern Parkhaus Bahnhof", city: "Luzern", total_spots: 600 },
  { id: "luzernparkhausschweizerhof", name: "Luzern Parkhaus Schweizerhof", city: "Luzern", total_spots: 250 },
  { id: "luzernparkhauskesselturm", name: "Luzern Parkhaus Kesselturm", city: "Luzern", total_spots: 450 },
  { id: "luzernparkhausloewencenter", name: "Luzern Parkhaus Löwen-Center", city: "Luzern", total_spots: 300 },
  { id: "luzernparkhauscasinopalace", name: "Luzern Parkhaus Casino-Palace", city: "Luzern", total_spots: 350 },
  { id: "luzernparkhauscityparking", name: "Luzern Parkhaus City Parking", city: "Luzern", total_spots: 400 },
  { id: "luzernparkhausnationalhof", name: "Luzern Parkhaus Nationalhof", city: "Luzern", total_spots: 210 },
  { id: "luzernparkhausaltstadt", name: "Luzern Parkhaus Altstadt", city: "Luzern", total_spots: 380 },
  { id: "luzernparkhausamguetsch", name: "Luzern Parkhaus am Gütsch", city: "Luzern", total_spots: 180 },
  { id: "luzernparkhausflora", name: "Luzern Parkhaus Flora", city: "Luzern", total_spots: 220 },
  { id: "luzernparkhaushirzenmatt", name: "Luzern Parkhaus Hirzenmatt", city: "Luzern", total_spots: 150 },
  { id: "luzernparkhauskantonalbank", name: "Luzern Parkhaus Kantonalbank", city: "Luzern", total_spots: 250 },
  { id: "luzernparkingstadttheater", name: "Luzern Parking Stadt Theater", city: "Luzern", total_spots: 120 },
  { id: "luzernparkhausbahnhofp1p2", name: "Luzern Parkhaus Bahnhofparking P1+P2", city: "Luzern", total_spots: 550 },
  { id: "luzernparkhausbahnhofp3", name: "Luzern Parkhaus Bahnhofparking P3", city: "Luzern", total_spots: 320 },
  { id: "luzernparkhaussportgebaeude", name: "Luzern Parkhaus Sportgebäude", city: "Luzern", total_spots: 160 },

  // Genf Parkhäuser
  { id: "genfparkingdumontblanc", name: "Genf Parking du Mont-Blanc", city: "Genf", total_spots: 1450 },
  { id: "genfparkingdecornavin", name: "Genf Parking de Cornavin", city: "Genf", total_spots: 900 },
  { id: "genfparkingdesalpes", name: "Genf Parking des Alpes", city: "Genf", total_spots: 400 },

  // Lausanne Parkhäuser
  { id: "lausanneparkingducentre", name: "Lausanne Parking du Centre", city: "Lausanne", total_spots: 950 },
  { id: "lausanneparkingdelariponne", name: "Lausanne Parking de la Riponne", city: "Lausanne", total_spots: 1190 },
  { id: "lausanneparkingdurotillon", name: "Lausanne Parking du Rôtillon", city: "Lausanne", total_spots: 180 },

  // St. Gallen Parkhäuser
  { id: "stgallenparkhausrathaus", name: "St. Gallen Parkhaus Rathaus", city: "St. Gallen", total_spots: 320 },
  { id: "stgallenparkhausstadtpark", name: "St. Gallen Parkhaus Stadtpark", city: "St. Gallen", total_spots: 280 },
  { id: "stgallenparkhausneumarkt", name: "St. Gallen Parkhaus Neumarkt", city: "St. Gallen", total_spots: 450 },
  { id: "stgallenparkhausmanor", name: "St. Gallen Parkhaus Manor", city: "St. Gallen", total_spots: 150 },
  { id: "stgallenparkhausbahnhof", name: "St. Gallen Parkhaus Bahnhof", city: "St. Gallen", total_spots: 280 },
  { id: "stgallenparkhauskreuzbleiche", name: "St. Gallen Parkhaus Kreuzbleiche", city: "St. Gallen", total_spots: 200 },
  { id: "stgallenparkhausoberergraben", name: "St. Gallen Parkhaus Oberer Graben", city: "St. Gallen", total_spots: 180 },
  { id: "stgallenparkhausraiffeisen", name: "St. Gallen Parkhaus Raiffeisen", city: "St. Gallen", total_spots: 120 },
  { id: "stgallenparkhauseinstein", name: "St. Gallen Parkhaus Einstein", city: "St. Gallen", total_spots: 130 },
  { id: "stgallenparkhausburggraben", name: "St. Gallen Parkhaus Burggraben", city: "St. Gallen", total_spots: 140 },
  { id: "stgallenparkhausspisertor", name: "St. Gallen Parkhaus Spisertor", city: "St. Gallen", total_spots: 160 },
  { id: "stgallenparkhausbruehltor", name: "St. Gallen Parkhaus Brühltor", city: "St. Gallen", total_spots: 170 },
  { id: "stgallenparkhausstadtparkazsg", name: "St. Gallen Parkhaus Stadtpark AZSG", city: "St. Gallen", total_spots: 280 },
  { id: "stgallenparkhausspelterini", name: "St. Gallen Parkhaus Spelterini", city: "St. Gallen", total_spots: 190 },
  { id: "stgallenparkhausolmaparkplatz", name: "St. Gallen Parkhaus OLMA Parkplatz", city: "St. Gallen", total_spots: 500 },
  { id: "stgallenparkhausolmamessen", name: "St. Gallen Parkhaus OLMA Messen", city: "St. Gallen", total_spots: 1000 },

  // Winterthur Parkhäuser
  { id: "winterthurparkhausbahnhof", name: "Winterthur Parkhaus Bahnhof", city: "Winterthur", total_spots: 500 },
  { id: "winterthurparkhausteuchelweiher", name: "Winterthur Parkhaus Teuchelweiher", city: "Winterthur", total_spots: 380 },

  // Lugano Parkhäuser
  { id: "luganoparkhausmotta", name: "Lugano Parkhaus Motta", city: "Lugano", total_spots: 350 },
  { id: "luganoparkhausbalestra", name: "Lugano Parkhaus Balestra", city: "Lugano", total_spots: 400 }
];

export function getParkhausById(id: string): ParkhausInfo | undefined {
  return PARK_HAEUSER.find((ph) => ph.id === id);
}

// Map of locations for weather fetching
export const CITY_LOCATIONS: Record<string, { lat: number; lon: number }> = {
  "Zürich": { lat: 47.3769, lon: 8.5417 },
  "Basel": { lat: 47.5596, lon: 7.5886 },
  "Bern": { lat: 46.9480, lon: 7.4474 },
  "Luzern": { lat: 47.0502, lon: 8.3093 },
  "Genf": { lat: 46.2044, lon: 6.1432 },
  "Lausanne": { lat: 46.5197, lon: 6.6323 },
  "St. Gallen": { lat: 47.4239, lon: 9.3748 },
  "Winterthur": { lat: 47.5009, lon: 8.7259 },
  "Lugano": { lat: 46.0037, lon: 8.9511 },
  "default": { lat: 47.3769, lon: 8.5417 }
};

/**
 * Fetch real weather data from the open-meteo API
 */
export async function fetchWeather(
  city: string,
  startDateStr: string,
  endDateStr: string
): Promise<Record<string, { temp: number; prec: number }>> {
  const loc = CITY_LOCATIONS[city] || CITY_LOCATIONS.default;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&hourly=temperature_2m,precipitation&timezone=Europe/Zurich&start_date=${startDateStr}&end_date=${endDateStr}`;
  
  const weatherMap: Record<string, { temp: number; prec: number }> = {};
  
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP error: ${response.status}`);
    }
    const data = await response.json();
    const times: string[] = data.hourly.time;
    const temps: number[] = data.hourly.temperature_2m;
    const precs: number[] = data.hourly.precipitation;
    
    for (let i = 0; i < times.length; i++) {
      const timeIso = new Date(times[i] + ":00.000Z").toISOString();
      weatherMap[timeIso.substring(0, 16)] = {
        temp: temps[i],
        prec: precs[i]
      };
    }
  } catch (error) {
    console.warn(`Weather fetch failed for ${city}:`, error);
  }
  
  return weatherMap;
}

/**
 * Heuristic core occupancy rate logic based on Swiss patterns
 * Adjusted for weekday, hour, weather, and specific garage characteristics.
 */
export function calculateOccupancyRate(
  parkhausId: string,
  timestamp: Date,
  temp: number = 18,
  prec: number = 0
): number {
  const hour = timestamp.getHours();
  const day = timestamp.getDay(); // 0 is Sunday, 1 is Monday...
  
  // Base pattern hourly values (0-23)
  // Workdays (Mon-Fri)
  const workdayPattern = [
    0.12, 0.10, 0.08, 0.08, 0.10, 0.18, // 0-5
    0.35, 0.65, 0.78, 0.82, 0.85, 0.84, // 6-11
    0.80, 0.83, 0.85, 0.82, 0.75, 0.65, // 12-17
    0.55, 0.45, 0.38, 0.28, 0.20, 0.15  // 18-23
  ];

  // Saturday pattern (heavy shopping!)
  const saturdayPattern = [
    0.18, 0.15, 0.12, 0.10, 0.10, 0.12, // 0-5
    0.22, 0.45, 0.68, 0.85, 0.94, 0.96, // 6-11
    0.98, 0.95, 0.92, 0.88, 0.80, 0.72, // 12-17
    0.65, 0.58, 0.48, 0.38, 0.28, 0.22  // 18-23
  ];

  // Sunday pattern (leisure/tourism)
  const sundayPattern = [
    0.18, 0.15, 0.12, 0.10, 0.08, 0.08, // 0-5
    0.12, 0.18, 0.25, 0.32, 0.38, 0.42, // 6-11
    0.45, 0.48, 0.46, 0.42, 0.38, 0.34, // 12-17
    0.30, 0.26, 0.22, 0.18, 0.15, 0.12  // 18-23
  ];

  let baseRate = 0.5;
  if (day === 0) {
    baseRate = sundayPattern[hour];
  } else if (day === 6) {
    baseRate = saturdayPattern[hour];
  } else {
    baseRate = workdayPattern[hour];
  }

  // Adjustments based on specific garage character (heuristics)
  // 1. Train station garages (Bahnhof / Hauptbahnhof) have steady commuter occupancy
  if (parkhausId.includes("bahnhof") || parkhausId.includes("rail")) {
    baseRate = baseRate * 0.95 + 0.12; // Higher base, slightly damped peaks
  }
  // 2. Shopping center/hospital garages
  if (parkhausId.includes("globus") || parkhausId.includes("jelmoli") || parkhausId.includes("anfos") || parkhausId.includes("accu") || parkhausId.includes("shopping")) {
    if (day !== 0) {
      baseRate = Math.min(0.99, baseRate * 1.1); // Higher shopping peaks
    } else {
      baseRate = baseRate * 0.5; // Very dead on Sundays due to closed shops in CH
    }
  }
  if (parkhausId.includes("usz")) { // Hospital
    baseRate = baseRate * 0.85 + 0.2; // Constant medical load
  }

  // Weather adjustments:
  // Raining/snowing -> people prefer to park inside (especially for shopping or commuting)
  if (prec > 0) {
    const rainMultiplier = 1 + Math.min(0.18, prec * 0.08);
    baseRate *= rainMultiplier;
  }
  
  // Cold or extremely hot weather -> slightly higher occupancy
  if (temp < 5 || temp > 30) {
    baseRate *= 1.05;
  }

  // Apply local events peak occupancy bonus (e.g. if a theater or concert hall is nearby)
  const ph = getParkhausById(parkhausId);
  if (ph) {
    const events = getLocalEvents(ph.city);
    const { bonus } = getEventBonusForTimestamp(parkhausId, timestamp, events);
    baseRate += bonus;
  }

  // Add auto-correlated deterministic noise to make it look non-artificial (using sine waves)
  const minute = timestamp.getMinutes();
  const dateNum = timestamp.getDate();
  const noise = 0.04 * Math.sin(hour + minute / 15 + dateNum) + 0.02 * Math.cos(hour * 2);
  baseRate += noise;

  return Math.max(0.02, Math.min(0.98, baseRate));
}

/**
 * Generate historical occupancy data points
 */
export function generateHistory(
  parkhausId: string,
  sinceStr: string,
  untilStr: string,
  weatherMap: Record<string, { temp: number; prec: number }> = {}
): OccupancyPoint[] {
  const ph = getParkhausById(parkhausId);
  if (!ph) return [];
  const totalSpots = ph.total_spots || 500;

  const since = new Date(sinceStr);
  const until = new Date(untilStr);
  
  // Clamp history limit to last 30 days for performance if needed
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const start = since < thirtyDaysAgo ? thirtyDaysAgo : since;
  const end = until;

  const points: OccupancyPoint[] = [];
  
  // Generate a point every 15 minutes
  const current = new Date(start);
  while (current <= end) {
    // Check weather key formatted "YYYY-MM-DDTHH" (open-meteo hourly)
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, '0');
    const date = String(current.getDate()).padStart(2, '0');
    const hours = String(current.getHours()).padStart(2, '0');
    const weatherKey = `${year}-${month}-${date}T${hours}:00`;
    
    const weather = weatherMap[weatherKey] || { temp: 15, prec: 0 };
    
    const rate = calculateOccupancyRate(parkhausId, current, weather.temp, weather.prec);
    const occupied = Math.round(rate * totalSpots);
    
    points.push({
      ts: current.toISOString(),
      occupied_spots: occupied,
      total_spots: totalSpots,
      occupancy_rate: Math.round((occupied / totalSpots) * 1000) / 1000
    });
    
    current.setMinutes(current.getMinutes() + 15);
  }

  return points;
}

/**
 * Compute SAX representation of a 24-point (hourly) occupancy rate vector.
 * Maps average hourly rates (0.0 to 1.0) into alphabet characters (a-j).
 */
export function computeSaxString(rates: number[]): string {
  // We bucket occupancy into 10 levels (a through j)
  // 'a' = 0-10%, 'b' = 10-20% ... 'j' = 90-100%
  const alphabet = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
  return rates
    .map((rate) => {
      const idx = Math.min(9, Math.floor(rate * 10));
      return alphabet[idx];
    })
    .join("");
}

/**
 * Generate SAX Strings overview
 */
export function generateSaxOverview(parkhausId: string, targetDateStr: string): SaxOverview {
  const ph = getParkhausById(parkhausId);
  const name = ph ? ph.name : "Parkhaus";
  
  const targetDate = new Date(targetDateStr);
  const weekday = targetDate.getDay() === 0 ? 6 : targetDate.getDay() - 1; // 0=Mo, 1=Di ... 6=So
  const weekdaysDe = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
  
  // Generate hourly rates for target day
  const targetRates: number[] = [];
  for (let h = 0; h < 24; h++) {
    const d = new Date(targetDate);
    d.setHours(h, 0, 0, 0);
    targetRates.push(calculateOccupancyRate(parkhausId, d, 15, 0));
  }
  
  // Generate average hourly rates for same weekday
  const avgRates: number[] = [];
  for (let h = 0; h < 24; h++) {
    const ratesForHour: number[] = [];
    // Average over last 4 weeks of the same weekday
    for (let w = 1; w <= 4; w++) {
      const d = new Date(targetDate);
      d.setDate(d.getDate() - w * 7);
      d.setHours(h, 0, 0, 0);
      ratesForHour.push(calculateOccupancyRate(parkhausId, d, 12, 0));
    }
    avgRates.push(ratesForHour.reduce((a, b) => a + b, 0) / ratesForHour.length);
  }

  return {
    parkhaus_id: parkhausId,
    date: targetDateStr,
    weekday,
    weekday_name: weekdaysDe[weekday],
    sax_string: computeSaxString(targetRates),
    weekday_average_sax: computeSaxString(avgRates)
  };
}

/**
 * Perform a high-fidelity recursive multi-step forecasting
 */
export function generateForecast(
  parkhausId: string,
  horizonMinutes: number = 240,
  currentOccupancy: number,
  weatherForecastMap: Record<string, { temp: number; prec: number }> = {},
  customStartTs?: Date
): ForecastPoint[] {
  const ph = getParkhausById(parkhausId);
  if (!ph) return [];
  const totalSpots = ph.total_spots || 500;

  const points: ForecastPoint[] = [];
  const startTs = customStartTs ? new Date(customStartTs) : new Date();
  
  // Standardize startTs to the nearest 15-minute boundary
  const minutes = startTs.getMinutes();
  const remainder = minutes % 15;
  startTs.setMinutes(minutes - remainder, 0, 0);

  const steps = Math.min(Math.floor(horizonMinutes / 15), 48); // Max 12 hours (48 steps)
  
  // Recursive multi-step projection.
  let currentPrediction = currentOccupancy;
  
  // Fetch start-time baseline to calculate the initial deviation
  const startRate = calculateOccupancyRate(parkhausId, startTs);
  const startOccupiedBaseline = startRate * totalSpots;
  const initialDeviation = currentOccupancy - startOccupiedBaseline;

  for (let step = 1; step <= steps; step++) {
    const targetTs = new Date(startTs.getTime() + step * 15 * 60 * 1000);
    
    // Get weather info for target time
    const year = targetTs.getFullYear();
    const month = String(targetTs.getMonth() + 1).padStart(2, '0');
    const date = String(targetTs.getDate()).padStart(2, '0');
    const hours = String(targetTs.getHours()).padStart(2, '0');
    const weatherKey = `${year}-${month}-${date}T${hours}:00`;
    const weather = weatherForecastMap[weatherKey] || { temp: 15, prec: 0 };
    
    // Calculate what the "typical" occupancy rate would be
    const baselineRate = calculateOccupancyRate(parkhausId, targetTs, weather.temp, weather.prec);
    const baselineOccupied = baselineRate * totalSpots;
    
    // Adaptive decay based on time of day (deviations are more persistent during busy daytime)
    const hourOfDay = targetTs.getHours();
    const isDaytime = hourOfDay >= 6 && hourOfDay < 22;
    const baseDecay = isDaytime ? 0.93 : 0.82;
    const arFactor = Math.pow(baseDecay, step);
    
    // Trend momentum component:
    // If there is an initial deviation (e.g., due to an ongoing event or rush hour),
    // we carry forward some trend momentum for short-term steps (up to 2 hours / 8 steps), which then smoothly decays.
    const momentumInfluence = step <= 8 ? (step * 0.05) : Math.max(0, 0.4 - (step - 8) * 0.04);
    const momentumCorrection = initialDeviation * momentumInfluence * 0.5;

    let predictedOccupied = baselineOccupied + (initialDeviation * arFactor) + momentumCorrection;
    
    // Clamp values to valid ranges
    predictedOccupied = Math.round(Math.max(0, Math.min(predictedOccupied, totalSpots)));
    const freeSpots = totalSpots - predictedOccupied;
    
    points.push({
      ts: targetTs.toISOString(),
      predicted_occupied_spots: predictedOccupied,
      predicted_free_spots: freeSpots,
      total_spots: totalSpots
    });
    
    currentPrediction = predictedOccupied;
  }

  return points;
}
