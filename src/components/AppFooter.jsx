import { useState } from 'react';
import Modal from './Modal.jsx';
import BrandLogo from './BrandLogo.jsx';
import logoPhoto from '../assets/rushhour-photo.jpg';

// Footer on every page: About Us and Contact Us (each opens a pop-up), the lot's
// name and address, and the reservation rules everyone parks under. Contact
// details come from Manage Parking Lot.
// Phone keypad letters, so a letter number like "Ash-For-Help" can still be dialed.
const KEYPAD = { abc: 2, def: 3, ghi: 4, jkl: 5, mno: 6, pqrs: 7, tuv: 8, wxyz: 9 };
const dialable = (phone) =>
  phone
    .toLowerCase()
    .split('')
    .map((ch) => (/[0-9+]/.test(ch) ? ch : Object.entries(KEYPAD).find(([letters]) => letters.includes(ch))?.[1] ?? ''))
    .join('');

// The full logo picture at the top of the About Us and Contact Us pop-ups.
function LogoPhoto() {
  return <img className="footer-modal-photo" src={logoPhoto} alt="RushHourParkingSystem logo" width="720" height="678" />;
}

export default function AppFooter({ lotName, address, contactEmail, contactPhone, rules }) {
  const [open, setOpen] = useState(null); // 'about' | 'contact'
  const year = new Date().getFullYear();
  const ahead = rules.maxHoursAhead === 1 ? '1 hour' : `${rules.maxHoursAhead} hours`;
  const span = `${rules.stepMinutes ?? 15} minutes to ${rules.maxHours} hours`;
  const hasContact = Boolean(contactEmail || contactPhone || address);

  return (
    <footer className="app-footer">
      <div className="footer-col">
        <div className="footer-brand">
          <BrandLogo className="footer-mark" />
          <span>RushHourParkingSystem</span>
        </div>
        <div className="muted small">© {year} RushHourParkingSystem. All rights reserved.</div>
        <nav className="footer-links" aria-label="Footer">
          <button type="button" className="footer-link" onClick={() => setOpen('about')}>
            About Us
          </button>
          <button type="button" className="footer-link" onClick={() => setOpen('contact')}>
            Contact Us
          </button>
        </nav>
      </div>
      {(lotName || address) && (
        <div className="footer-col">
          <div className="footer-title">{lotName || 'Our lot'}</div>
          {address && <div className="muted small">{address}</div>}
        </div>
      )}
      <div className="footer-col">
        <div className="footer-title">Reservations</div>
        <div className="muted small">
          Book up to {ahead} ahead, for {span}. Check in within {rules.graceMinutes} minutes of your arrival time.
        </div>
      </div>

      <Modal open={open === 'about'} title="About Us" onClose={() => setOpen(null)}>
        <div className="footer-modal">
          <LogoPhoto />
          <p>
            RushHourParkingSystem lets you find an open spot{lotName ? ` at ${lotName}` : ''} and hold it before you arrive, so you
            aren't circling the lot at rush hour.
          </p>
          <ul>
            <li>See which spots are open, reserved or taken on every level, updated as people come and go.</li>
            <li>
              Reserve a spot up to {ahead} ahead for {span}. The spot is held for you until {rules.graceMinutes} minutes after your
              arrival time.
            </li>
            <li>Check in and out from any page, add time while you're parked, and see every payment in one place.</li>
          </ul>
          <p className="muted small">Questions? Use Contact Us at the bottom of any page.</p>
        </div>
      </Modal>

      <Modal open={open === 'contact'} title="Contact Us" onClose={() => setOpen(null)}>
        <div className="footer-modal">
          <LogoPhoto />
          {hasContact ? (
            <>
              <p>Questions about a reservation, a payment or the lot? Get in touch:</p>
              <dl className="contact-list">
                {contactEmail && (
                  <div>
                    <dt>Email</dt>
                    <dd>
                      <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
                    </dd>
                  </div>
                )}
                {contactPhone && (
                  <div>
                    <dt>Phone</dt>
                    <dd>
                      <a href={`tel:${dialable(contactPhone)}`}>{contactPhone}</a>
                    </dd>
                  </div>
                )}
                {address && (
                  <div>
                    <dt>Address</dt>
                    <dd>
                      {lotName && <div>{lotName}</div>}
                      {address}
                    </dd>
                  </div>
                )}
              </dl>
            </>
          ) : (
            <p className="muted">Contact details haven't been added yet. An admin can add them under Manage Parking Lot.</p>
          )}
        </div>
      </Modal>
    </footer>
  );
}
