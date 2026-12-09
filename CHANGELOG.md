# Changelog
# This log keeps track of all the changes, fixes, and improvements made through-out the development phases.

Every change to RushHourParkingSystem, oldest first (the newest change is at the bottom). Each entry lists what changed,
the files touched, and anything to do after pulling it (such as `npm run db:setup`).

## 2026-12-02

### Fixes and admin improvements
- Parked cars are checked out automatically when their paid time ends, and the spot opens (Activities: "Check out (time expired)"). New `expired` end reason in the database.
- Reservations are refused (customer and staff) until an admin sets an hourly rate above $0.00; reserve buttons are disabled with a note.
- Staff "Undo" asks for confirmation.
- Manage Parking Lot: hourly rate is picked from dollar and cent lists instead of typed.
- Users page: search by name, email or phone, plus a role filter.
- Spot map: full levels are greyed out with a "Full" tag and can't be picked.
- Sign-in pop-up: "Forgot password?" opens a reset form (email, reset code, new password). Code is `RESET_CODE` in `server/.env`, default `reset123`.
- Footer text: reservations are "15 minutes to 12 hours".
- Header car picker redesigned as a styled list with plate and status tags; works with the keyboard.
- Menu items open their page at the top (links no longer jump to a section).
- Files: `db/schema.sql`, `server/.env.example`, `server/scripts/setup-db.js`, `server/src/expiry.js`, `server/src/util.js`, `server/src/routes/admin.js`, `server/src/routes/auth.js`, `server/src/routes/spots.js`, `src/App.jsx`, `src/parking.jsx`, `src/components/AppFooter.jsx`, `src/components/AuthModal.jsx`, `src/components/CarPicker.jsx` (new), `src/components/CheckInForm.jsx`, `src/components/MobileHeader.jsx`, `src/components/Sidebar.jsx`, `src/components/SpotDetail.jsx`, `src/components/SpotGrid.jsx`, `src/pages/AdminPage.jsx`, `src/pages/ManageLotPage.jsx`, `src/pages/UsersPage.jsx`, `src/styles.css`.
- **After pulling:** run `npm run db:setup`. Change `RESET_CODE` before real customers use the site.

### Sign-out after 15 minutes of inactivity
- People are signed out after 15 minutes with no mouse, keyboard, touch or scrolling in any open tab, including with "Remember me". A "Still there?" pop-up counts down the last minute, and the sign-in pop-up says why they were signed out.
- The server enforces the same limit; the page's automatic 15-second refresh (sent with `X-Background: 1`) doesn't count as activity. New `POST /api/auth/ping`; `GET /api/auth/me` returns `idleMinutes`.
- Setting: `IDLE_MINUTES` in `server/.env` (default 15).
- Files: `server/src/auth.js`, `server/src/routes/auth.js`, `server/.env.example`, `src/api.js`, `src/auth.jsx`, `src/parking.jsx`, `src/App.jsx`.

## 2026-12-08

### `npm start` in the project root
- Added a `start` script to the root `package.json` that runs the API server (`npm --prefix server start`), which also serves the built site from `dist`.
- Files: `package.json`.

### Location map removed
- Removed the Location (map) section from the landing page and the customer Overview. `MapCard.jsx` is kept, unused, for later.
- Files: `src/App.jsx`.

### About Us and Contact Us in the footer
- Footer: "About Us" and "Contact Us" links open pop-ups. Contact Us shows the contact email, phone and lot address, or says details haven't been added yet.
- The footer now also shows on phones, stacked under the page.
- Manage Parking Lot: new "Contact email" and "Contact phone" fields (email validated, phone formatted 123-456-7890).
- Server: `GET /api/lot` and `PUT /api/admin/lot` include `contactEmail` and `contactPhone`.
- Database: new `lot_settings` columns `contact_email`, `contact_phone`.
- Files: `db/schema.sql`, `server/scripts/setup-db.js`, `server/src/routes/admin.js`, `server/src/routes/spots.js`, `src/App.jsx`, `src/parking.jsx`, `src/components/AppFooter.jsx`, `src/pages/ManageLotPage.jsx`, `src/pages/ActivitiesPage.jsx`, `src/styles.css`.
- **After pulling:** run `npm run db:setup`, then add the contact details under Manage Parking Lot.

### Profile picture and preferred name
- Profile page: add, change or remove a profile picture. It's cropped to a square and shrunk to 256 × 256 in the browser, stored in the database, and visible only to the person and staff. It replaces the initials in the header and account menu.
- Profile page: new "Preferred name" field and a "Show my preferred name instead of my full name" checkbox. When ticked, the header, account menu and Profile page show the preferred name; staff pages and payment records keep the full name.
- Server: new `PUT /api/auth/me/avatar`, `DELETE /api/auth/me/avatar` and `GET /api/auth/avatar/:id`; `PATCH /api/auth/me` accepts `preferredName` and `usePreferredName`. Uploads are checked for type and size (up to 300 KB after resizing); oversized requests get a clear message.
- Database: new `users` columns `preferred_name`, `use_preferred_name`, `avatar`, `avatar_type`, `avatar_updated_at`.
- Files: `db/schema.sql`, `server/scripts/setup-db.js`, `server/src/auth.js`, `server/src/index.js`, `server/src/routes/auth.js`, `src/auth.jsx`, `src/components/Avatar.jsx` (new), `src/components/ProfileMenu.jsx`, `src/pages/ProfilePage.jsx`, `src/styles.css`.
- **After pulling:** run `npm run db:setup` against the database.

## 2026-12-09

### Contact Us details
- Contact Us now shows Email: Ask4Help@RushHourParkingLot.com and Phone: Ash-For-Help. These are the defaults whenever an admin hasn't entered their own under Manage Parking Lot (`CONTACT_EMAIL` / `CONTACT_PHONE` in `server/.env` change the defaults).
- The phone is shown exactly as written; tapping it dials the keypad digits (274-367-4357).
- Manage Parking Lot: the contact phone accepts letters (e.g. "Ash-For-Help"), and the contact email keeps its capital letters.
- Files: `server/src/util.js`, `server/src/routes/spots.js`, `server/src/routes/admin.js`, `server/.env.example`, `src/components/AppFooter.jsx`, `src/pages/ManageLotPage.jsx`.

### Close a level
- Manage Parking Lot: each level has a "Close level" button (and "Reopen level" once closed), with a confirmation that says how many cars or reservations are still on it. Closed levels show a red "Closed" badge.
- A closed level takes no new reservations or parking from customers or staff; the server refuses them with "Level X is closed right now." Cars already parked or reserved there keep their spots, and a reserved car can still check in.
- Spot map: closed levels are greyed out with a "Closed" tag and can't be picked; on a closed level the Reserve button is disabled with a note, and the Overview shows 0 available "(closed)". Staff pages show "(closed)" next to the level and disable "Reserve for customer".
- Activities logs "Level closed" and "Level reopened".
- Server: new `POST /api/admin/floors/:code/closed` with `{ closed: true | false }` (admin only); `GET /api/spots` includes `closed` for each level.
- Database: new `floors.is_closed` column.
- Files: `db/schema.sql`, `server/scripts/setup-db.js`, `server/src/util.js`, `server/src/routes/spots.js`, `server/src/routes/admin.js`, `server/src/routes/layout.js`, `src/parking.jsx`, `src/components/SpotGrid.jsx`, `src/components/SpotDetail.jsx`, `src/components/SummaryCards.jsx`, `src/pages/AdminPage.jsx`, `src/pages/ManageLotPage.jsx`, `src/styles.css`.
- **After pulling:** run `npm run db:setup` against the database.

### Spots on a closed level show as "Closed"
- While a level is closed, its empty spots have the status "Closed" instead of "Open" (spots with a car or reservation keep their status). Reopening the level makes them Open again.
- Closed spots are left out of the Open spots page and its count, and out of every "available" count.
- Spot map: closed spots are grey and striped, with a "Closed" entry in the legend; picking one explains the level is closed. All spots shows them with a "Closed" badge and "Level closed" instead of a Reserve button, and the summary adds a Closed count.
- Manage Parking Lot: a closed level reads "X empty · Y in use", and empty closed spots can still be removed.
- Server: `GET /api/spots` returns `status: "closed"` for empty spots on a closed level.
- Files: `server/src/routes/spots.js`, `src/data.js`, `src/parking.jsx`, `src/components/SpotGrid.jsx`, `src/components/SpotDetail.jsx`, `src/components/SummaryCards.jsx`, `src/pages/AdminPage.jsx`, `src/pages/ManageLotPage.jsx`, `src/styles.css`.

### Colour themes
- Settings → Display has a Theme picker with five choices, each with a small preview: Classic (the original look), Dark, Ocean, High contrast, and Match my device (Classic or Dark, following the device's light/dark setting and switching when it changes).
- The theme changes as soon as it's picked; no need to press Save. It's saved in this browser, so each device keeps its own choice. "Reset to defaults" goes back to Classic.
- The saved theme is applied before the page draws, so there's no flash of the Classic colours on load.
- High contrast uses black text and borders on white, underlined links and thicker focus outlines.
- Styles: the remaining fixed colours in `src/styles.css` are now variables (side panel, danger, info, links, switches, closed spots), and each theme sets them under `html[data-theme='…']`. Classic looks the same as before.
- Files: `index.html`, `src/settings.jsx`, `src/pages/SettingsPage.jsx`, `src/styles.css`.

### New logo
- The app logo is now the RushHour_Logo picture from `Assets/` instead of the yellow "R" square. It appears in the desktop header, the phone header, the sign-in window, the footer and the loading screen.
- The picture is cropped to a square around the two figures and shrunk to 128 px (`src/assets/rushhour-logo.jpg`, about 7 KB) so pages stay fast; the original in `Assets/` is unchanged.
- The browser tab now shows the logo too (`public/favicon.png`, 64 px).
- New `BrandLogo` component, so a future logo change only means replacing `src/assets/rushhour-logo.jpg`.
- Files: `index.html`, `public/favicon.png` (new), `src/assets/rushhour-logo.jpg` (new), `src/components/BrandLogo.jsx` (new), `src/App.jsx`, `src/components/AppHeader.jsx`, `src/components/MobileHeader.jsx`, `src/components/AuthModal.jsx`, `src/components/AppFooter.jsx`, `src/styles.css`.

### Logo picture in About Us and Contact Us
- The About Us and Contact Us pop-ups now open with the full RushHour logo picture above the text (rounded corners, up to 240 px tall).
- The picture is a 720 px copy of `Assets/RushHour_Logo.png` (`src/assets/rushhour-photo.jpg`, about 75 KB), so it loads quickly.
- Files: `src/assets/rushhour-photo.jpg` (new), `src/components/AppFooter.jsx`, `src/styles.css`.

### Switch between Profile and Settings
- The Profile and Settings pages now have a "Profile | Settings" switch under the page title, so people can move between them without opening the profile menu. The current page is highlighted, and the switch follows the chosen theme.
- Works for customers, attendants and admins; the profile menu still has both "Profile" and "Settings".
- Files: `src/components/AccountTabs.jsx` (new), `src/App.jsx`, `src/pages/ProfilePage.jsx`, `src/pages/SettingsPage.jsx`, `src/styles.css`.

### Account changes in the Activities log
- Activities now records changes to user accounts, under a new **Accounts** filter (badge "Account"):
  - Admin, on the Users page: **User added** (with role), **User updated** (each changed field, old → new: name, email, phone, role, plus "password reset"), **User role changed**, **User password reset**, **User deleted**.
  - Anyone, for their own account: **Account created** (sign-up), **Account updated** (name, email, phone, preferred name and whether it's shown, old → new), **Account password changed**, **Account password reset** (with the reset code), **Account photo changed** / **removed**.
- The "Customer / account" column shows whose account it was (name and email), and "Done by" shows who made the change. Search finds entries by old or new email or name.
- If the person who made a change has since been deleted, "Done by" says "Deleted user".
- The activity text now wraps in its column instead of running under the next one.
- Database: `activity_log.details` is widened from 255 to 1000 characters so old and new emails fit in full. Until the migration runs, entries are still saved, with long values shortened.
- Files: `db/schema.sql`, `server/scripts/setup-db.js`, `server/src/util.js`, `server/src/routes/admin.js`, `server/src/routes/auth.js`, `server/src/routes/layout.js`, `src/pages/ActivitiesPage.jsx`, `src/styles.css`.
- **After pulling:** run `npm run db:setup` against the database (widens the details column), then restart the API server.
