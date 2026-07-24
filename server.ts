import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { dbListParkhaeuser, dbGetCurrentOccupancy, dbGetHistory, dbGetSaxOverview, dbGetLogs, dbGetActiveStatusMap, dbUpdateLastMovement } from "./src/utils/db.js";
import { fetchWeather, generateForecast, CITY_LOCATIONS, getParkhausById } from "./src/utils/parkhausData.js";
import { updateForecastQualityLogs, getQualitySummaries, getDetailedEvaluations, getOverallQualityTrend } from "./src/utils/forecastQuality.js";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Force browser to always request the freshest data and assets without caching
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});

// Enable JSON bodies
app.use(express.json());

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// ==========================================
// API Endpoints
// ==========================================

// 1. Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// 1.5 Get crawler / system logs
app.get("/api/logs", async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 200;
    const logs = await dbGetLogs(limit);
    res.json(logs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 1.6 Get active status map of all parkhäuser
app.get("/api/parkhaeuser/status", async (req, res) => {
  try {
    const statusMap = await dbGetActiveStatusMap();
    res.json(statusMap);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 1.7 Trigger activity / reactivation for a parkhaus
app.post("/api/parkhaus/:id/reaktivieren", async (req, res) => {
  try {
    const { id } = req.params;
    await dbUpdateLastMovement(id);
    res.json({ success: true, message: `Parkhaus ${id} wurde reaktiviert.` });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Get all parkhäuser
app.get("/api/parkhaeuser", async (req, res) => {
  try {
    const list = await dbListParkhaeuser();
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2.5 Get current occupancy for ALL parkhäuser
app.get("/api/parkhaeuser/aktuell", async (req, res) => {
  try {
    const list = await dbListParkhaeuser(true);
    const activeStatusMap = await dbGetActiveStatusMap();
    const results = await Promise.all(
      list.map(async (ph) => {
        const status = activeStatusMap[ph.id];
        const isActive = status ? status.active : true;
        try {
          const current = await dbGetCurrentOccupancy(ph.id);
          return {
            id: ph.id,
            name: ph.name,
            city: ph.city,
            total_spots: ph.total_spots || 500,
            occupied_spots: current.occupied_spots,
            free_spots: Math.max(0, (ph.total_spots || 500) - current.occupied_spots),
            occupancy_rate: current.occupied_spots / (ph.total_spots || 500),
            ts: current.ts,
            active: isActive
          };
        } catch (e) {
          return {
            id: ph.id,
            name: ph.name,
            city: ph.city,
            total_spots: ph.total_spots || 500,
            occupied_spots: 0,
            free_spots: ph.total_spots || 500,
            occupancy_rate: 0,
            ts: new Date().toISOString(),
            active: isActive
          };
        }
      })
    );
    res.json(results);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Get current occupancy for a garage
app.get("/api/parkhaus/:id/aktuell", async (req, res) => {
  try {
    const current = await dbGetCurrentOccupancy(req.params.id);
    res.json(current);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

// 4. Get occupancy history for a garage
app.get("/api/parkhaus/:id/verlauf", async (req, res) => {
  try {
    const id = req.params.id;
    const von = req.query.von as string;
    const bis = req.query.bis as string;
    
    if (!von || !bis) {
      return res.status(400).json({ error: "Query parameters 'von' and 'bis' (YYYY-MM-DD) are required." });
    }
    
    const ph = getParkhausById(id);
    if (!ph) {
      return res.status(404).json({ error: `Parkhaus ${id} not found.` });
    }
    
    // Fetch real weather forecast/archive if we want weather-influenced history
    // Parse to date-only (YYYY-MM-DD) for open-meteo API, keeping the full TS for dbGetHistory to avoid today's gap
    const weatherMap = await fetchWeather(ph.city, von.substring(0, 10), bis.substring(0, 10));
    const history = await dbGetHistory(id, von, bis, weatherMap);
    res.json(history);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Get occupancy forecast for a garage
app.get("/api/parkhaus/:id/prognose", async (req, res) => {
  try {
    const id = req.params.id;
    const horizonMinutes = parseInt((req.query.horizon_minutes as string) || "240");
    
    if (horizonMinutes <= 0 || horizonMinutes > 720) {
      return res.status(400).json({ error: "horizon_minutes must be between 15 and 720 (12 hours)." });
    }
    
    const ph = getParkhausById(id);
    if (!ph) {
      return res.status(404).json({ error: `Parkhaus ${id} not found.` });
    }
    
    // Get current occupancy to seed the forecast
    const current = await dbGetCurrentOccupancy(id);
    
    // Fetch upcoming weather forecast for recursive steps
    const today = new Date();
    const futureDate = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const formatDate = (d: Date) => d.toISOString().substring(0, 10);
    
    const weatherForecastMap = await fetchWeather(ph.city, formatDate(today), formatDate(futureDate));
    
    const points = generateForecast(id, horizonMinutes, current.occupied_spots, weatherForecastMap);
    
    res.json({
      parkhaus_id: id,
      generated_at: new Date().toISOString(),
      horizon_minutes: horizonMinutes,
      points
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Get SAX daily metrics overview
app.get("/api/parkhaus/:id/sax", async (req, res) => {
  try {
    const id = req.params.id;
    const todayStr = new Date().toISOString().substring(0, 10);
    const date = (req.query.date as string) || todayStr;
    
    const overview = await dbGetSaxOverview(id, date);
    res.json(overview);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 7. Get weather forecast overview
app.get("/api/parkhaus/:id/wetter", async (req, res) => {
  try {
    const id = req.params.id;
    const ph = getParkhausById(id);
    if (!ph) {
      return res.status(404).json({ error: `Parkhaus ${id} not found.` });
    }
    
    const today = new Date();
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const formatDate = (d: Date) => d.toISOString().substring(0, 10);
    
    const weatherMap = await fetchWeather(ph.city, formatDate(today), formatDate(tomorrow));
    
    // Convert to API schema
    const forecastPoints: any[] = [];
    let currentPoint: any = null;
    
    const currentHourStr = today.toISOString().substring(0, 13);
    
    for (const [key, val] of Object.entries(weatherMap)) {
      const point = {
        ts: key + ":00.000Z",
        temperature: val.temp,
        precipitation: val.prec
      };
      
      forecastPoints.push(point);
      
      if (key.startsWith(currentHourStr)) {
        currentPoint = point;
      }
    }
    
    // Sort chronologically and take next 12 hours
    forecastPoints.sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());
    const startIndex = currentPoint ? forecastPoints.findIndex(p => p.ts === currentPoint.ts) : 0;
    const relevantForecast = forecastPoints.slice(startIndex, startIndex + 12);
    
    res.json({
      current: currentPoint || relevantForecast[0] || null,
      forecast: relevantForecast
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 7b. Get forecast quality summaries for all garages
app.get("/api/forecast-quality/summaries", (req, res) => {
  try {
    const city = (req.query.city as string) || "All";
    const summaries = getQualitySummaries(city);
    res.json(summaries);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 7c. Get detailed forecast quality history for a single garage
app.get("/api/forecast-quality/details/:id", (req, res) => {
  try {
    const id = req.params.id;
    const limit = parseInt((req.query.limit as string) || "24");
    const details = getDetailedEvaluations(id, limit);
    res.json(details);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 7cc. Get daily average quality trend for the last 7 days
app.get("/api/forecast-quality/trend", (req, res) => {
  try {
    const city = (req.query.city as string) || "All";
    const parkhausId = (req.query.parkhausId as string) || "";
    const trend = getOverallQualityTrend(city, parkhausId);
    res.json(trend);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 7d. Manually trigger a forecast quality logging cycle (for immediate updates)
app.post("/api/forecast-quality/trigger-update", async (req, res) => {
  try {
    await updateForecastQualityLogs();
    res.json({ success: true, message: "Forecast quality logs successfully updated." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 8. Gemini-powered chat assistant
app.post("/api/ask-assistant", async (req, res) => {
  try {
    const { message, parkhaus_id } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    // Fetch all active parkhäuser dynamically to build the assistant prompt
    const list = await dbListParkhaeuser();
    const availableCities = Array.from(new Set(list.map((p) => p.city))).filter(Boolean).join(", ");
    const availableGarages = list.map((p) => `"${p.name}" (${p.city})`).join(", ");

    // Prepare contextual data for the LLM
    let contextData = "";
    
    if (parkhaus_id) {
      const ph = getParkhausById(parkhaus_id);
      if (ph) {
        const current = await dbGetCurrentOccupancy(parkhaus_id);
        const freeSpots = current.total_spots - current.occupied_spots;
        const occupancyPercent = Math.round((current.occupied_spots / current.total_spots) * 100);
        
        // Fetch brief forecast for the next 4 hours
        const forecastRes = generateForecast(parkhaus_id, 240, current.occupied_spots);
        const nextHour = forecastRes[3] || forecastRes[forecastRes.length - 1]; // ~1 hour
        const nextFourHours = forecastRes[forecastRes.length - 1]; // ~4 hours
        
        contextData = `
Hier sind die echten, aktuellen Echtzeitdaten für das ausgewählte Parkhaus "${ph.name}" in ${ph.city}:
- Gesamtparkplätze: ${current.total_spots}
- Belegte Parkplätze: ${current.occupied_spots}
- Freie Parkplätze: ${freeSpots}
- Belegungsgrad: ${occupancyPercent}%
- Letzte Aktualisierung: ${new Date(current.ts).toLocaleTimeString("de-CH")} Uhr

KI-basierte Belegungsprognosen für "${ph.name}":
- In 1 Stunde (ca. ${nextHour ? new Date(nextHour.ts).toLocaleTimeString("de-CH") : "n/a"} Uhr): voraussichtlich ${nextHour ? nextHour.predicted_occupied_spots : "n/a"} belegt (${nextHour ? nextHour.predicted_free_spots : "n/a"} freie Plätze)
- In 4 Stunden (ca. ${nextFourHours ? new Date(nextFourHours.ts).toLocaleTimeString("de-CH") : "n/a"} Uhr): voraussichtlich ${nextFourHours ? nextFourHours.predicted_occupied_spots : "n/a"} belegt (${nextFourHours ? nextFourHours.predicted_free_spots : "n/a"} freie Plätze)
`;
      }
    }

    const systemInstruction = `
Du bist "Claude / Gemini", der intelligente KI-Assistent für das Schweizer Parkhaus-Prognose-Dashboard.
Du sprichst Deutsch und antwortest professionell, freundlich und sachlich.

WICHTIGE REGELN:
1. Verwende AUSSCHLIESSLICH die folgenden realen Belegungsdaten, um Fragen zur Belegung des ausgewählten Parkhauses zu beantworten.
2. Erfinde NIEMALS Zahlen oder Daten, die nicht in den untenstehenden Daten aufgeführt sind.
3. Wenn der Benutzer nach Prognosen fragt, die über 4 Stunden hinausgehen, erkläre höflich, dass die Prognose aus Präzisionsgründen auf maximal 8 Stunden begrenzt ist und du derzeit Daten für bis zu 4 Stunden hast.
4. Falls kein Parkhaus ausgewählt ist oder der Benutzer nach einer Übersicht oder anderen Städten/Parkhäusern fragt, weise ihn freundlich auf die zur Verfügung stehenden Optionen hin:
   - Unterstützte Städte im System: ${availableCities}
   - Unterstützte Parkhäuser im System: ${availableGarages}

${contextData ? contextData : "Derzeit ist kein Parkhaus ausgewählt. Bitte weise den Benutzer darauf hin, ein Parkhaus aus dem Dropdown-Menü im Dashboard auszuwählen, damit du Echtzeitdaten und Prognosen anzeigen kannst."}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: message,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    res.json({ reply: response.text || "Entschuldigung, ich konnte keine Antwort generieren." });
  } catch (error: any) {
    console.error("Gemini API error:", error);
    res.status(500).json({ error: "Fehler bei der Kommunikation mit dem KI-Assistenten." });
  }
});

// ==========================================
// Vite Dev Server / Static Hosting setup
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Server listening on http://localhost:${PORT}`);
    
    // Initial evaluation and seeding, run asynchronously so as not to block port binding
    updateForecastQualityLogs()
      .then(() => {
        console.log("📈 Forecast Quality Logs successfully initialized!");
      })
      .catch((e) => {
        console.error("Failed to initialize Forecast Quality Logs:", e);
      });

    // Run hourly logging cycle (every 60 minutes)
    setInterval(() => {
      console.log("⏱️ Running hourly Forecast Quality logging cycle...");
      updateForecastQualityLogs()
        .then(() => {
          console.log("✅ Hourly Forecast Quality logging cycle completed.");
        })
        .catch((e) => {
          console.error("Hourly Forecast Quality logging cycle failed:", e);
        });
    }, 60 * 60 * 1000);
  });
}

startServer();
