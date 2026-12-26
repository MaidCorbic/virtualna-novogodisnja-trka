// One shared Supabase client for every page module.
// Use independent CDN origins so a single blocked/unavailable provider does not
// disable the leaderboard, wishes wall, registration, or participant dashboard.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

export { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY };

const SUPABASE_SDK_SOURCES = [
  "https://esm.sh/@supabase/supabase-js@2.57.4?bundle&target=es2022",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm",
  "https://unpkg.com/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js"
];

async function loadCreateClient() {
  const failures = [];
  for (const source of SUPABASE_SDK_SOURCES) {
    try {
      if (source.includes("/dist/umd/")) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = source;
          script.async = true;
          script.onload = resolve;
          script.onerror = () => reject(new Error("Supabase UMD CDN failed"));
          document.head.append(script);
        });
        const createClient = window.supabase?.createClient;
        if (typeof createClient === "function") return createClient;
        throw new Error("Supabase UMD bundle did not expose createClient");
      }

      const sdk = await import(/* @vite-ignore */ source);
      if (typeof sdk.createClient === "function") return sdk.createClient;
      throw new Error("Supabase SDK did not export createClient");
    } catch (error) {
      failures.push(source + ": " + (error?.message || String(error)));
      console.warn("Supabase SDK source unavailable; trying fallback.", source, error);
    }
  }

  throw new Error("Supabase biblioteka nije dostupna ni preko rezervnih izvora. " + failures.join(" | "));
}


// Cache small anonymous PostgREST reads briefly in the browser.
// This shares identical public GET responses across page modules, reloads and tabs,
// while never caching authenticated requests, writes, RPC POSTs, or Auth endpoints.
const PUBLIC_READ_CACHE_TTL_MS = 60 * 1000;
const PUBLIC_READ_CACHE_STALE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const PUBLIC_READ_CACHE_MAX_BYTES = 96 * 1024;
const PUBLIC_READ_CACHE_PREFIX = "vnt-public-read-v1:";

function headerValue(headers, name) {
  try { return new Headers(headers || {}).get(name) || ""; } catch { return ""; }
}

async function cachedPublicFetch(input, init = {}) {
  const requestUrl = typeof input === "string" || input instanceof URL
    ? String(input)
    : input.url;
  const method = String(init.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
  const headers = new Headers(input instanceof Request ? input.headers : undefined);
  new Headers(init.headers || {}).forEach((value, key) => headers.set(key, value));

  const isAnonymousRead =
    method === "GET" &&
    requestUrl.startsWith(SUPABASE_URL + "/rest/v1/") &&
    headers.get("authorization") === "Bearer " + SUPABASE_PUBLISHABLE_KEY &&
    !/\/(auth|storage|realtime)\/v1\//i.test(new URL(requestUrl).pathname) &&
    !/no-store/i.test(headers.get("cache-control") || "") &&
    !headers.has("range") &&
    !new URL(requestUrl).pathname.endsWith("/event_control_settings");

  if (!isAnonymousRead) return fetch(input, init);

  const cacheKey = PUBLIC_READ_CACHE_PREFIX + encodeURIComponent(requestUrl);
  let cached = null;
  const now = Date.now();
  try {
    cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
    if (cached && cached.expiresAt > now && typeof cached.body === "string") {
      return new Response(cached.body, {
        status: cached.status || 200,
        headers: cached.headers || { "Content-Type": "application/json" }
      });
    }
    if (!cached || typeof cached.body !== "string" ||
        cached.expiresAt + PUBLIC_READ_CACHE_STALE_MAX_AGE_MS <= now) {
      if (cached) localStorage.removeItem(cacheKey);
      cached = null;
    }
  } catch { cached = null; }

  const staleResponse = () => new Response(cached.body, {
    status: cached.status || 200,
    headers: {
      ...(cached.headers || { "Content-Type": "application/json" }),
      "X-VNT-Data-Stale": "true"
    }
  });

  let response;
  try {
    response = await fetch(input, init);
  } catch (error) {
    if (cached) {
      console.warn("Supabase public read failed; using previously cached data.", error);
      return staleResponse();
    }
    throw error;
  }
  if (!response.ok) {
    if (cached && (response.status === 402 || response.status >= 500)) {
      console.warn("Supabase public read unavailable; using previously cached data.", response.status);
      return staleResponse();
    }
    return response;
  }

  try {
    const body = await response.clone().text();
    if (new TextEncoder().encode(body).byteLength <= PUBLIC_READ_CACHE_MAX_BYTES) {
      const entry = {
        expiresAt: Date.now() + PUBLIC_READ_CACHE_TTL_MS,
        status: response.status,
        headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
        body
      };
      localStorage.setItem(cacheKey, JSON.stringify(entry));
    }
  } catch {}
  return response;
}

const createClient = await loadCreateClient();

export const raceSupabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  global: { fetch: cachedPublicFetch },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

// Retain the established global for integrations that still use it.
window.raceSupabase = raceSupabase;
