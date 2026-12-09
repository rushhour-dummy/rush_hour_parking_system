// A level with no open spots, or one an admin has closed, is greyed out and can't be
// picked, unless it's the level on screen or one of your cars is on it.
export default function SpotGrid({ levels, level, onLevelChange, spots, allSpots = [], selected, onSelect }) {
  const openOn = (code) => allSpots.filter((s) => s.level === code && s.status === 'free').length;
  const mineOn = (code) => allSpots.some((s) => s.level === code && s.mine);
  return (
    <section id="spots" className="card spots" aria-label="Spot map">
      <div className="card-head">
        <h2>Spots</h2>
        <div role="group" aria-label="Level" className="level-tabs">
          {/* levels: [{ code, name }] — admins can add, rename and remove them. */}
          {levels.map((lv) => {
            const full = allSpots.length > 0 && openOn(lv.code) === 0;
            const closed = Boolean(lv.closed); // locked off by an admin
            const locked = (full || closed) && lv.code !== level && !mineOn(lv.code);
            const tag = closed ? 'Closed' : full ? 'Full' : null;
            return (
              <button
                key={lv.code}
                type="button"
                className={`level-btn${lv.code === level ? ' is-active' : ''}${tag ? ' is-full' : ''}`}
                aria-pressed={lv.code === level}
                aria-label={tag ? `${lv.name}, ${tag.toLowerCase()}` : lv.name}
                title={closed ? `${lv.name} is closed right now` : full ? `${lv.name} is full: no open spots` : undefined}
                disabled={locked}
                onClick={() => onLevelChange(lv.code)}
              >
                <span className="only-desktop">{lv.name}</span>
                <span className="only-mobile">{lv.code}</span>
                {tag && <span className="level-full-tag">{tag}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="spot-grid">
        {spots.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`spot spot-${s.status}${s.id === selected ? ' is-selected' : ''}${s.mine ? ' is-mine' : ''}`}
            aria-label={`Spot ${s.id}, ${s.status}${s.mine ? ', yours' : ''}`}
            aria-pressed={s.id === selected}
            onClick={() => onSelect(s.id)}
          >
            {String(s.number ?? s.id.split('-')[1]).padStart(2, '0')}
          </button>
        ))}
      </div>

      <div className="legend">
        <span><i className="swatch spot-free" />Open</span>
        {spots.some((s) => s.status === 'closed') && (
          <span><i className="swatch spot-closed" />Closed</span>
        )}
        <span><i className="swatch spot-occupied" />Occupied</span>
        <span><i className="swatch spot-reserved" />Reserved</span>
        {spots.some((s) => s.mine) && (
          <span><i className="swatch swatch-mine" />Your car</span>
        )}
      </div>
    </section>
  );
}
