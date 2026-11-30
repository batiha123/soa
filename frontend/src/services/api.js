const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";

async function handleResponse(response) {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.message ||
      `Request failed with status ${response.status}.`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload;
}

export async function fetchPlaces({ lat, lon, radius = 1000, category = "all", q = "" }) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    radius: String(radius),
    category: category || "all",
  });

  if (q && q.trim()) {
    params.set("q", q.trim());
  }

  const response = await fetch(`${API_BASE_URL}/places?${params.toString()}`);
  return handleResponse(response);
}

export async function fetchAccessibleAlternatives({
  lat,
  lon,
  radius = 1500,
  category = "all",
  excludeId = "",
}) {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    radius: String(radius),
    category: category || "all",
  });

  if (excludeId) {
    params.set("excludeId", excludeId);
  }

  const response = await fetch(`${API_BASE_URL}/places/accessible?${params.toString()}`);
  return handleResponse(response);
}

export async function calculateWheelchairRoute({
  startLat,
  startLon,
  endLat,
  endLon,
  maxIncline,
  maxCurbHeight,
  surfaceType,
}) {
  const body = {
    startLat,
    startLon,
    endLat,
    endLon,
  };

  if (maxIncline !== "" && maxIncline != null) {
    body.maxIncline = Number(maxIncline);
  }
  if (maxCurbHeight !== "" && maxCurbHeight != null) {
    body.maxCurbHeight = Number(maxCurbHeight);
  }
  if (surfaceType && surfaceType.trim()) {
    body.surfaceType = surfaceType.trim();
  }

  const response = await fetch(`${API_BASE_URL}/routes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return handleResponse(response);
}
