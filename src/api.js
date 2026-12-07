import { API } from './utils';

async function req(path, { method = 'GET', body, timeout = 60000 } = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  const token = localStorage.getItem('bb_token');
  try {
    const res = await fetch(API + path, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl.signal,
    });
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }
    // A token was sent and the server refused it: the session is over.
    if (res.status === 401 && token) window.dispatchEvent(new Event('bb:unauthorized'));
    if (res.status === 413) throw Object.assign(new Error('This story is too large for the server. Use a smaller photo or shorter text.'), { status: 413 });
    if (!res.ok) throw Object.assign(new Error(data?.message || `Request failed (${res.status})`), { status: res.status });
    return data;
  } catch (e) {
    if (e.name === 'AbortError') throw Object.assign(new Error('The server took too long to answer.'), { timeout: true });
    if (e instanceof TypeError) throw Object.assign(new Error(`Can't reach the server at ${API}.`), { offline: true });
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  blogs: () => req('/api/blog').then((d) => d.blogs || []),
  blog: (id) => req(`/api/blog/get-by-id/${id}`).then((d) => d.blogs),
  add: (b) => req('/api/blog/add-blog', { method: 'POST', body: b }),
  update: (id, b) => req(`/api/blog/update/${id}`, { method: 'PUT', body: b }),
  remove: (id) => req(`/api/blog/delete/${id}`, { method: 'DELETE' }),
  users: () => req('/api/user').then((d) => d.users || []),
  me: () => req('/api/user/me').then((d) => d.user),
  saveProfile: (b) => req('/api/user/me', { method: 'PUT', body: b }).then((d) => d.user),
  like: (id) => req(`/api/blog/${id}/like`, { method: 'POST' }),
  bookmark: (id) => req(`/api/user/bookmarks/${id}`, { method: 'POST' }),
  follow: (id) => req(`/api/user/${id}/follow`, { method: 'POST' }),
  comments: (id) => req(`/api/blog/${id}/comments`).then((d) => d.comments || []),
  addComment: (id, text) => req(`/api/blog/${id}/comments`, { method: 'POST', body: { text } }),
  removeComment: (id, cid) => req(`/api/blog/${id}/comments/${cid}`, { method: 'DELETE' }),
  login: (b) => req('/api/user/login', { method: 'POST', body: b }),
  signup: (b) => req('/api/user/signup', { method: 'POST', body: b }),
};
