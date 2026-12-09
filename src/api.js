// Small wrapper around fetch for the RushHourParkingSystem API. The login cookie is httpOnly,
// so the browser sends it automatically and JavaScript never sees it.

/**
 * @description
 * Custom error class for API errors.
 * Includes the HTTP status code along with the error message.
 * 
 * @extends Error
 * @param {string} message - The error message.
 * @param {number} status - The HTTP status code.
 * @returns {ApiError} An instance of the ApiError class.
 */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/**
 * @description
 * Wrapper function for making API requests to the RushHourParkingSystem API.
 * Handles the request, response, and error handling.
 * 
 * @param {string} path - The API path to request.
 * @param {Object} [options] - Additional options for the request.
 * @param {string} [options.method='GET'] - The HTTP method for the request.
 * @param {Object} [options.body] - The request body for the request.
 * @returns {Promise<any>} A promise that resolves with the response data.
 * @throws {ApiError} Throws an ApiError if the request fails or the server is unreachable.
 */
export async function api(path, { method = 'GET', body } = {}) {
  let res; // Variable to store the fetch response.
  try {
    // Attempt to make the API request.
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the server. Is the API running?", 0);
  }
  // Parse the response data, handling 204 No Content and potential JSON parsing errors.
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  // Check if the response is not OK and throw an ApiError with the appropriate message.
  if (!res.ok) {
    const fallback = res.status >= 500 ? "Can't reach the server. Is the API running?" : `Request failed (${res.status}).`;
    throw new ApiError(data?.error || fallback, res.status);
  }
  // Return the parsed response data.
  return data;
}
