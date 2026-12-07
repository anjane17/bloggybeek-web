import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api';
import { created, uid } from './utils';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const newestFirst = (list) => [...list].sort((a, b) => new Date(created(b)) - new Date(created(a)));
const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
const ids = (a) => (a || []).map(String);
const NO_ACCOUNT = { bookmarks: [], following: [] };

/* Likes, comments, saved stories, follows and profiles live on the server, so every user sees the
   same data. Only drafts stay in this browser (they are private and unfinished). */
export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return localStorage.getItem('bb_token') ? JSON.parse(localStorage.getItem('bb_user')) : null; } catch { return null; }
  });
  const [account, setAccount] = useState(NO_ACCOUNT);   // my saved stories and who I follow
  const [users, setUsers] = useState({});               // id -> { username, bio, avatar, followers }
  const [blogs, setBlogs] = useState([]);
  const [status, setStatus] = useState('loading');      // loading | ready | error
  const [error, setError] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [theme, setTheme] = useState(() => localStorage.getItem('bb_theme') || '');
  const [drafts, setDrafts] = useState(() => {
    try { return JSON.parse(localStorage.getItem('bb_drafts')) || {}; } catch { return {}; }
  });

  useEffect(() => { localStorage.setItem('bb_drafts', JSON.stringify(drafts)); }, [drafts]);
  useEffect(() => {
    const r = document.documentElement;
    if (theme) r.dataset.theme = theme; else delete r.dataset.theme;
  }, [theme]);

  const toast = useCallback((msg, kind = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const load = useCallback(async () => {
    try {
      setBlogs(newestFirst(await api.blogs()));
      setError(null);
      setStatus('ready');
    } catch (e) {
      setError(e);
      setStatus('error');
    }
  }, []);
  const loadUsers = useCallback(async () => {
    try { setUsers(Object.fromEntries((await api.users()).map((u) => [u._id, u]))); } catch { /* keep what we have */ }
  }, []);
  const loadAccount = useCallback(async () => {
    if (!localStorage.getItem('bb_token')) return;
    try {
      const u = await api.me();
      setAccount({ bookmarks: ids(u.bookmarks), following: ids(u.following) });
    } catch { /* a 401 is handled by the session-expired listener */ }
  }, []);

  useEffect(() => { load(); loadUsers(); }, [load, loadUsers]);
  useEffect(() => { if (user) loadAccount(); else setAccount(NO_ACCOUNT); }, [user?._id, loadAccount]); // eslint-disable-line

  // Coming back to the tab: fetch what other people did meanwhile (at most every 15 s).
  useEffect(() => {
    let last = Date.now();
    const onFocus = () => {
      if (Date.now() - last < 15000) return;
      last = Date.now();
      load(); loadUsers(); loadAccount();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load, loadUsers, loadAccount]);

  const signIn = (u, token) => {
    const safe = { _id: u._id, username: u.username, email: u.email };
    localStorage.setItem('bb_user', JSON.stringify(safe));
    localStorage.setItem('bb_token', token);
    setAccount({ bookmarks: ids(u.bookmarks), following: ids(u.following) });
    setUser(safe);
    loadUsers();
  };
  const signOut = () => {
    localStorage.removeItem('bb_user'); localStorage.removeItem('bb_token');
    setUser(null); setAccount(NO_ACCOUNT);
  };

  // The API rejected our token (expired or invalid): log out and say why.
  useEffect(() => {
    const onExpired = () => { signOut(); toast('Your session expired. Please log in again.', 'err'); };
    window.addEventListener('bb:unauthorized', onExpired);
    return () => window.removeEventListener('bb:unauthorized', onExpired);
  }, [toast]);

  const isDark = (theme || (prefersDark() ? 'dark' : 'light')) === 'dark';
  const toggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    localStorage.setItem('bb_theme', next);
    setTheme(next);
  };

  const removeBlog = async (id) => {
    await api.remove(id);
    setBlogs((l) => l.filter((b) => b._id !== id));
    setAccount((a) => ({ ...a, bookmarks: a.bookmarks.filter((x) => x !== id) }));
  };

  /* Server-backed actions. Each updates the screen straight away and undoes it if the server says no. */
  const me = user?._id;
  const flip = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const toggleLike = async (blogId) => {
    const apply = () => setBlogs((l) => l.map((b) => (b._id === blogId ? { ...b, likes: flip(ids(b.likes), me) } : b)));
    apply();
    try {
      const r = await api.like(blogId);
      setBlogs((l) => l.map((b) => (b._id === blogId ? { ...b, likes: ids(r.likes) } : b)));
    } catch (e) { apply(); toast(e.message, 'err'); }
  };
  const toggleBookmark = async (blogId) => {
    const apply = () => setAccount((a) => ({ ...a, bookmarks: flip(a.bookmarks, blogId) }));
    apply();
    try {
      const r = await api.bookmark(blogId);
      setAccount((a) => ({ ...a, bookmarks: ids(r.bookmarks) }));
    } catch (e) { apply(); toast(e.message, 'err'); }
  };
  const toggleFollow = async (writerId) => {
    const apply = () => setAccount((a) => ({ ...a, following: flip(a.following, writerId) }));
    apply();
    try {
      const r = await api.follow(writerId);
      setAccount((a) => ({ ...a, following: ids(r.followingIds) }));
      setUsers((m) => (m[writerId] ? { ...m, [writerId]: { ...m[writerId], followers: r.followers } } : m));
    } catch (e) { apply(); toast(e.message, 'err'); }
  };
  const saveProfile = async (p) => {
    const u = await api.saveProfile(p);
    setUsers((m) => ({ ...m, [me]: { ...m[me], _id: me, username: u.username, bio: u.bio || '', avatar: u.avatar || '' } }));
  };
  const bumpComments = (blogId, n) => setBlogs((l) => l.map((b) => (b._id === blogId ? { ...b, commentCount: n } : b)));

  const saveDraft = (draft) => {
    const id = draft.id || uid();
    setDrafts((d) => ({ ...d, [me]: [{ ...draft, id, updated: new Date().toISOString() }, ...(d[me] || []).filter((x) => x.id !== id)] }));
    return id;
  };
  const deleteDraft = (id) => setDrafts((d) => ({ ...d, [me]: (d[me] || []).filter((x) => x.id !== id) }));

  return (
    <Ctx.Provider value={{
      user, signIn, signOut, blogs, status, error, load, toast, removeBlog, users, account,
      toggleLike, toggleBookmark, toggleFollow, saveProfile, bumpComments,
      db: { drafts }, saveDraft, deleteDraft, isDark, toggleTheme,
    }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.msg}</div>)}
      </div>
    </Ctx.Provider>
  );
}
