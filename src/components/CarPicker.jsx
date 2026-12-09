import { useEffect, useId, useRef, useState } from 'react';

// Car picker for the header: a button that opens a list of your cars, each with
// its plate and where it stands (reserved, parked, or no spot). Replaces the
// browser's plain <select>, whose list can't be styled.
// Keyboard: Enter / Space / Arrow keys open it; Arrow keys move; Enter picks; Escape closes.

function statusOf(c) {
  if (c.status === 'parked') return { text: `Parked · ${c.spot}`, tone: 'parked' };
  if (c.status === 'reserved') return { text: `Reserved · ${c.spot}`, tone: 'reserved' };
  return { text: 'No spot reserved', tone: 'none' };
}

export default function CarPicker({ cars, value, onChange, disabled, invalid, describedBy }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const id = useId();
  const current = cars.find((c) => c.plate === value) ?? null;

  // Close when clicking anywhere else.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // Keep the highlighted row in view and focus the list while open.
  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  function openList() {
    if (disabled || !cars.length) return;
    setActive(Math.max(0, cars.findIndex((c) => c.plate === value)));
    setOpen(true);
  }
  function pick(i) {
    const car = cars[i];
    if (car) onChange(car.plate);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onButtonKey(e) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openList();
    }
  }
  function onListKey(e) {
    if (e.key === 'ArrowDown') setActive((i) => Math.min(cars.length - 1, i + 1));
    else if (e.key === 'ArrowUp') setActive((i) => Math.max(0, i - 1));
    else if (e.key === 'Home') setActive(0);
    else if (e.key === 'End') setActive(cars.length - 1);
    else if (e.key === 'Enter' || e.key === ' ') pick(active);
    else if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false);
      if (e.key === 'Escape') buttonRef.current?.focus();
      return;
    } else return;
    e.preventDefault();
  }

  const shown = current ? statusOf(current) : null;
  return (
    <div className={`car-picker${open ? ' is-open' : ''}`} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="car-picker-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={current ? `Car: ${current.plate}, ${shown.text}` : 'Choose a car'}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onButtonKey}
      >
        <span className="car-picker-label">Car</span>
        {current ? (
          <span className="car-picker-value">
            <span className="car-plate">{current.plate}</span>
            <span className={`car-status car-status-${shown.tone}`}>{shown.text}</span>
          </span>
        ) : (
          <span className="car-picker-value muted">{disabled ? 'Sign in to check in' : 'Choose a car'}</span>
        )}
        <svg className="car-picker-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          className="car-picker-list"
          role="listbox"
          tabIndex={-1}
          aria-label="Your cars"
          aria-activedescendant={`${id}-opt-${active}`}
          onKeyDown={onListKey}
        >
          {cars.map((c, i) => {
            const st = statusOf(c);
            const selected = c.plate === value;
            return (
              <li
                key={c.id ?? c.plate}
                id={`${id}-opt-${i}`}
                data-index={i}
                role="option"
                aria-selected={selected}
                className={`car-option${i === active ? ' is-active' : ''}${selected ? ' is-selected' : ''}`}
                onPointerEnter={() => setActive(i)}
                onClick={() => pick(i)}
              >
                <span className="car-option-main">
                  <span className="car-plate">{c.plate}</span>
                  <span className={`car-status car-status-${st.tone}`}>{st.text}</span>
                </span>
                {selected && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
