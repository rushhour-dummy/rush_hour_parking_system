// Placeholder for the Google Maps integration (outside the trust boundary).

/**
 * @description
 * A placeholder component for embedding a Google Map of the parking lot.
 * Replace the placeholder with the actual Google Maps integration.
 * 
 * This component currently renders a placeholder for the map.
 * Therefore, and replace the placeholder with the actual map component
 * by loading the Maps JavaScript API with your own API key, restricted to your domain.
 * 
 * @returns {JSX.Element} The rendered map card component.
 */
export default function MapCard() {
  // Currently: Renders a placeholder for the map.
  // TODO: Replace this with the actual Google Maps integration when ready.
  return (
    <section id="map" className="card map" aria-label="Location">
      <div className="card-head">
        <h2>Location</h2>
        <span className="muted small">Google Maps</span>
      </div>
      <div className="map-placeholder">[Embedded Google Map of the lot]</div>
      <a href="#map" className="map-link">Get directions</a>
    </section>
  );
}
