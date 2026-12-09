import { initials } from '../auth.jsx';

// A person's round picture, or their initials when they haven't added one.
// `size`: '' (36px), 'lg' (44px) or 'xl' (64px), matching the .avatar styles.
export default function Avatar({ user, size = '', src }) {
  const url = src ?? user?.avatarUrl;
  const cls = `avatar${size ? ` avatar-${size}` : ''}`;
  if (url) return <img className={`${cls} avatar-img`} src={url} alt="" aria-hidden="true" />;
  return (
    <span className={cls} aria-hidden="true">
      {initials(user?.displayName || user?.name)}
    </span>
  );
}
