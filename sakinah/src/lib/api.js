/**
 * The API client.
 *
 * The app ships as a static bundle that works with no server at all, so every
 * call here is optional: `isApiConfigured()` is false until VITE_API_URL is
 * set at build time, and callers fall back to local storage. When it is set,
 * requests carry the session cookie and the server decides who the user is.
 */

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export function isApiConfigured() {
  return BASE.length > 0;
}

/** Builds a query string from the values that are actually set. */
function qs(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export class ApiError extends Error {
  constructor(status, message, details, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    // The server's machine-readable reason, so a screen can answer in the
    // reader's language instead of printing the server's English sentence.
    this.code = code;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  if (!isApiConfigured()) throw new ApiError(0, 'The server is not connected in this build');
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server');
  }
  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error?.message ?? `Request failed (${response.status})`,
      payload?.error?.details,
      payload?.error?.code,
    );
  }
  return payload;
}

export const api = {
  /* ---- account ---------------------------------------------------------- */
  /** null when the server does not recognise a session (signed out). */
  async me() {
    try {
      return await request('/auth/me');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },
  register: (input) => request('/auth/register', { method: 'POST', body: input }),
  verifyEmail: (input) => request('/auth/verify-email', { method: 'POST', body: input }),
  resendVerification: (input) => request('/auth/resend-verification', { method: 'POST', body: input }),
  login: (input) => request('/auth/login', { method: 'POST', body: input }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  updateProfile: (input) => request('/auth/me', { method: 'PATCH', body: input }),
  changePassword: (input) => request('/auth/change-password', { method: 'POST', body: input }),
  forgotPassword: (input) => request('/auth/forgot-password', { method: 'POST', body: input }),
  resetPassword: (input) => request('/auth/reset-password', { method: 'POST', body: input }),

  /* ---- favourites ------------------------------------------------------- */
  listFavourites: () => request('/users/me/favourites'),
  addFavourite: (type, id) => request(`/users/me/favourites/${type}`, { method: 'POST', body: { id } }),
  removeFavourite: (type, id) => request(`/users/me/favourites/${type}/${id}`, { method: 'DELETE' }),
  mergeFavourites: (items) => request('/users/me/favourites/merge', { method: 'POST', body: { items } }),

  /* ---- search ------------------------------------------------------------ */
  /** One query across the Quran, hadith, tafsir and azkar (FR-12). */
  search: (q, limit) => request(`/search${qs({ q, limit })}`),

  /* ---- notifications ---------------------------------------------------- */
  notifications: () => request('/users/me/notifications'),
  markNotificationRead: (id) => request(`/users/me/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request('/users/me/notifications/read-all', { method: 'POST' }),

  /* ---- competitions ----------------------------------------------------- */
  competitions: () => request('/competitions'),
  competition: (slug) => request(`/competitions/${slug}`),
  competitionMe: (slug) => request(`/competitions/${slug}/me`),
  registerForCompetition: (slug) => request(`/competitions/${slug}/register`, { method: 'POST' }),
  submitEntry: (slug, body) => request(`/competitions/${slug}/submissions`, { method: 'POST', body }),
  leaderboard: (slug) => request(`/competitions/${slug}/leaderboard`),

  /* ---- tafsir ----------------------------------------------------------- */
  tafsirBooks: () => request('/tafsir/books'),
  tafsirSurah: (slug, surah) => request(`/tafsir/${slug}/${surah}`),

  /* ---- azkar ------------------------------------------------------------ */
  azkarCategories: () => request('/azkar/categories'),
  azkarCategory: (slug) => request(`/azkar/${slug}`),

  /* ---- admin ------------------------------------------------------------ */
  adminStats: () => request('/admin/stats'),
  reviewQueue: (page = 1, pageSize = 50) => request(`/admin/content-review${qs({ page, pageSize })}`),
  licenceSources: (status) => request(`/admin/licenses/sources${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  decideLicenceSource: (input) => request('/admin/licenses/sources/decision', { method: 'POST', body: input }),
  licences: (status, page = 1, pageSize = 50) => request(`/admin/licenses${qs({ status, page, pageSize })}`),
  updateLicence: (id, body) => request(`/admin/licenses/${id}`, { method: 'PATCH', body }),
  updateLicencesBulk: (body) => request('/admin/licenses/bulk', { method: 'POST', body }),
  publishContent: (type, id) => request(`/admin/content/${type}/${id}/publish`, { method: 'POST' }),
  authoringOptions: () => request('/admin/authoring/options'),
  authoredRows: (type, page = 1, pageSize = 20) => request(`/admin/authoring/${type}${qs({ page, pageSize })}`),
  createAuthored: (type, body) => request(`/admin/authoring/${type}`, { method: 'POST', body }),
  updateAuthored: (type, id, body) => request(`/admin/authoring/${type}/${id}`, { method: 'PATCH', body }),
  auditLogs: (page = 1, pageSize = 100) => request(`/admin/audit-logs${qs({ page, pageSize })}`),
  adminUsers: ({ q = '', filter = '', page = 1, pageSize = 50 } = {}) => {
    return request(`/admin/users${qs({ q, filter, page, pageSize })}`);
  },
  adminCompetitions: () => request('/admin/competitions'),
  createCompetition: (body) => request('/admin/competitions', { method: 'POST', body }),
  updateCompetition: (id, body) => request(`/admin/competitions/${id}`, { method: 'PATCH', body }),
  competitionEntries: (id) => request(`/admin/competitions/${id}/entries`),
  reviewSubmission: (id, body) => request(`/admin/submissions/${id}/review`, { method: 'POST', body }),
  finaliseCompetition: (id) => request(`/admin/competitions/${id}/finalise`, { method: 'POST' }),
};
