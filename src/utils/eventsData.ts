import { LocalEvent } from "../types.js";

/**
 * Swiss Local Events generator.
 * Creates realistic recurring/dynamic events near specific parking garages
 * so they are always visible and active relative to the current calendar date.
 */
export function getLocalEvents(city: string, baseDate: Date = new Date()): LocalEvent[] {
  const events: LocalEvent[] = [];
  
  // Format dates relative to baseDate
  const getRelativeDateStr = (dayOffset: number, hour: number, minute: number = 0): string => {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };

  // Zürich Events
  if (city === "Zürich" || city === "All") {
    // 1. Theater 11 Event (Zürich Oerlikon)
    // Affects 'zuerichparkplatztheater11' and 'zuerichparkhausmessezuerichag'
    events.push({
      id: "zh-theater11-musical",
      title: "Musical 'Chicago' - Theater 11",
      venue: "Theater 11 Zürich (Oerlikon)",
      city: "Zürich",
      garageIds: ["zuerichparkplatztheater11", "zuerichparkhausmessezuerichag"],
      startTime: getRelativeDateStr(0, 19, 30), // Tonight 19:30
      endTime: getRelativeDateStr(0, 22, 30),
      description: "Berühmtes Broadway-Musical mit hoher Besucherzahl. Enge Parkplatzkapazitäten vor Ort werden erwartet.",
      peakOccupancyBonus: 0.38, // Boost occupancy rate by 38%
      category: "Theater"
    });

    // 2. Opernhaus Zürich Event (Zürich Bellevue)
    // Affects 'zuerichparkhausopéra' and 'zuerichparkhausutoquai'
    events.push({
      id: "zh-opernhaus-opera",
      title: "Oper 'La Traviata' - Opernhaus",
      venue: "Opernhaus Zürich (Bellevue)",
      city: "Zürich",
      garageIds: ["zuerichparkhausopéra", "zuerichparkhausutoquai", "zuerichparkhaushohepromenade"],
      startTime: getRelativeDateStr(0, 19, 0), // Tonight 19:00
      endTime: getRelativeDateStr(0, 22, 0),
      description: "Glanzvolle Aufführung im Opernhaus. Das Parkhaus Opéra direkt darunter wird erfahrungsgemäss stark ausgelastet sein.",
      peakOccupancyBonus: 0.32,
      category: "Theater"
    });

    // 3. Konzert in der Hallenstadion (Tomorrow)
    events.push({
      id: "zh-hallenstadion-concert",
      title: "Pop-Konzert: Live in Concert",
      venue: "Hallenstadion Zürich (Oerlikon)",
      city: "Zürich",
      garageIds: ["zuerichparkplatztheater11", "zuerichparkhausmessezuerichag"],
      startTime: getRelativeDateStr(1, 18, 30), // Tomorrow evening 18:30
      endTime: getRelativeDateStr(1, 23, 0),
      description: "Ausverkauftes Konzert im Hallenstadion Zürich. Anreise mit ÖV empfohlen, Parkhäuser im Norden Zürichs stossen an Grenzen.",
      peakOccupancyBonus: 0.42,
      category: "Konzert"
    });
  }

  // Basel Events
  if (city === "Basel" || city === "All") {
    // 1. Art Basel or Basel Messe exhibition
    events.push({
      id: "bs-messe-exhibition",
      title: "Messe 'Art Basel' Preview",
      venue: "Messe Basel",
      city: "Basel",
      garageIds: ["baselparkhausmesse", "baselparkhauseurope"],
      startTime: getRelativeDateStr(0, 11, 0), // Today 11:00
      endTime: getRelativeDateStr(0, 19, 0),
      description: "Internationale Kunstmesse zieht tausende Besucher an. Ganztägig sehr hohe Auslastung im Parkhaus Messe.",
      peakOccupancyBonus: 0.35,
      category: "Messe"
    });

    // 2. Konzert im Stadtcasino
    events.push({
      id: "bs-stadtcasino-concert",
      title: "Klassisches Sinfoniekonzert",
      venue: "Stadtcasino Basel (Barfüsserplatz)",
      city: "Basel",
      garageIds: ["baselparkhauselisabethen", "baselparkhaussteinen"],
      startTime: getRelativeDateStr(0, 19, 30), // Tonight 19:30
      endTime: getRelativeDateStr(0, 21, 45),
      description: "Sinfoniekonzert am Barfüsserplatz. Parkhäuser Steinen und Elisabethen sind die primären Anlaufstellen.",
      peakOccupancyBonus: 0.25,
      category: "Konzert"
    });
  }

  // Bern Events
  if (city === "Bern" || city === "All") {
    // 1. Kultur Casino Bern concert
    events.push({
      id: "be-casino-concert",
      title: "Berner Orchester-Gala",
      venue: "Casino Bern (Altstadt)",
      city: "Bern",
      garageIds: ["bernparkhauscasino", "bernparkhausmetro"],
      startTime: getRelativeDateStr(0, 19, 0), // Tonight 19:00
      endTime: getRelativeDateStr(0, 21, 30),
      description: "Musikalische Gala im Casino Bern. Hohe Auslastung im direkt anliegenden Casino-Parkhaus.",
      peakOccupancyBonus: 0.30,
      category: "Konzert"
    });
  }

  // Luzern Events
  if (city === "Luzern" || city === "All") {
    // 1. KKL Luzern (Kultur- und Kongresszentrum)
    events.push({
      id: "lu-kkl-festival",
      title: "Lucerne Festival - Sinfoniekonzert",
      venue: "KKL Luzern (Konzertsaal)",
      city: "Luzern",
      garageIds: ["luzernparkhausbahnhof", "luzernparkhausbahnhofp1p2", "luzernparkhausbahnhofp3"],
      startTime: getRelativeDateStr(0, 19, 15), // Tonight 19:15
      endTime: getRelativeDateStr(0, 22, 15),
      description: "Prestigeträchtiges Konzert im weltberühmten KKL am See. Die direkt anliegenden Bahnhofsparkhäuser P1, P2 und P3 füllen sich rasch.",
      peakOccupancyBonus: 0.38,
      category: "Konzert"
    });
  }

  // St. Gallen Events
  if (city === "St. Gallen" || city === "All") {
    // 1. Olma Messen exhibition
    events.push({
      id: "sg-olma-messen",
      title: "OFFA Frühlingsmesse St. Gallen",
      venue: "OLMA Messen (Hallen 1-9)",
      city: "St. Gallen",
      garageIds: ["stgallenparkhausolmamessen", "stgallenparkhausolmaparkplatz"],
      startTime: getRelativeDateStr(0, 9, 0), // Today 09:00
      endTime: getRelativeDateStr(0, 18, 0),
      description: "Grosser Besucherandrang bei der regionalen Frühlingsmesse. Das Messeparkhaus ist ausgelastet.",
      peakOccupancyBonus: 0.45,
      category: "Messe"
    });
  }

  return events;
}

/**
 * Checks if a specific garage is affected by any active event at a given timestamp,
 * and returns the cumulative occupancy rate bonus.
 */
export function getEventBonusForTimestamp(
  garageId: string,
  timestamp: Date,
  events: LocalEvent[]
): { bonus: number; activeEvents: LocalEvent[] } {
  let totalBonus = 0;
  const activeEvents: LocalEvent[] = [];

  for (const event of events) {
    if (event.garageIds.includes(garageId)) {
      const start = new Date(event.startTime);
      const end = new Date(event.endTime);
      
      // Let's model a smooth Gaussian-like curve for the event impact:
      // Peak parking demand starts ~1 hour BEFORE the event and peaks at the start time.
      // It stays high during the event, and tapers off ~45 minutes after the end.
      const bufferStart = new Date(start.getTime() - 75 * 60 * 1000); // 1h15m before
      const bufferEnd = new Date(end.getTime() + 45 * 60 * 1000); // 45m after

      if (timestamp >= bufferStart && timestamp <= bufferEnd) {
        // Calculate dynamic factor based on time relation
        let factor = 1.0;
        
        const tsMs = timestamp.getTime();
        const startMs = start.getTime();
        const endMs = end.getTime();
        const bStartMs = bufferStart.getTime();
        const bEndMs = bufferEnd.getTime();

        if (tsMs < startMs) {
          // Ramp up from 0 to 1.0 before the show starts
          const totalRamp = startMs - bStartMs;
          const progress = tsMs - bStartMs;
          factor = progress / totalRamp;
        } else if (tsMs > endMs) {
          // Ramp down from 1.0 to 0 after the show ends
          const totalDecay = bEndMs - endMs;
          const progress = bEndMs - tsMs;
          factor = progress / totalDecay;
        } else {
          // During the event, impact is at 100% capacity
          factor = 1.0;
        }

        totalBonus += event.peakOccupancyBonus * factor;
        activeEvents.push(event);
      }
    }
  }

  return {
    bonus: Math.min(0.5, totalBonus), // Cap event bonus at +50% to prevent overflow
    activeEvents
  };
}
