import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Map from "../components/Map";
import SearchPanel from "../components/SearchPanel";
import PlaceList from "../components/PlaceList";
import PlaceDetails from "../components/PlaceDetails";
import RouteInfo from "../components/RouteInfo";
import {
  calculateWheelchairRoute,
  fetchAccessibleAlternatives,
  fetchPlaces,
} from "../services/api";

const DEFAULT_START = {
  lat: 48.8575,
  lon: 2.3514,
  label: "Default Location (Paris)",
};

const ALL_STATUSES = [
  "ACCESSIBLE",
  "PARTIALLY_ACCESSIBLE",
  "INACCESSIBLE",
  "UNKNOWN",
];

function ExplorePage({ onGoHome }) {
  const [startPoint, setStartPoint] = useState(DEFAULT_START);
  const [destinationPoint, setDestinationPoint] = useState(null);
  const [viewTarget, setViewTarget] = useState({
    lat: DEFAULT_START.lat,
    lon: DEFAULT_START.lon,
    zoom: 15,
  });
  const [geoStatus, setGeoStatus] = useState("Detecting your current location...");
  const [mapClickMode, setMapClickMode] = useState(null); // "start" | "destination" | null

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("none");
  const [radius, setRadius] = useState(1000);
  const [accessibilityFilters, setAccessibilityFilters] = useState(ALL_STATUSES);

  // Places state
  const [places, setPlaces] = useState([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState("");
  const [selectedPlace, setSelectedPlace] = useState(null);

  // Accessible alternatives state
  const [alternatives, setAlternatives] = useState(null);
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [alternativesError, setAlternativesError] = useState("");

  // Routing state
  const [routeOptions, setRouteOptions] = useState({
    maxIncline: "",
    maxCurbHeight: "",
    surfaceType: "",
  });
  const [route, setRoute] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [routeError, setRouteError] = useState("");

  const initializedRef = useRef(false);
  const detailsRef = useRef(null);

  const loadPlaces = useCallback(
    async ({ lat, lon, rad, cat, q }) => {
      if (cat === "none" && (!q || !q.trim())) {
        setPlaces([]);
        setPlacesError("");
        setLoadingPlaces(false);
        return;
      }

      setLoadingPlaces(true);
      setPlacesError("");
      try {
        const data = await fetchPlaces({
          lat,
          lon,
          radius: rad,
          category: cat,
          q,
        });
        setPlaces(data.places || []);
      } catch (err) {
        setPlacesError(err.message || "Failed to load places from server.");
        setPlaces([]);
      } finally {
        setLoadingPlaces(false);
      }
    },
    []
  );

  const detectCurrentLocation = useCallback(
    (autoSearch = true) => {
      if (!navigator.geolocation) {
        setGeoStatus("Browser geolocation is not supported. Pick a start point on the map.");
        if (autoSearch) {
          loadPlaces({
            lat: DEFAULT_START.lat,
            lon: DEFAULT_START.lon,
            rad: radius,
            cat: category,
            q: searchQuery,
          });
        }
        return;
      }

      setGeoStatus("Locating you via GPS...");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const nextStart = {
            lat: Number(pos.coords.latitude.toFixed(6)),
            lon: Number(pos.coords.longitude.toFixed(6)),
            label: "My Current Location",
          };
          setStartPoint(nextStart);
          setViewTarget({ lat: nextStart.lat, lon: nextStart.lon, zoom: 15 });
          setGeoStatus("Using your current GPS location.");
          if (autoSearch) {
            loadPlaces({
              lat: nextStart.lat,
              lon: nextStart.lon,
              rad: radius,
              cat: category,
              q: searchQuery,
            });
          }
        },
        () => {
          setGeoStatus(
            "Location permission unavailable — using default location. Click 'Pick on Map' to move Start anywhere."
          );
          if (autoSearch) {
            loadPlaces({
              lat: DEFAULT_START.lat,
              lon: DEFAULT_START.lon,
              rad: radius,
              cat: category,
              q: searchQuery,
            });
          }
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    },
    [category, loadPlaces, radius, searchQuery]
  );

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      detectCurrentLocation(true);
    }
  }, [detectCurrentLocation]);

  useEffect(() => {
    if (selectedPlace && detailsRef.current) {
      detailsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedPlace]);

  const filteredPlaces = useMemo(() => {
    return places.filter((p) => accessibilityFilters.includes(p.accessibility));
  }, [places, accessibilityFilters]);

  const handleSearchSubmit = (overrideQuery) => {
    const qToUse = typeof overrideQuery === "string" ? overrideQuery : searchQuery;
    setSelectedPlace(null);
    setAlternatives(null);
    loadPlaces({
      lat: startPoint.lat,
      lon: startPoint.lon,
      rad: radius,
      cat: category,
      q: qToUse,
    });
  };

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    setSelectedPlace(null);
    setAlternatives(null);
    loadPlaces({
      lat: startPoint.lat,
      lon: startPoint.lon,
      rad: radius,
      cat: nextCategory,
      q: searchQuery,
    });
  };

  const handleRadiusChange = (nextRadius) => {
    setRadius(nextRadius);
    setSelectedPlace(null);
    setAlternatives(null);
    loadPlaces({
      lat: startPoint.lat,
      lon: startPoint.lon,
      rad: nextRadius,
      cat: category,
      q: searchQuery,
    });
  };

  const handleToggleAccessibilityFilter = (statusKey) => {
    setAccessibilityFilters((prev) => {
      if (prev.includes(statusKey)) {
        // Keep at least one filter active so user never hits a dead state unexpectedly
        return prev.length === 1 ? prev : prev.filter((item) => item !== statusKey);
      }
      return [...prev, statusKey];
    });
  };

  const handleResetFilters = () => {
    setCategory("none");
    setRadius(1000);
    setAccessibilityFilters(ALL_STATUSES);
    setSelectedPlace(null);
    setAlternatives(null);
    loadPlaces({
      lat: startPoint.lat,
      lon: startPoint.lon,
      rad: 1000,
      cat: "none",
      q: searchQuery,
    });
  };

  const handleMapClick = (coords) => {
    if (mapClickMode === "start") {
      const nextStart = { ...coords, label: "Selected Start Point" };
      setStartPoint(nextStart);
      setGeoStatus("Custom start location selected on map.");
      setMapClickMode(null);
      setRoute(null);
      setRouteError("");
      loadPlaces({
        lat: nextStart.lat,
        lon: nextStart.lon,
        rad: radius,
        cat: category,
        q: searchQuery,
      });
    } else if (mapClickMode === "destination") {
      setDestinationPoint({ ...coords, label: "Selected Map Point" });
      setMapClickMode(null);
      setRoute(null);
      setRouteError("");
    }
  };

  const handleSelectPlace = (place) => {
    setSelectedPlace(place);
    setAlternatives(null);
    setAlternativesError("");
    setViewTarget({ lat: place.lat, lon: place.lon, zoom: 16 });
    requestAnimationFrame(() => {
      detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const triggerRouteCalculation = async (start, dest) => {
    if (!start || !dest) return;
    setLoadingRoute(true);
    setRouteError("");
    setRoute(null);
    try {
      const result = await calculateWheelchairRoute({
        startLat: start.lat,
        startLon: start.lon,
        endLat: dest.lat,
        endLon: dest.lon,
        maxIncline: routeOptions.maxIncline,
        maxCurbHeight: routeOptions.maxCurbHeight,
        surfaceType: routeOptions.surfaceType,
      });
      setRoute(result);
    } catch (err) {
      setRouteError(err.message || "Failed to calculate wheelchair route.");
    } finally {
      setLoadingRoute(false);
    }
  };

  const handleCalculateRouteToPlace = (place) => {
    const dest = {
      lat: place.lat,
      lon: place.lon,
      label: place.name,
    };
    setDestinationPoint(dest);
    triggerRouteCalculation(startPoint, dest);
  };

  const handleFindAlternatives = async (place) => {
    setLoadingAlternatives(true);
    setAlternativesError("");
    try {
      const data = await fetchAccessibleAlternatives({
        lat: place.lat,
        lon: place.lon,
        radius: Math.max(radius, 1500),
        category: place.category === "other" ? "all" : place.category,
        excludeId: place.id,
      });
      setAlternatives(data.places || []);
    } catch (err) {
      setAlternativesError(
        err.message || "Could not fetch accessible alternatives."
      );
      setAlternatives([]);
    } finally {
      setLoadingAlternatives(false);
    }
  };

  const handleSelectAlternative = (altPlace) => {
    // Ensure the alternative also appears on the map even if it wasn't in the initial radius
    setPlaces((prev) =>
      prev.some((item) => item.id === altPlace.id) ? prev : [altPlace, ...prev]
    );
    if (!accessibilityFilters.includes("ACCESSIBLE")) {
      setAccessibilityFilters((prev) => [...prev, "ACCESSIBLE"]);
    }
    handleSelectPlace(altPlace);
  };

  return (
    <div className="explore-shell">
      {/* Top Header Bar (matches sketch top title box) */}
      <header className="explore-header">
        <button
          type="button"
          className="btn btn-small btn-secondary"
          onClick={onGoHome}
        >
          ← Home
        </button>

        <div className="header-brand-box">
          <span className="brand-icon" aria-hidden="true">
            ♿
          </span>
          <h1 className="header-title">WheelAccess</h1>
        </div>

        <div className="header-right-spacer" aria-hidden="true" />
      </header>

      {/* Main Content: MAP on the left, FILTER & RESULTS sidebar on the right */}
      <main className="explore-workspace">
        <section className="map-column" aria-label="Map view">
          <Map
            startPoint={startPoint}
            destinationPoint={destinationPoint}
            radius={radius}
            places={filteredPlaces}
            selectedPlace={selectedPlace}
            route={route}
            mapClickMode={mapClickMode}
            viewTarget={viewTarget}
            onMapClick={handleMapClick}
            onCancelMapClick={() => setMapClickMode(null)}
            onSelectPlace={handleSelectPlace}
            onRouteToPlace={handleCalculateRouteToPlace}
          />
        </section>

        <aside className="filter-column" aria-label="Filters, route planner, and results">
          <SearchPanel
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            onSearchSubmit={handleSearchSubmit}
            category={category}
            onCategoryChange={handleCategoryChange}
            radius={radius}
            onRadiusChange={handleRadiusChange}
            accessibilityFilters={accessibilityFilters}
            onToggleAccessibilityFilter={handleToggleAccessibilityFilter}
            onResetFilters={handleResetFilters}
            startPoint={startPoint}
            destinationPoint={destinationPoint}
            geoStatus={geoStatus}
            mapClickMode={mapClickMode}
            onUseMyLocation={() => detectCurrentLocation(true)}
            onStartPickMode={(mode) =>
              setMapClickMode((prev) => (prev === mode ? null : mode))
            }
            onClearDestination={() => {
              setDestinationPoint(null);
              setRoute(null);
              setRouteError("");
            }}
            routeOptions={routeOptions}
            onRouteOptionsChange={setRouteOptions}
            onCalculateRoute={() =>
              triggerRouteCalculation(startPoint, destinationPoint)
            }
            loadingPlaces={loadingPlaces}
            loadingRoute={loadingRoute}
          />

          <RouteInfo
            route={route}
            error={routeError}
            loading={loadingRoute}
            onClearRoute={() => {
              setRoute(null);
              setRouteError("");
            }}
          />

          {selectedPlace ? (
            <div ref={detailsRef}>
              <PlaceDetails
                place={selectedPlace}
                alternatives={alternatives}
                loadingAlternatives={loadingAlternatives}
                alternativesError={alternativesError}
                onBack={() => {
                  setSelectedPlace(null);
                  setAlternatives(null);
                }}
                onCalculateRouteToPlace={handleCalculateRouteToPlace}
                onFindAlternatives={handleFindAlternatives}
                onSelectAlternative={handleSelectAlternative}
              />
            </div>
          ) : (
            <PlaceList
              places={filteredPlaces}
              totalFetched={places.length}
              category={category}
              searchQuery={searchQuery}
              selectedPlace={selectedPlace}
              loading={loadingPlaces}
              error={placesError}
              onSelectPlace={handleSelectPlace}
            />
          )}
        </aside>
      </main>
    </div>
  );
}

export default ExplorePage;
