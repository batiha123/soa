import { formatDistance, getAccessibilityMeta } from "../utils/accessibility";

function PlaceDetails({
  place,
  alternatives,
  loadingAlternatives,
  alternativesError,
  onBack,
  onCalculateRouteToPlace,
  onFindAlternatives,
  onSelectAlternative,
}) {
  if (!place) return null;

  const meta = getAccessibilityMeta(place.accessibility);
  const isInaccessible = place.accessibility === "INACCESSIBLE";

  return (
    <div className="panel-card place-details" aria-label="Establishment details">
      <button type="button" className="link-btn back-btn" onClick={onBack}>
        ← Back to results
      </button>

      <h3 className="details-title">{place.name}</h3>
      <div className="details-subtitle">
        {place.categoryLabel} · {formatDistance(place.distanceMeters)} away
      </div>

      <div
        className="status-badge"
        style={{
          color: meta.color,
          background: meta.bg,
          borderColor: meta.border,
        }}
      >
        <span aria-hidden="true">{meta.symbol}</span> {meta.label}
      </div>
      <p className="details-access-note">{meta.description}</p>

      {place.wheelchairDescription && (
        <div className="details-row">
          <span className="details-label">Accessibility note</span>
          <span>{place.wheelchairDescription}</span>
        </div>
      )}

      {place.accessibleToilets !== null && place.accessibleToilets !== undefined && (
        <div className="details-row">
          <span className="details-label">Wheelchair toilets</span>
          <span>{place.accessibleToilets ? "Available" : "Not available"}</span>
        </div>
      )}

      {place.address && (
        <div className="details-row">
          <span className="details-label">Address</span>
          <span>{place.address}</span>
        </div>
      )}

      {place.openingHours && (
        <div className="details-row">
          <span className="details-label">Opening hours</span>
          <span>{place.openingHours}</span>
        </div>
      )}

      {place.cuisine && (
        <div className="details-row">
          <span className="details-label">Cuisine</span>
          <span>{place.cuisine}</span>
        </div>
      )}

      {place.phone && (
        <div className="details-row">
          <span className="details-label">Phone</span>
          <span>{place.phone}</span>
        </div>
      )}

      {place.website && (
        <div className="details-row">
          <span className="details-label">Website</span>
          <a
            href={
              place.website.startsWith("http")
                ? place.website
                : `https://${place.website}`
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            Visit website
          </a>
        </div>
      )}

      <div className="details-row">
        <span className="details-label">Coordinates</span>
        <span>
          {place.lat.toFixed(5)}, {place.lon.toFixed(5)}
        </span>
      </div>

      <div className="details-actions">
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={() => onCalculateRouteToPlace(place)}
        >
          Calculate Wheelchair Route Here
        </button>

        {isInaccessible && (
          <button
            type="button"
            className="btn btn-accessible btn-full"
            disabled={loadingAlternatives}
            onClick={() => onFindAlternatives(place)}
          >
            {loadingAlternatives
              ? "Searching Accessible Alternatives..."
              : `Find Accessible ${place.categoryLabel}s Nearby`}
          </button>
        )}
      </div>

      {isInaccessible && alternativesError && (
        <div className="alert alert-error" role="alert">
          {alternativesError}
        </div>
      )}

      {isInaccessible && alternatives !== null && (
        <div className="alternatives-box">
          <h4 className="alternatives-heading">
            Nearby Accessible Alternatives ({alternatives.length})
          </h4>
          {alternatives.length === 0 ? (
            <p className="empty-inline">
              No wheelchair-accessible {place.categoryLabel.toLowerCase()}s were
              tagged nearby in OpenStreetMap.
            </p>
          ) : (
            <ul className="alternatives-list">
              {alternatives.slice(0, 8).map((alt) => (
                <li key={alt.id}>
                  <button
                    type="button"
                    className="alt-item"
                    onClick={() => onSelectAlternative(alt)}
                  >
                    <div>
                      <strong>{alt.name}</strong>
                      <div className="alt-sub">
                        {formatDistance(alt.distanceMeters)} from{" "}
                        {place.name}
                      </div>
                    </div>
                    <span className="alt-badge">✓ Accessible</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default PlaceDetails;
