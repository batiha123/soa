import { useState } from "react";
import {
  ACCESSIBILITY_META,
  CATEGORIES,
  RADIUS_OPTIONS,
  formatCoords,
} from "../utils/accessibility";

function SearchPanel({
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  category,
  onCategoryChange,
  radius,
  onRadiusChange,
  accessibilityFilters,
  onToggleAccessibilityFilter,
  onResetFilters,
  startPoint,
  destinationPoint,
  geoStatus,
  mapClickMode,
  onUseMyLocation,
  onStartPickMode,
  onClearDestination,
  routeOptions,
  onRouteOptionsChange,
  onCalculateRoute,
  loadingPlaces,
  loadingRoute,
}) {
  const [showRouteOptions, setShowRouteOptions] = useState(false);

  const hasActiveFilters =
    category !== "none" ||
    radius !== 1000 ||
    accessibilityFilters.length < 4;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <div className="filter-section">
      {/* Google Maps-style Search Bar */}
      <form className="search-bar-form" onSubmit={handleFormSubmit} role="search">
        <label htmlFor="place-search-input" className="sr-only">
          Search places by name or keyword
        </label>
        <div className="search-input-wrap">
          <span className="search-icon" aria-hidden="true">
            🔍
          </span>
          <input
            id="place-search-input"
            type="text"
            className="search-input"
            placeholder="Search coffee, pharmacy, restaurant..."
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              aria-label="Clear search text"
              onClick={() => {
                onSearchQueryChange("");
                onSearchSubmit("");
              }}
            >
              ✕
            </button>
          )}
        </div>
        <button
          type="submit"
          className="btn btn-primary search-submit-btn"
          disabled={loadingPlaces}
        >
          {loadingPlaces ? "..." : "Search"}
        </button>
      </form>

      {/* Always-visible Directions Section */}
      <div className="panel-card">
        <div className="panel-card-header">
          <h2 className="panel-heading">Directions</h2>
          <button
            type="button"
            className="link-btn"
            onClick={() => setShowRouteOptions((prev) => !prev)}
            aria-expanded={showRouteOptions}
          >
            {showRouteOptions ? "Hide constraints" : "Wheelchair options"}
          </button>
        </div>

        <div className="endpoint-field">
          <div className="endpoint-label-row">
            <span className="endpoint-tag endpoint-tag--start">A</span>
            <span className="endpoint-title">Start</span>
            <div className="endpoint-actions">
              <button
                type="button"
                className="btn btn-tiny btn-secondary"
                onClick={onUseMyLocation}
                title="Use my current GPS location"
              >
                My GPS
              </button>
              <button
                type="button"
                className={`btn btn-tiny ${
                  mapClickMode === "start" ? "btn-primary" : "btn-secondary"
                }`}
                onClick={() => onStartPickMode("start")}
              >
                {mapClickMode === "start" ? "Click Map..." : "Pick on Map"}
              </button>
            </div>
          </div>
          <div className="endpoint-value">
            {startPoint
              ? `${startPoint.label} (${formatCoords(startPoint)})`
              : "Not selected"}
          </div>
          {geoStatus && <div className="geo-note">{geoStatus}</div>}
        </div>

        <div className="endpoint-field">
          <div className="endpoint-label-row">
            <span className="endpoint-tag endpoint-tag--dest">B</span>
            <span className="endpoint-title">Destination</span>
            <div className="endpoint-actions">
              <button
                type="button"
                className={`btn btn-tiny ${
                  mapClickMode === "destination" ? "btn-primary" : "btn-secondary"
                }`}
                onClick={() => onStartPickMode("destination")}
              >
                {mapClickMode === "destination" ? "Click Map..." : "Pick on Map"}
              </button>
              {destinationPoint && (
                <button
                  type="button"
                  className="btn btn-tiny btn-ghost"
                  onClick={onClearDestination}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="endpoint-value">
            {destinationPoint
              ? `${destinationPoint.label} (${formatCoords(destinationPoint)})`
              : "Click a place or pick a point on the map"}
          </div>
        </div>

        {showRouteOptions && (
          <div className="route-options-grid">
            <div className="form-group">
              <label htmlFor="max-incline-select">Max Incline</label>
              <select
                id="max-incline-select"
                value={routeOptions.maxIncline}
                onChange={(e) =>
                  onRouteOptionsChange({
                    ...routeOptions,
                    maxIncline: e.target.value,
                  })
                }
              >
                <option value="">Default</option>
                <option value="3">3% (Very gentle)</option>
                <option value="6">6% (Standard ramp)</option>
                <option value="10">10% (Moderate)</option>
                <option value="15">15% (Steep)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="max-curb-select">Max Curb Height</label>
              <select
                id="max-curb-select"
                value={routeOptions.maxCurbHeight}
                onChange={(e) =>
                  onRouteOptionsChange({
                    ...routeOptions,
                    maxCurbHeight: e.target.value,
                  })
                }
              >
                <option value="">Default</option>
                <option value="0.03">3 cm (Low)</option>
                <option value="0.06">6 cm (Standard)</option>
                <option value="0.10">10 cm (Higher)</option>
              </select>
            </div>

            <div className="form-group form-group--full">
              <label htmlFor="surface-type-select">Preferred Surface</label>
              <select
                id="surface-type-select"
                value={routeOptions.surfaceType}
                onChange={(e) =>
                  onRouteOptionsChange({
                    ...routeOptions,
                    surfaceType: e.target.value,
                  })
                }
              >
                <option value="">Any wheelchair-suitable surface</option>
                <option value="paved">Paved</option>
                <option value="asphalt">Asphalt</option>
                <option value="concrete">Concrete</option>
                <option value="paving_stones">Paving stones</option>
                <option value="cobblestone:flattened">Flattened cobblestone</option>
                <option value="compacted">Compacted</option>
              </select>
            </div>
          </div>
        )}

        <button
          type="button"
          className="btn btn-primary btn-full"
          disabled={!startPoint || !destinationPoint || loadingRoute}
          onClick={onCalculateRoute}
        >
          {loadingRoute
            ? "Calculating Wheelchair Route..."
            : "Calculate Wheelchair Route"}
        </button>
      </div>

      {/* Always-visible Filters Section */}
      <div className="panel-card">
        <div className="panel-card-header">
          <h2 className="panel-heading">Filters</h2>
          {hasActiveFilters && (
            <button type="button" className="link-btn" onClick={onResetFilters}>
              Reset
            </button>
          )}
        </div>

        <div className="filters-row">
          <div className="form-group">
            <label htmlFor="category-select">Category</label>
            <select
              id="category-select"
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="radius-select">Radius</label>
            <select
              id="radius-select"
              value={radius}
              onChange={(e) => onRadiusChange(Number(e.target.value))}
            >
              {RADIUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="accessibility-fieldset">
          <legend>Wheelchair Accessibility</legend>
          <div className="access-filter-grid">
            {Object.values(ACCESSIBILITY_META).map((item) => {
              const active = accessibilityFilters.includes(item.key);
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  className={`access-chip ${active ? "access-chip--active" : ""}`}
                  style={
                    active
                      ? {
                          color: item.color,
                          backgroundColor: item.bg,
                          borderColor: item.color,
                        }
                      : undefined
                  }
                  onClick={() => onToggleAccessibilityFilter(item.key)}
                >
                  <span
                    className="chip-symbol"
                    style={{ background: item.color }}
                    aria-hidden="true"
                  >
                    {item.symbol}
                  </span>
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>
    </div>
  );
}

export default SearchPanel;
