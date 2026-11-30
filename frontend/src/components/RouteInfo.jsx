import { useState } from "react";
import { formatDistance, formatDuration } from "../utils/accessibility";

function RouteInfo({ route, error, loading, onClearRoute }) {
  const [showSteps, setShowSteps] = useState(false);

  if (loading) {
    return (
      <div className="panel-card route-card" role="status" aria-live="polite">
        Calculating wheelchair-friendly route...
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error" role="alert">
        <strong>Routing unavailable:</strong> {error}
      </div>
    );
  }

  if (!route) return null;

  return (
    <div className="panel-card route-card" aria-label="Wheelchair route summary">
      <div className="panel-card-header">
        <h3 className="panel-heading">Wheelchair Route</h3>
        <button type="button" className="link-btn" onClick={onClearRoute}>
          Clear route
        </button>
      </div>

      <div className="route-stats">
        <div className="route-stat">
          <span className="route-stat-label">Distance</span>
          <strong className="route-stat-value">
            {formatDistance(route.distanceMeters)}
          </strong>
        </div>
        <div className="route-stat">
          <span className="route-stat-label">Est. Duration</span>
          <strong className="route-stat-value">
            {formatDuration(route.durationSeconds)}
          </strong>
        </div>
      </div>

      {route.steps && route.steps.length > 0 && (
        <div className="route-steps-wrap">
          <button
            type="button"
            className="link-btn"
            onClick={() => setShowSteps((prev) => !prev)}
            aria-expanded={showSteps}
          >
            {showSteps
              ? "Hide turn-by-turn directions"
              : `Show directions (${route.steps.length} steps)`}
          </button>

          {showSteps && (
            <ol className="route-steps-list">
              {route.steps.map((step, idx) => (
                <li key={idx}>
                  <span>{step.instruction}</span>
                  <span className="step-dist">
                    {formatDistance(step.distanceMeters)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      <p className="route-disclaimer" role="note">
        <strong>Note:</strong>{" "}
        {route.disclaimer ||
          "Routes are recommendations based on available map data and cannot guarantee complete accessibility."}
      </p>
    </div>
  );
}

export default RouteInfo;
