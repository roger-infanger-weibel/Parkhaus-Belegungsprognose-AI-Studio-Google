/**
 * Shared Type Definitions for Parkhaus-Prognose Application
 */

export interface ParkhausInfo {
  id: string;
  name: string;
  city: string;
  total_spots?: number;
}

export interface OccupancyPoint {
  ts: string; // ISO String or Date
  occupied_spots: number;
  total_spots: number;
  occupancy_rate: number;
}

export interface ForecastPoint {
  ts: string;
  predicted_occupied_spots: number;
  predicted_free_spots: number;
  total_spots: number;
}

export interface ForecastResponse {
  parkhaus_id: string;
  generated_at: string;
  horizon_minutes: number;
  points: ForecastPoint[];
}

export interface SaxOverview {
  parkhaus_id: string;
  date: string;
  weekday: number;
  weekday_name: string;
  sax_string: string;
  weekday_average_sax: string;
}

export interface WeatherPoint {
  ts: string;
  temperature: number;
  precipitation: number;
}

export interface WeatherOverview {
  current: WeatherPoint | null;
  forecast: WeatherPoint[];
}

export interface ChatRequest {
  message: string;
  parkhaus_id?: string;
}

export interface ChatResponse {
  reply: string;
}

export interface LogEntry {
  timestamp: string;
  severity: string; // 'I' | 'W' | 'E'
  text: string;
}

export interface LocalEvent {
  id: string;
  title: string;
  venue: string;
  city: string;
  garageIds: string[]; // List of affected parkhaus IDs
  startTime: string; // ISO string representation
  endTime: string; // ISO string representation
  description: string;
  peakOccupancyBonus: number; // e.g. 0.35 meaning +35% occupancy rate during peak hours
  category: "Theater" | "Konzert" | "Messe" | "Sport" | "Festival";
}
