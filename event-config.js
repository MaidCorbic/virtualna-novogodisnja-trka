// Centralized, validated event schedule shared by public UI and participant forms.
import { raceSupabase } from "./supabase-client.js";

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const CACHE_MS = 30_000;
const SETTINGS_CACHE_KEY = "vnt-event-settings-v1";
let cachedSettings = null;
let cacheExpiresAt = 0;
let pendingRequest = null;

function isValidDateKey(value) {
  if (typeof value !== "string" || !DATE_KEY.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function getSarajevoDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sarajevo", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return values.year + "-" + values.month + "-" + values.day;
}

export function addDaysToDateKey(dateKey, days) {
  if (!isValidDateKey(dateKey) || !Number.isInteger(days)) throw new Error("Neispravan datum ili broj dana.");
  const date = new Date(dateKey + "T00:00:00.000Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function isDateWithinRange(dateKey, startDate, endDate) {
  return isValidDateKey(dateKey) && isValidDateKey(startDate) && isValidDateKey(endDate)
    && startDate <= endDate && dateKey >= startDate && dateKey <= endDate;
}

export function getMainPeriodEndDate(settings) {
  const derivedEnd = addDaysToDateKey(settings.event_start_date, 19);
  return derivedEnd < settings.event_end_date ? derivedEnd : settings.event_end_date;
}

export function formatDateKey(dateKey, locale = "bs-BA", options = { day: "numeric", month: "long", year: "numeric" }) {
  if (!isValidDateKey(dateKey)) return "—";
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" })
    .format(new Date(dateKey + "T12:00:00.000Z"));
}

function normalizeSettings(raw, offlineSnapshot = false) {
  if (!raw || typeof raw !== "object") throw new Error("Postavke događaja nisu dostupne.");
  const dateFields = ["event_start_date", "event_end_date", "registration_start_date", "registration_end_date"];
  if (!dateFields.every((field) => isValidDateKey(raw[field]))) {
    throw new Error("Postavke događaja sadrže neispravan datum.");
  }
  if (raw.event_start_date > raw.event_end_date || raw.registration_start_date > raw.registration_end_date) {
    throw new Error("Datumski period događaja nije ispravan.");
  }
  const minDistance = Number(raw.min_distance_km);
  if (!Number.isFinite(minDistance) || minDistance <= 0 || minDistance > 1000) {
    throw new Error("Minimalna distanca događaja nije ispravna.");
  }
  return Object.freeze({
    event_name: String(raw.event_name || "Virtualna novogodišnja trka"),
    event_start_date: raw.event_start_date,
    event_end_date: raw.event_end_date,
    registration_start_date: raw.registration_start_date,
    registration_end_date: raw.registration_end_date,
    min_distance_km: minDistance,
    maintenance_mode: raw.maintenance_mode === true,
    maintenance_message: String(raw.maintenance_message || "Prijave i slanje aktivnosti su privremeno pauzirani zbog održavanja."),
    offline_snapshot: offlineSnapshot
  });
}

export async function loadEventSettings({ force = false } = {}) {
  if (!force && cachedSettings && Date.now() < cacheExpiresAt) return cachedSettings;
  if (!force && pendingRequest) return pendingRequest;

  pendingRequest = (async () => {
    const { data, error } = await raceSupabase
      .from("event_control_settings")
      .select("event_name,event_start_date,event_end_date,registration_start_date,registration_end_date,min_distance_km,maintenance_mode,maintenance_message")
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    const settings = normalizeSettings(data, false);
    try { localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify({ saved_at: new Date().toISOString(), settings: data })); } catch {}
    cachedSettings = settings;
    cacheExpiresAt = Date.now() + CACHE_MS;
    return settings;
  })();

  try {
    return await pendingRequest;
  } catch (error) {
    // Validated public settings may open the offline form; the Edge Function remains authoritative.
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_CACHE_KEY) || "null");
      if (saved?.settings) {
        const settings = normalizeSettings(saved.settings, true);
        cachedSettings = settings;
        cacheExpiresAt = Date.now() + CACHE_MS;
        return settings;
      }
    } catch {}
    try {
      const response = await fetch("./offline-event-settings.json", { cache: "no-store" });
      if (!response.ok) throw new Error("Offline postavke nisu dostupne.");
      const raw = await response.json();
      const settings = normalizeSettings(raw, true);
      try { localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify({ saved_at: new Date().toISOString(), settings: raw })); } catch {}
      cachedSettings = settings;
      cacheExpiresAt = Date.now() + CACHE_MS;
      return settings;
    } catch {
      cachedSettings = null;
      cacheExpiresAt = 0;
      throw error;
    }
  } finally {
    pendingRequest = null;
  }
}
