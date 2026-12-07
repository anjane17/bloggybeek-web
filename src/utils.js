export const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export const created = (b) =>
  b.date || (b._id ? new Date(parseInt(b._id.slice(0, 8), 16) * 1000).toISOString() : null);

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const wordCount = (t) => (t || '').trim().split(/\s+/).filter(Boolean).length;
export const readTime = (t) => Math.max(1, Math.round(wordCount(t) / 200));

// Strip markdown so previews read as plain text.
export const plain = (md = '') =>
  md.replace(/```[\s\S]*?```/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '').replace(/^>\s?/gm, '').replace(/^[-*+]\s+/gm, '').replace(/^\d+\.\s+/gm, '').replace(/[*_`~]/g, '');

export const excerpt = (t, n = 180) => {
  const s = plain(t).replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;
};

// Pastel background / dark text pairs, picked deterministically from a string.
const PAIRS = [
  ['#FFE3A3', '#6B4300'], ['#CDEBDD', '#1B5039'], ['#DAD6F7', '#33288A'],
  ['#FAD4D4', '#802828'], ['#CFE4F7', '#1B4A74'], ['#EBDDF5', '#53296F'],
];
export const tint = (s = '') => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PAIRS[h % PAIRS.length];
};

// The list endpoint populates `user`; the single-blog endpoint does not.
export const authorOf = (b) => (b && b.user && typeof b.user === 'object' ? b.user : null);
export const authorId = (b) => (b?.user && typeof b.user === 'object' ? b.user._id : b?.user);

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
