// Small wrapper around fetch for the RushHourParkingSystem API. The login cookie is httpOnly,
// so the browser sends it automatically and JavaScript never sees it.

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// Called when the server says the sign-in ended (401) on a request that needed it.
let onSignedOut = null;
export function setSignedOutHandler(fn) {
  onSignedOut = fn;
}

// `background: true` marks requests the page makes on its own (the regular
// refresh), so the server doesn't count them as the person being active.
export async function api(path, { method = 'GET', body, background = false } = {}) {
  let res;
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (background) headers['X-Background'] = '1';
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the server. Is the API running?", 0);
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const fallback = res.status >= 500 ? "Can't reach the server. Is the API running?" : `Request failed (${res.status}).`;
    if (res.status === 401 && onSignedOut && !path.startsWith('/auth/')) onSignedOut(data?.error);
    throw new ApiError(data?.error || fallback, res.status);
  }
  return data;
}
