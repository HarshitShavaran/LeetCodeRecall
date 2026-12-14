async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  getMe: () => request('/api/auth/me'),
  getAuthProviders: () => request('/api/auth/providers'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  updateAutopilot: (body) =>
    request('/api/user/autopilot', { method: 'PATCH', body: JSON.stringify(body) }),
  triggerSync: () => request('/api/sync/trigger', { method: 'POST' }),
  getSyncStatus: () => request('/api/sync/status'),
  getDueCards: () => request('/api/cards/due'),
  getAllCards: () => request('/api/cards'),
  startTimer: (cardId) => request(`/api/cards/${cardId}/start-timer`, { method: 'POST' }),
  reviewCard: (cardId, body) =>
    request(`/api/cards/${cardId}/review`, { method: 'POST', body: JSON.stringify(body) }),
  saveNotes: (cardId, notes) =>
    request(`/api/cards/${cardId}/notes`, { method: 'PATCH', body: JSON.stringify({ notes }) }),
  getHeatmap: () => request('/api/analytics/heatmap'),
  getForecast: () => request('/api/analytics/forecast'),
};
