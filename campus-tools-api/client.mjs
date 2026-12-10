// Supply the same persisted token after reopening the app. This module has no UI dependencies.
export function createToolsClient({ baseUrl = 'http://127.0.0.1:3003', token } = {}) {
  async function request(path, method = 'GET', body) {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}${path}`, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    if (response.status === 204) return undefined;
    const result = await response.json();
    if (!response.ok) {
      const error = new Error(result.error ?? `HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return result;
  }
  return {
    health: () => request('/health'),
    createVisitor: () => request('/visitors', 'POST', {}),
    pointTypes: () => request('/point-types'),
    getPreferences: () => request('/preferences'),
    savePreferences: patch => request('/preferences', 'PATCH', patch),
    listBookmarks: () => request('/bookmarks'),
    saveBookmark: place => request('/bookmarks', 'POST', place),
    removeBookmark: id => request(`/bookmarks/${encodeURIComponent(id)}`, 'DELETE'),
    listReports: () => request('/reports'),
    submitReport: report => request('/reports', 'POST', report),
    withdrawReport: id => request(`/reports/${encodeURIComponent(id)}`, 'DELETE'),
  };
}
