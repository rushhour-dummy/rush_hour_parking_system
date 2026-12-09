import { useRef, useState } from 'react';
import AccountTabs from '../components/AccountTabs.jsx';
import Avatar from '../components/Avatar.jsx';
import PhoneInput, { formatPhone, phoneError } from '../components/PhoneInput.jsx';
import { useAuth } from '../auth.jsx';

export default function ProfilePage({ onOpenView }) {
  const { user, updateProfile, uploadAvatar, removeAvatar, changePassword } = useAuth();
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: formatPhone(user.phone),
    preferredName: user.preferredName ?? '',
    usePreferredName: Boolean(user.usePreferredName),
  });
  const shownName = form.usePreferredName && form.preferredName.trim() ? form.preferredName.trim() : form.name || user.name;
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwStatus, setPwStatus] = useState('');
  const [pwError, setPwError] = useState('');

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    setStatus('');
    setError('');
  };

  async function saveProfile(e) {
    e.preventDefault();
    if (!form.name.trim()) return setError('Name is required.');
    if (!form.email.includes('@')) return setError('Enter a valid email address.');
    if (form.usePreferredName && !form.preferredName.trim()) return setError('Enter a preferred name, or untick “Show my preferred name”.');
    try {
      if (phoneError(form.phone)) throw new Error(phoneError(form.phone));
      await updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        preferredName: form.preferredName.trim(),
        usePreferredName: form.usePreferredName,
      });
      setStatus('Profile saved.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setPwStatus('');
    setPwError('');
    if (pw.next !== pw.confirm) return setPwError('New passwords do not match.');
    try {
      await changePassword(pw.current, pw.next);
      setPw({ current: '', next: '', confirm: '' });
      setPwStatus('Password updated.');
    } catch (err) {
      setPwError(err.message);
    }
  }

  return (
    <div className="page-stack">
      <header>
        <div className="muted small">Account</div>
        <h1>Profile</h1>
      </header>
      <AccountTabs current="profile" onOpenView={onOpenView} />

      <form className="card form-card" onSubmit={saveProfile} noValidate>
        <div className="profile-hero">
          <Avatar user={{ ...user, displayName: shownName }} size="xl" />
          <div className="profile-hero-text">
            <div className="profile-hero-name">{shownName}</div>
            <div className="muted small">{user.role}</div>
          </div>
          <PhotoControls hasPhoto={Boolean(user.avatarUrl)} onUpload={uploadAvatar} onRemove={removeAvatar} />
        </div>
        <h2>Personal details</h2>
        <div className="form-grid">
          <label className="form-field">
            <span>Full name</span>
            <input type="text" autoComplete="name" value={form.name} onChange={set('name')} />
          </label>
          <label className="form-field">
            <span>Preferred name</span>
            <input type="text" maxLength={100} placeholder="Optional, e.g. Jen" value={form.preferredName} onChange={set('preferredName')} />
          </label>
          <label className="check-field form-grid-full">
            <input
              type="checkbox"
              checked={form.usePreferredName}
              onChange={(e) => {
                setForm({ ...form, usePreferredName: e.target.checked });
                setStatus('');
                setError('');
              }}
            />
            <span>
              Show my preferred name instead of my full name
              <span className="muted small field-hint">Used in the header and menus. Receipts and staff records keep your full name.</span>
            </span>
          </label>
          <label className="form-field">
            <span>Email</span>
            <input type="email" autoComplete="email" value={form.email} onChange={set('email')} />
          </label>
          <label className="form-field">
            <span>Phone</span>
            <PhoneInput autoComplete="tel" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} />
          </label>
          <label className="form-field">
            <span>Role</span>
            <input type="text" value={user.role} readOnly aria-readonly="true" className="is-readonly" />
          </label>
        </div>
        {error && <div className="field-error" role="alert">{error}</div>}
        <div className="form-actions">
          {status && <span className="form-ok" role="status">{status}</span>}
          <button type="submit" className="btn-primary">Save changes</button>
        </div>
      </form>

      <form className="card form-card" onSubmit={savePassword} noValidate>
        <h2>Change password</h2>
        <div className="form-grid">
          <label className="form-field">
            <span>Current password</span>
            <input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          </label>
          <span className="only-desktop-block" />
          <label className="form-field">
            <span>New password</span>
            <input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          </label>
          <label className="form-field">
            <span>Confirm new password</span>
            <input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </label>
        </div>
        {pwError && <div className="field-error" role="alert">{pwError}</div>}
        <div className="form-actions">
          {pwStatus && <span className="form-ok" role="status">{pwStatus}</span>}
          <button type="submit" className="btn-outline btn-pad">Update password</button>
        </div>
      </form>

    </div>
  );
}

// Change or remove the profile picture. The photo is cropped to a square and
// shrunk to 256 x 256 here, before it's uploaded.
const MAX_FILE_MB = 10;
function PhotoControls({ hasPhoto, onUpload, onRemove }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function choose(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // the same file can be picked again
    if (!file) return;
    setError('');
    if (!/^image\/(jpeg|png|webp|gif|heic|heif)$/i.test(file.type) && !/\.(jpe?g|png|webp|gif)$/i.test(file.name)) {
      return setError('Choose a photo (JPEG, PNG or WebP).');
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) return setError(`Choose a photo under ${MAX_FILE_MB} MB.`);
    setBusy(true);
    try {
      await onUpload(await squareJpeg(file, 256));
    } catch (err) {
      setError(err.message || 'That photo couldn’t be used. Try another.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError('');
    try {
      await onRemove();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="photo-controls">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={choose} aria-label="Profile picture file" />
      <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? 'Saving…' : hasPhoto ? 'Change photo' : 'Add photo'}
      </button>
      {hasPhoto && (
        <button type="button" className="btn-inline" disabled={busy} onClick={remove}>
          Remove photo
        </button>
      )}
      {error && (
        <div className="field-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}

// Center-crops an image file to a square and returns a JPEG data URL of size x size.
function squareJpeg(file, size) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; // transparent PNGs get a white background
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That photo couldn’t be opened. Try a JPEG or PNG.'));
    };
    img.src = url;
  });
}
