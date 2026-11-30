import { ACCESSIBILITY_META } from "../utils/accessibility";

function HomePage({ onStartNavigating }) {
  return (
    <div className="home-page">
      <header className="home-header">
        <div className="brand-pill">
          <span className="brand-icon" aria-hidden="true">
            ♿
          </span>
          <span className="brand-name">WheelAccess</span>
        </div>
      </header>

      <main className="home-main">
        <section className="home-hero">
          <h1>Find Wheelchair-Accessible Places &amp; Routes Anywhere</h1>
          <p className="home-lead">
            Explore nearby restaurants, cafés, pharmacies, hospitals, shops, and
            public facilities around the world, check their wheelchair
            accessibility status, and plan wheelchair-friendly routes from your
            location.
          </p>

          <div className="home-cta-row">
            <button
              type="button"
              className="btn btn-primary btn-large"
              onClick={onStartNavigating}
            >
              Start Navigating →
            </button>
          </div>
        </section>

        <section className="home-features" aria-label="Key features">
          <article className="feature-card">
            <div className="feature-icon" aria-hidden="true">
              📍
            </div>
            <h2>Search Anywhere Worldwide</h2>
            <p>
              Start from your current GPS position or pick any point on the map,
              search by keyword like coffee or pharmacy, and filter by category
              and radius.
            </p>
          </article>

          <article className="feature-card">
            <div className="feature-icon" aria-hidden="true">
              ✓
            </div>
            <h2>Clear Accessibility Status</h2>
            <p>
              Every place is labeled using icons, text, and colours—and if a
              place is inaccessible, discover nearby accessible alternatives in
              the same category.
            </p>
          </article>

          <article className="feature-card">
            <div className="feature-icon" aria-hidden="true">
              🧭
            </div>
            <h2>Wheelchair-Friendly Routing</h2>
            <p>
              Calculate step-free routes with distance, estimated duration, and
              optional incline, curb height, and surface preferences.
            </p>
          </article>
        </section>

        <section className="home-legend-card" aria-label="Accessibility indicator guide">
          <h2>How Accessibility Is Shown on the Map</h2>
          <div className="home-legend-grid">
            {Object.values(ACCESSIBILITY_META).map((item) => (
              <div
                key={item.key}
                className="home-legend-item"
                style={{
                  background: item.bg,
                  borderColor: item.border,
                }}
              >
                <span
                  className="legend-dot legend-dot--lg"
                  style={{ background: item.color }}
                  aria-hidden="true"
                >
                  {item.symbol}
                </span>
                <div>
                  <strong style={{ color: item.color }}>{item.label}</strong>
                  <p>{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default HomePage;
