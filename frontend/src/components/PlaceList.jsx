import { formatDistance, getAccessibilityMeta } from "../utils/accessibility";

function PlaceList({
  places,
  totalFetched,
  category,
  searchQuery,
  selectedPlace,
  loading,
  error,
  onSelectPlace,
}) {
  if (error) {
    return (
      <div className="alert alert-error" role="alert">
        <strong>Could not load places:</strong> {error}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="empty-state" role="status" aria-live="polite">
        Loading nearby places from OpenStreetMap...
      </div>
    );
  }

  if (places.length === 0) {
    if (category === "none" && (!searchQuery || !searchQuery.trim())) {
      return (
        <div className="empty-state">
          Type something in the search bar (e.g. <strong>coffee</strong>,{" "}
          <strong>pharmacy</strong>) or open <strong>Filters</strong> to pick a
          category.
        </div>
      );
    }

    return (
      <div className="empty-state">
        {totalFetched > 0
          ? "No places match your selected accessibility filters. Try enabling more statuses."
          : "No establishments found in this area. Try increasing the radius, changing the category, or picking another location."}
      </div>
    );
  }

  return (
    <div className="place-list-wrap">
      <div className="results-summary">
        Showing <strong>{places.length}</strong>{" "}
        {places.length === 1 ? "place" : "places"}
        {totalFetched !== places.length ? ` (of ${totalFetched} fetched)` : ""}
      </div>

      <ul className="place-list" aria-label="Search results">
        {places.map((place) => {
          const meta = getAccessibilityMeta(place.accessibility);
          const isSelected = selectedPlace?.id === place.id;
          return (
            <li key={place.id}>
              <button
                type="button"
                className={`place-card ${isSelected ? "place-card--selected" : ""}`}
                onClick={() => onSelectPlace(place)}
              >
                <div className="place-card-top">
                  <span className="place-name">{place.name}</span>
                  <span className="place-distance">
                    {formatDistance(place.distanceMeters)}
                  </span>
                </div>

                <div className="place-card-meta">
                  <span>{place.categoryLabel}</span>
                  {place.address && <span> · {place.address}</span>}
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
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default PlaceList;
