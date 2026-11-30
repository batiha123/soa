import { useEffect, useMemo } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  ACCESSIBILITY_META,
  formatDistance,
  getAccessibilityMeta,
} from "../utils/accessibility";

function createPlaceIcon(status, isSelected) {
  const meta = getAccessibilityMeta(status);
  const size = isSelected ? 36 : 30;
  const ring = isSelected ? "box-shadow: 0 0 0 4px rgba(15, 23, 42, 0.25);" : "";

  return L.divIcon({
    className: "custom-marker-wrapper",
    html: `<div class="place-pin" style="background:${meta.color};width:${size}px;height:${size}px;${ring}" aria-label="${meta.label}">
      <span>${meta.symbol}</span>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2)],
  });
}

function createEndpointIcon(type) {
  const isStart = type === "start";
  const bg = isStart ? "#2563eb" : "#7c3aed";
  const label = isStart ? "A" : "B";
  return L.divIcon({
    className: "custom-marker-wrapper",
    html: `<div class="endpoint-pin" style="background:${bg}">${label}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
  });
}

function MapClickHandler({ mapClickMode, onMapClick }) {
  useMapEvents({
    click(event) {
      if (mapClickMode) {
        onMapClick({
          lat: Number(event.latlng.lat.toFixed(6)),
          lon: Number(event.latlng.lng.toFixed(6)),
        });
      }
    },
  });
  return null;
}

function MapViewportController({ viewTarget, route }) {
  const map = useMap();

  useEffect(() => {
    if (route?.coordinates && route.coordinates.length > 1) {
      const bounds = L.latLngBounds(
        route.coordinates.map((pt) => [pt.lat, pt.lon])
      );
      map.fitBounds(bounds, { padding: [48, 48] });
    }
  }, [map, route]);

  useEffect(() => {
    if (viewTarget) {
      map.flyTo([viewTarget.lat, viewTarget.lon], viewTarget.zoom || map.getZoom(), {
        duration: 0.65,
      });
    }
  }, [map, viewTarget]);

  return null;
}

function Map({
  startPoint,
  destinationPoint,
  radius,
  places,
  selectedPlace,
  route,
  mapClickMode,
  viewTarget,
  onMapClick,
  onCancelMapClick,
  onSelectPlace,
  onRouteToPlace,
}) {
  const startIcon = useMemo(() => createEndpointIcon("start"), []);
  const destIcon = useMemo(() => createEndpointIcon("destination"), []);

  const routeLatLngs = useMemo(() => {
    if (!route?.coordinates) return [];
    return route.coordinates.map((pt) => [pt.lat, pt.lon]);
  }, [route]);

  const initialCenter = startPoint
    ? [startPoint.lat, startPoint.lon]
    : [48.8566, 2.3522];

  return (
    <div
      className={`map-frame ${mapClickMode ? "map-frame--picking" : ""}`}
      role="region"
      aria-label="Interactive wheelchair accessibility map"
    >
      {mapClickMode && (
        <div className="map-pick-banner" role="status" aria-live="polite">
          <span>
            Click anywhere on the map to set your{" "}
            <strong>
              {mapClickMode === "start" ? "Starting Point" : "Destination"}
            </strong>
          </span>
          <button
            type="button"
            className="btn btn-small btn-ghost-light"
            onClick={onCancelMapClick}
          >
            Cancel
          </button>
        </div>
      )}

      <MapContainer
        center={initialCenter}
        zoom={15}
        className="leaflet-map"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler mapClickMode={mapClickMode} onMapClick={onMapClick} />
        <MapViewportController viewTarget={viewTarget} route={route} />

        {startPoint && (
          <>
            <Circle
              center={[startPoint.lat, startPoint.lon]}
              radius={radius}
              pathOptions={{
                color: "#2563eb",
                fillColor: "#3b82f6",
                fillOpacity: 0.08,
                weight: 1.5,
                dashArray: "6 6",
              }}
            />
            <Marker position={[startPoint.lat, startPoint.lon]} icon={startIcon}>
              <Popup>
                <strong>Start Location</strong>
                <div className="popup-subtext">
                  {startPoint.label || `${startPoint.lat.toFixed(5)}, ${startPoint.lon.toFixed(5)}`}
                </div>
              </Popup>
            </Marker>
          </>
        )}

        {destinationPoint && (
          <Marker
            position={[destinationPoint.lat, destinationPoint.lon]}
            icon={destIcon}
          >
            <Popup>
              <strong>Destination</strong>
              <div className="popup-subtext">
                {destinationPoint.label ||
                  `${destinationPoint.lat.toFixed(5)}, ${destinationPoint.lon.toFixed(5)}`}
              </div>
            </Popup>
          </Marker>
        )}

        {routeLatLngs.length > 1 && (
          <>
            <Polyline
              positions={routeLatLngs}
              pathOptions={{ color: "#ffffff", weight: 9, opacity: 0.9 }}
            />
            <Polyline
              positions={routeLatLngs}
              pathOptions={{ color: "#1d4ed8", weight: 5, opacity: 0.95 }}
            />
          </>
        )}

        {places.map((place) => {
          const meta = getAccessibilityMeta(place.accessibility);
          const isSelected = selectedPlace?.id === place.id;
          return (
            <Marker
              key={place.id}
              position={[place.lat, place.lon]}
              icon={createPlaceIcon(place.accessibility, isSelected)}
              eventHandlers={{
                click: () => onSelectPlace(place),
              }}
            >
              <Popup>
                <div className="map-popup">
                  <div className="map-popup-title">{place.name}</div>
                  <div className="map-popup-meta">
                    {place.categoryLabel} · {formatDistance(place.distanceMeters)}
                  </div>
                  <div
                    className="status-badge status-badge--compact"
                    style={{
                      color: meta.color,
                      background: meta.bg,
                      borderColor: meta.border,
                    }}
                  >
                    <span aria-hidden="true">{meta.symbol}</span> {meta.label}
                  </div>
                  <div className="map-popup-actions">
                    <button
                      type="button"
                      className="btn btn-small btn-secondary"
                      onClick={() => onSelectPlace(place)}
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      className="btn btn-small btn-primary"
                      onClick={() => onRouteToPlace(place)}
                    >
                      Route Here
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      <div className="map-legend" aria-label="Accessibility marker legend">
        {Object.values(ACCESSIBILITY_META).map((item) => (
          <div key={item.key} className="map-legend-item">
            <span
              className="legend-dot"
              style={{ background: item.color }}
              aria-hidden="true"
            >
              {item.symbol}
            </span>
            <span>{item.shortLabel}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Map;
