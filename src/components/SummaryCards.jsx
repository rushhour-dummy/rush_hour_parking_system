/**
 * @description
 * SummaryCards component displays the summary statistics for a parking level.
 * It includes cards for available, occupied, reserved spots, and the hourly rate.
 * The `floors` and `onLevelChange` props enable navigation between levels.
 * 
 * Basically, `floors` + `onLevelChange`
 * add arrows to the Available card to step between levels.
 * 
 * @param {Object} props - The component props.
 * @param {string} props.level - The current level code.
 * @param {string} [props.levelName] - The display name for the level.
 * @param {Object} props.counts - The counts of available, occupied, and reserved spots.
 * @param {number} [props.rate] - The hourly rate for the level.
 * @param {boolean} [props.showReserved] - Whether to show the reserved spots card.
 * @param {Array} [props.floors] - The list of floors for level navigation.
 * @param {Function} [props.onLevelChange] - Callback for changing the level.
 * @returns {JSX.Element} The rendered summary cards section.
 */
export default function SummaryCards({ level, levelName: name, counts, rate, showReserved = true, floors = [], onLevelChange }) {
  const levelName = name || level; // Use the provided level name or fall back to the level code.
  
  // Define the summary cards to be displayed.
  const cards = [
    { label: `Available on ${levelName}`, value: counts.free, levels: true },
    // Without a Reserved card, held spots count as occupied so the numbers add up.
    { label: 'Occupied', value: showReserved ? counts.occupied : counts.occupied + counts.reserved },
    ...(showReserved ? [{ label: 'Reserved', value: counts.reserved }] : []),
    { label: 'Hourly rate', value: rate != null ? `$${rate.toFixed(2)}` : 'Not set', small: rate == null },
  ];

  // Render the summary cards section.
  return (
    <section className="summary" aria-label="Summary">
      {cards.map((c) => (
        <div key={c.label} className="card stat">
          {c.levels && floors.length > 1 && onLevelChange ? (
            <LevelStepper floors={floors} level={level} label={c.label} onChange={onLevelChange} />
          ) : (
            <div className="stat-label">{c.label}</div>
          )}
          <div className={`stat-value${c.small ? ' stat-value-sm' : ''}`}>{c.value}</div>
        </div>
      ))}
    </section>
  );
}

/**
 * @description
 * LevelStepper component renders the level navigation arrows for the summary cards.
 * It allows the user to step between different levels using the previous and next buttons.
 *
 * @param {Object} props - The component props.
 * @param {Array} props.floors - The list of floors for navigation.
 * @param {string} props.level - The current level code.
 * @param {string} props.label - The label for the level stepper.
 * @param {Function} props.onChange - Callback for changing the level.
 * @returns {JSX.Element} The rendered level stepper.
 */
function LevelStepper({ floors, level, label, onChange }) {
  // Find the index of the current level in the floors array.
  const i = Math.max(0, floors.findIndex((f) => f.code === level));
  // Function to navigate between levels.
  // The modulo operation ensures that the navigation wraps around the floors array.
  const go = (step) => onChange(floors[(i + step + floors.length) % floors.length].code);
  
  // Render the level stepper with previous and next buttons.
  return (
    <div className="stat-label level-stepper">
      <span aria-live="polite">{label}</span>
      <span className="stepper-btns">
        <button type="button" className="stepper-btn" aria-label="Previous level" onClick={() => go(-1)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <button type="button" className="stepper-btn" aria-label="Next level" onClick={() => go(1)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      </span>
    </div>
  );
}
