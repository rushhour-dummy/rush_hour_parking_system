// Import the useState hook from React.
import { useState } from 'react';
// Import the parking store hook.
import { useParkingStore } from '../parking.jsx';

/**
 * @description
 * A component for managing the user's cars.
 * Allows adding and removing cars, and displays their status.
 * 
 * Settings → My cars: the plates you can pick when checking in or reserving.
 * 
 * @returns {JSX.Element} The rendered MyCars component.
 */
export default function MyCars() {

  // Get the user's vehicles and the functions to add and remove vehicles.
  const { myVehicles, addVehicle, removeVehicle } = useParkingStore();
  // State for tracking the plate input.
  const [plate, setPlate] = useState('');
  // State for tracking the error message.
  const [error, setError] = useState('');
  // State for tracking if the add car button is busy.
  const [busy, setBusy] = useState(false);

  /**
   * @description
   * Handles the form submission for adding a new car.
   * Validates the plate input, sets the busy state, and calls the addVehicle function.
   * 
   * @param {Event} e - The form submission event.
   * @returns {Promise<void>} A promise that resolves when the add operation is complete or fails.
   */
  async function handleAdd(e) {
    e.preventDefault(); // Prevent the default form submission behavior.
    // Check if the plate input is empty.
    // If the plate input is empty, set an error message and exit early.
    if (!plate.trim()) return setError('Enter a plate number.');
    setBusy(true); // Set the busy state to true while adding the car.
    setError(''); // Clear any previous error messages
    // Attempt to add the vehicle with the trimmed plate input.
    try {
      await addVehicle(plate.trim()); // Add the vehicle with the trimmed plate input.
      setPlate(''); // Clear the plate input after successful addition.
    } catch (err) {
      setError(err.message); // Set the error message if adding the vehicle fails.
    } finally {
      setBusy(false); // Reset the busy state after the add operation completes or fails.
    }
  }

  /**
   * @description
   * Handles the removal of a car.
   * Clears any previous error messages, attempts to remove the vehicle, and sets an error message if it fails.
   * 
   * @param {Object} car - The car object to be removed.
   * @returns {Promise<void>} A promise that resolves when the remove operation is complete or fails.
   */
  async function handleRemove(car) {
    setError(''); // Clear any previous error messages.
    try {
      // Attempt to remove the vehicle by its ID.
      await removeVehicle(car.id); // Remove the vehicle by its ID.
    } catch (err) {
      setError(err.message); // Set the error message if removing the vehicle fails.
    }
  }

  /**
   * @description
   * Returns a human-readable status text for a car.
   * 
   * @param {Object} c - The car object.
   * @returns {string} A string representing the car's status.
   */
  const statusText = (c) =>
    c.status === 'parked' ? `Parked in ${c.spot}` : c.status === 'reserved' ? `Reserved ${c.spot}${c.reservedFor ? ` for ${c.reservedFor}` : ''}` : '';

  // Render the list of my cars and the form to add a new car.
  return (
    <section id="my-cars" className="card form-card" aria-labelledby="my-cars-title">
      <div>
        <h2 id="my-cars-title">My cars</h2>
        <p className="muted small" style={{ margin: '4px 0 0' }}>
          Add your plates here, then pick one when you check in or reserve. Each car can hold one spot at a time.
        </p>
      </div>

      {myVehicles.length > 0 && (
        <ul className="car-list">
          {myVehicles.map((c) => (
            <li key={c.id}>
              <span className="mono car-plate">{c.plate}</span>
              {c.status && <span className={`badge badge-${c.status === 'parked' ? 'occupied' : 'reserved'}`}>{statusText(c)}</span>}
              <button
                type="button"
                className="btn-link car-remove"
                disabled={Boolean(c.status)}
                title={c.status ? 'Check out or cancel before removing this car.' : undefined}
                aria-label={`Remove ${c.plate}`}
                onClick={() => handleRemove(c)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="car-add" onSubmit={handleAdd} noValidate>
        <label className="form-field car-add-field">
          <span>Plate number</span>
          <input
            type="text"
            placeholder="ABC-1234"
            maxLength={16}
            autoComplete="off"
            value={plate}
            onChange={(e) => {
              setPlate(e.target.value);
              setError('');
            }}
          />
        </label>
        <button type="submit" className="btn-primary btn-pad" disabled={busy}>
          {busy ? 'Adding…' : 'Add car'}
        </button>
      </form>
      {error && (
        <div className="field-error" role="alert">
          {error}
        </div>
      )}
    </section>
  );
}
