import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../store';
import { BlogRow, Empty, FollowButton, HexAvatar, Honeycomb, Problem, Skeleton, useTitle } from '../ui';
import { authorId, authorOf } from '../utils';

const PAGE = 6;

export default function Home() {
  useTitle('');
  const { blogs, status, error, load, user, account } = useApp();
  const [sp, setSp] = useSearchParams();
  const tag = sp.get('tag') || '';
  const q = sp.get('q') || '';
  const feed = sp.get('feed') === 'following' && user ? 'following' : 'all';
  const set = (k, v) => setSp((prev) => { const n = new URLSearchParams(prev); v ? n.set(k, v) : n.delete(k); return n; }, { replace: true });

  // Search box: type freely, the filter follows 250 ms after you stop.
  const [term, setTerm] = useState(q);
  useEffect(() => { setTerm(q); }, [q]);
  useEffect(() => {
    const t = setTimeout(() => { if (term !== q) set('q', term); }, 250);
    return () => clearTimeout(t);
  }, [term]); // eslint-disable-line

  const follows = user ? account.following : [];

  const tags = useMemo(() => {
    const m = {};
    blogs.forEach((b) => b.tag && (m[b.tag] = (m[b.tag] || 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [blogs]);

  const writers = useMemo(() => {
    const m = {};
    blogs.forEach((b) => { const a = authorOf(b); if (a) m[a._id] = { id: a._id, name: a.username, n: (m[a._id]?.n || 0) + 1 }; });
    return Object.values(m).sort((a, b) => b.n - a.n).slice(0, 5);
  }, [blogs]);

  const list = useMemo(() => {
    const needle = q.toLowerCase();
    return blogs.filter((b) =>
      (!tag || b.tag === tag) &&
      (feed === 'all' || follows.includes(authorId(b))) &&
      (!needle || `${b.title} ${b.description} ${authorOf(b)?.username || ''}`.toLowerCase().includes(needle)));
  }, [blogs, tag, q, feed, follows]);

  // Infinite scroll: reveal more rows as the sentinel nears the viewport (button works too).
  const [shown, setShown] = useState(PAGE);
  const more = useRef(null);
  useEffect(() => { setShown(PAGE); }, [tag, q, feed]);
  useEffect(() => {
    const el = more.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown((n) => n + PAGE), { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, [shown, list.length]);

  // Free hosting puts the API to sleep when idle; say so instead of looking broken.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (status !== 'loading') { setSlow(false); return undefined; }
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, [status]);

  const clear = () => setSp({}, { replace: true });

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>Your stories, out in the open.</h1>
            <p className="lede">BloggyBeek is where people publish what they have learned, lived and made. Read something new today, or write your own in a few minutes.</p>
            <div className="cta">
              <a className="btn" href="#stories">Start reading</a>
              <Link className="btn ghost" to="/write">Write a story</Link>
            </div>
          </div>
          <Honeycomb blogs={blogs} />
        </div>
      </section>

      <div className="wrap feed" id="stories">
        <div>
          <div className="feed-head">
            <h2>{tag ? `Stories tagged ${tag}` : feed === 'following' ? 'From writers you follow' : 'Latest stories'}</h2>
            {(tag || q) && <button className="link" onClick={clear}>Clear filters</button>}
          </div>
          {user && (
            <div className="tabs" role="tablist" aria-label="Feed">
              <button role="tab" aria-selected={feed === 'all'} onClick={() => set('feed', '')}>All stories</button>
              <button role="tab" aria-selected={feed === 'following'} onClick={() => set('feed', 'following')}>Following</button>
            </div>
          )}
          {status === 'loading' && slow && <p className="notice-inline" role="status">Waking up the server. This can take up to a minute the first time.</p>}
          {status === 'loading' && <Skeleton />}
          {status === 'error' && <Problem error={error} onRetry={load} />}
          {status === 'ready' && list.length === 0 && (
            feed === 'following' && !q && !tag
              ? <Empty title="You're not following anyone yet">Follow a writer from the list on the side or from their profile, and their stories show up here.</Empty>
              : blogs.length === 0
                ? <Empty title="No stories yet" action={<Link className="btn" to="/write">Write the first one</Link>}>Be the first to publish on BloggyBeek.</Empty>
                : <Empty title="Nothing matches" action={<button className="btn" onClick={clear}>Show all stories</button>}>Try another word or a different topic.</Empty>
          )}
          {status === 'ready' && list.slice(0, shown).map((b) => <BlogRow key={b._id} blog={b} />)}
          {status === 'ready' && shown < list.length && (
            <div className="more" ref={more}>
              <button className="btn ghost" onClick={() => setShown((n) => n + PAGE)}>Load more stories</button>
              <small>Showing {shown} of {list.length}</small>
            </div>
          )}
        </div>

        <aside className="side">
          <label className="field">
            <span>Search</span>
            <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Title, text or writer" />
          </label>
          {tags.length > 0 && (
            <div className="side-block">
              <h3>Topics</h3>
              <ul className="topics">
                {tags.map(([t, n]) => (
                  <li key={t}>
                    <button className={t === tag ? 'on' : ''} aria-pressed={t === tag} onClick={() => set('tag', t === tag ? '' : t)}>
                      {t}<small>{n}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {writers.length > 0 && (
            <div className="side-block">
              <h3>Writers</h3>
              <ul className="writers">
                {writers.map((w) => (
                  <li key={w.id}>
                    <Link to={`/u/${w.id}`}><HexAvatar name={w.name} uid={w.id} size={30} /><span className="wname">{w.name}</span></Link>
                    <FollowButton writerId={w.id} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
