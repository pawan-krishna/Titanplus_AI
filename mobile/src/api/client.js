export const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api";

let activeToken = null;
const cache = new Map();

export function setAuthToken(token) {
  activeToken = token;
}

/**
 * Clears the cache. If a pattern is provided, only keys containing that pattern are removed.
 * @param {string} [pattern] 
 */
export function clearCache(pattern) {
  if (!pattern) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.includes(pattern)) {
      cache.delete(key);
    }
  }
}

export async function api(path, options = {}) {
  const method = options.method || "GET";
  console.log(`📡 [API Call] ${method} ${API_URL}${path}`);
  
  // Only cache GET requests unless explicitly disabled
  const useCache = method === "GET" && options.useCache !== false;
  
  if (useCache && cache.has(path)) {
    console.log(`[Cache Hit] ${path}`);
    return cache.get(path);
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || "Request failed");
  }

  if (useCache) {
    cache.set(path, payload);
  } else if (method !== "GET") {
    // For mutations, clear cache patterns that might be affected
    if (path.includes("/logs/food")) clearCache("/food");
    if (path.includes("/logs")) clearCache("/dashboard");
  }

  return payload;
}
