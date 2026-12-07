import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from './store';
import { authorOf, created, excerpt, fmtDate, readTime, tint } from './utils';

const PATHS = {
  heart: 'M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 8.4 5.5c1.5 0 2.8.8 3.6 2 .8-1.2 2.1-2 3.6-2A4.4 4.4 0 0 1 20 9.9c0 5.9-8 10.6-8 10.6z',
  comment: 'M4 5h16v11H9l-5 4z',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  sun: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
};
export const Icon = ({ name, filled = false, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

export const Logo = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <path d="M8 2h16l8 14-8 14H8L0 16z" fill="#FFC53D" />
    <path d="M3 11h26M3 21h26" stroke="#1D2433" strokeWidth="3" />
  </svg>
);

export const HexAvatar = ({ name = '?', uid, size = 28 }) => {
  const { users } = useApp();
  const src = uid && users[uid]?.avatar;
  const [bg, fg] = tint(name);
  return (
    <span className="hexavatar" style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.44 }} aria-hidden="true">
      {src ? <img src={src} alt="" /> : name[0]?.toUpperCase()}
    </span>
  );
};

export function Tag({ tag, link = true }) {
  if (!tag) return null;
  const [bg, fg] = tint(tag);
  const style = { background: bg, color: fg };
  return link
    ? <Link className="tag" style={style} to={`/?tag=${encodeURIComponent(tag)}`}>{tag}</Link>
    : <span className="tag" style={style}>{tag}</span>;
}

// Image with a generated fallback so a broken link never leaves a hole in the layout.
export function Cover({ blog, className = '' }) {
  const [bad, setBad] = useState(false);
  const [bg, fg] = tint(blog.tag || blog.title || '');
  if (!blog.image || bad) {
    return <div className={`cover fallback ${className}`} style={{ background: bg, color: fg }} aria-hidden="true">{(blog.title || '?')[0]}</div>;
  }
  return <img className={`cover ${className}`} src={blog.image} alt="" loading="lazy" onError={() => setBad(true)} />;
}

// Wrap an action that needs an account: logged-out people are sent to log in first.
export function useGate() {
  const { user, toast } = useApp();
  const nav = useNavigate();
  const { pathname } = useLocation();
  return (fn) => (...args) => {
    if (!user) { toast('Log in to do that.'); nav('/login', { state: { from: pathname } }); return; }
    fn(...args);
  };
}

export function Byline({ blog, full = true }) {
  const a = authorOf(blog);
  const name = a?.username || 'A BloggyBeek writer';
  const who = <><HexAvatar name={name} uid={a?._id} size={26} />{name}</>;
  return (
    <div className="by">
      <span className="by-name">{a ? <Link to={`/u/${a._id}`}>{who}</Link> : who}</span>
      <span>{fmtDate(created(blog))}</span>
      {full && <span>{readTime(blog.description)} min read</span>}
    </div>
  );
}

export function BookmarkButton({ postId, label = false }) {
  const { user, account, toggleBookmark } = useApp();
  const gate = useGate();
  const saved = !!user && account.bookmarks.includes(postId);
  return (
    <button type="button" className={`icon-btn${saved ? ' on' : ''}`} aria-pressed={saved}
      aria-label={saved ? 'Remove from saved' : 'Save for later'} onClick={gate(() => toggleBookmark(postId))}>
      <Icon name="bookmark" filled={saved} />{label && <span>{saved ? 'Saved' : 'Save'}</span>}
    </button>
  );
}

export function FollowButton({ writerId }) {
  const { user, account, toggleFollow } = useApp();
  const gate = useGate();
  if (!writerId || user?._id === writerId) return null;
  const on = !!user && account.following.includes(writerId);
  return (
    <button type="button" className={`btn sm${on ? ' ghost' : ''}`} aria-pressed={on} onClick={gate(() => toggleFollow(writerId))}>
      {on ? 'Following' : 'Follow'}
    </button>
  );
}

export function BlogRow({ blog }) {
  const likes = (blog.likes || []).length;
  const comments = blog.commentCount || 0;
  return (
    <article className="row">
      <div className="row-main">
        <Tag tag={blog.tag} />
        <h3><Link to={`/post/${blog._id}`}>{blog.title}</Link></h3>
        <p>{excerpt(blog.description)}</p>
        <div className="row-foot">
          <Byline blog={blog} />
          <div className="row-actions">
            {likes > 0 && <span title="Likes"><Icon name="heart" size={16} />{likes}</span>}
            {comments > 0 && <span title="Comments"><Icon name="comment" size={16} />{comments}</span>}
            <BookmarkButton postId={blog._id} />
          </div>
        </div>
      </div>
      <Link className="row-thumb" to={`/post/${blog._id}`} tabIndex={-1} aria-hidden="true">
        <Cover blog={blog} />
      </Link>
    </article>
  );
}

/* Honeycomb: the latest covers as hexagons. Positions are % of a 95 x 82.25 grid. */
const CELLS = [[0, 16.45], [28.5, 0], [28.5, 32.9], [57, 16.45], [57, 49.35]];
export function Honeycomb({ blogs }) {
  const pos = (i) => ({ left: `${(CELLS[i][0] / 95) * 100}%`, top: `${(CELLS[i][1] / 82.25) * 100}%`, '--i': i });
  const pics = blogs.slice(0, 3);
  return (
    <div className="honeycomb">
      <div className="hex white" style={pos(0)}>
        <b>{blogs.length}</b><span>{blogs.length === 1 ? 'story' : 'stories'} so far</span>
      </div>
      {[0, 1, 2].map((n) => {
        const b = pics[n];
        const i = n + 1;
        return b ? (
          <Link key={b._id} className="hex" style={pos(i)} to={`/post/${b._id}`} aria-label={b.title} title={b.title}>
            <Cover blog={b} />
          </Link>
        ) : (
          <Link key={n} className="hex tinted" style={{ ...pos(i), background: tint(String(n))[0] }} to="/write" aria-label="Write a story">+</Link>
        );
      })}
      <Link className="hex ink" style={pos(4)} to="/write">Write<br />yours</Link>
    </div>
  );
}

export const Skeleton = ({ rows = 4 }) => (
  <div aria-busy="true" aria-label="Loading stories">
    {Array.from({ length: rows }, (_, i) => (
      <div className="row" key={i}>
        <div className="row-main"><div className="skel" style={{ width: '18%', height: 16 }} /><div className="skel" style={{ width: '70%', height: 28, marginTop: 14 }} /><div className="skel" style={{ width: '95%', height: 14, marginTop: 14 }} /><div className="skel" style={{ width: '40%', height: 14, marginTop: 20 }} /></div>
        <div className="row-thumb skel" />
      </div>
    ))}
  </div>
);

export function Problem({ error, onRetry }) {
  return (
    <div className="notice">
      <h3>{error?.offline ? "Can't reach the server" : 'Something went wrong'}</h3>
      <p>{error?.message}</p>
      {error?.offline && <p>Start the backend with <code>npm run dev</code> in the BloggyBeek folder (it should listen on port 4000), then try again.</p>}
      {onRetry && <button className="btn" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="notice">
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel, busy, onConfirm, onCancel }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="dialog" onCancel={(e) => { e.preventDefault(); onCancel(); }}>
      <h3>{title}</h3>
      <p>{body}</p>
      <div className="actions">
        <button className="btn ghost" onClick={onCancel} disabled={busy}>Keep it</button>
        <button className="btn danger" onClick={onConfirm} disabled={busy}>{busy ? 'Deleting…' : confirmLabel}</button>
      </div>
    </dialog>
  );
}

export function useTitle(t) {
  useEffect(() => { document.title = t ? `${t} | BloggyBeek` : 'BloggyBeek'; }, [t]);
}
