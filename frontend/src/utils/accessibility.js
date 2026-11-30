export const CATEGORIES = [
  { value: "none", label: "None" },
  { value: "all", label: "All Categories" },
  { value: "restaurant", label: "Restaurants" },
  { value: "cafe", label: "Cafés" },
  { value: "supermarket", label: "Supermarkets" },
  { value: "pharmacy", label: "Pharmacies" },
  { value: "hospital", label: "Hospitals" },
  { value: "hotel", label: "Hotels" },
  { value: "shop", label: "Shops" },
  { value: "public_facility", label: "Public Facilities" },
];

export const RADIUS_OPTIONS = [
  { value: 500, label: "500 m" },
  { value: 1000, label: "1 km" },
  { value: 2000, label: "2 km" },
  { value: 3000, label: "3 km" },
  { value: 5000, label: "5 km" },
];

export const ACCESSIBILITY_META = {
  ACCESSIBLE: {
    key: "ACCESSIBLE",
    label: "Accessible",
    shortLabel: "Accessible",
    symbol: "✓",
    color: "#15803d",
    bg: "#dcfce7",
    border: "#86efac",
    description: "Step-free wheelchair access reported.",
  },
  PARTIALLY_ACCESSIBLE: {
    key: "PARTIALLY_ACCESSIBLE",
    label: "Partially Accessible",
    shortLabel: "Partial",
    symbol: "~",
    color: "#c2410c",
    bg: "#ffedd5",
    border: "#fdba74",
    description: "Limited wheelchair access (e.g. small step or partial areas).",
  },
  INACCESSIBLE: {
    key: "INACCESSIBLE",
    label: "Inaccessible",
    shortLabel: "Inaccessible",
    symbol: "✕",
    color: "#b91c1c",
    bg: "#fee2e2",
    border: "#fca5a5",
    description: "Not wheelchair accessible according to map data.",
  },
  UNKNOWN: {
    key: "UNKNOWN",
    label: "Unknown Accessibility",
    shortLabel: "Unknown",
    symbol: "?",
    color: "#475569",
    bg: "#f1f5f9",
    border: "#cbd5e1",
    description: "No wheelchair accessibility tag recorded yet.",
  },
};

export function getAccessibilityMeta(status) {
  return ACCESSIBILITY_META[status] || ACCESSIBILITY_META.UNKNOWN;
}

export function formatDistance(meters) {
  if (meters == null || Number.isNaN(meters)) return "—";
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatDuration(seconds) {
  if (seconds == null || Number.isNaN(seconds)) return "—";
  const totalMinutes = Math.max(1, Math.round(seconds / 60));
  if (totalMinutes < 60) {
    return `${totalMinutes} min`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours} h ${mins} min` : `${hours} h`;
}

export function formatCoords(point) {
  if (!point) return "";
  return `${point.lat.toFixed(5)}, ${point.lon.toFixed(5)}`;
}
