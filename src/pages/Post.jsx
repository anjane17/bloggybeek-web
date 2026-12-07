import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { renderMd } from '../md';
import { useApp } from '../store';
import { BlogRow, BookmarkButton, Byline, ConfirmDialog, Cover, FollowButton, HexAvatar, Icon, Problem, Skeleton, Tag, useGate, useTitle } from '../ui';
import { authorId, authorOf, created, fmtDate } from '../utils';

function Comments({ postId, ownerId }) {
  const { user, toast, bumpComments } = useApp();
  const [list, setList] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    setList(null);
    api.comments(postId).then((l) => live && setList(l)).catch(() => live && setList([]));
    return () => { live = false; };
  }, [postId]);

  const submit = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    try {
      const { comment } = await api.addComment(postId, t);
      const next = [...(list || []), comment];
      setList(next);
      bumpComments(postId, next.length);
      setText('');
      toast('Comment posted.');
    } catch (err) { toast(err.message, 'err'); }
    setBusy(false);
  };
  const remove = async (c) => {
    try {
      await api.removeComment(postId, c._id);
      const next = list.filter((x) => x._id !== c._id);
      setList(next);
      bumpComments(postId, next.length);
    } catch (err) { toast(err.message, 'err'); }
  };

  return (
    <section id="comments" className="comments" aria-labelledby="c-h">
      <h2 id="c-h" className="small-h">{list === null ? 'Comments' : `${list.length} ${list.length === 1 ? 'comment' : 'comments'}`}</h2>
      {user ? (
        <form onSubmit={submit}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Add a comment" aria-label="Add a comment" />
          <div className="comment-bar"><small>{text.length}/500</small><button className="btn sm" disabled={!text.trim() || busy}>{busy ? 'Posting…' : 'Post comment'}</button></div>
        </form>
      ) : <p className="muted"><Link to="/login" state={{ from: location.pathname }}>Log in</Link> to join the conversation.</p>}
      {list === null && <p className="muted">Loading comments…</p>}
      <ul>
        {[...(list || [])].reverse().map((c) => (
          <li key={c._id}>
            <HexAvatar name={c.user?.username || '?'} uid={c.user?._id} size={32} />
            <div>
              <div className="c-meta"><Link to={`/u/${c.user?._id}`}>{c.user?.username || 'Someone'}</Link><span>{fmtDate(c.createdAt)}</span>
                {user && (user._id === c.user?._id || user._id === ownerId) && <button className="link" onClick={() => remove(c)}>Delete</button>}
              </div>
              <p>{c.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Post() {
  const { id } = useParams();
  const nav = useNavigate();
  const gate = useGate();
  const { blogs, status, user, removeBlog, toggleLike, toast } = useApp();
  const fromList = blogs.find((b) => b._id === id);
  const [fetched, setFetched] = useState(null);
  const [err, setErr] = useState(null);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setErr(null);
    if (fromList || status === 'loading') return;
    api.blog(id).then(setFetched).catch(setErr);
  }, [id, fromList, status]);

  const blog = fromList || fetched;
  useTitle(blog?.title);
  const html = useMemo(() => renderMd(blog?.description), [blog?.description]);

  if (err) return <div className="wrap narrow"><Problem error={err} /><p><Link to="/">Back to all stories</Link></p></div>;
  if (!blog) return <div className="wrap narrow"><Skeleton rows={1} /></div>;

  // The single-blog endpoint doesn't populate the writer, so borrow it from the list.
  const author = authorOf(blog) || blogs.map(authorOf).find((u) => u && u._id === authorId(blog));
  const full = { ...blog, user: author || blog.user };
  const mine = user && user._id === authorId(blog);
  const more = blogs.filter((b) => b._id !== blog._id && authorId(b) === authorId(blog)).slice(0, 3);
  const likes = blog.likes || [];
  const liked = !!user && likes.includes(user._id);
  const nComments = blog.commentCount || 0;

  const del = async () => {
    setBusy(true);
    try {
      await removeBlog(blog._id);
      toast('Deleted.');
      nav('/me', { replace: true });
    } catch (e) {
      toast(e.message, 'err');
      setBusy(false);
      setAsk(false);
    }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast('Link copied.'); }
    catch { toast("Couldn't copy the link.", 'err'); }
  };

  return (
    <article>
      <header className="wrap post-head">
        <Tag tag={blog.tag} />
        <h1>{blog.title}</h1>
        <div className="post-meta">
          <div className="post-by"><Byline blog={full} /><FollowButton writerId={authorId(blog)} /></div>
          {mine && (
            <div className="owner">
              <Link className="btn ghost sm" to={`/write/${blog._id}`}>Edit</Link>
              <button className="btn ghost sm danger-text" onClick={() => setAsk(true)}>Delete</button>
            </div>
          )}
        </div>
      </header>
      <div className="wrap wide"><Cover blog={blog} className="post-cover" /></div>
      <div className="wrap prose">
        <div className="reactions">
          <button type="button" className={`icon-btn${liked ? ' on' : ''}`} aria-pressed={liked} aria-label={liked ? 'Unlike' : 'Like'} onClick={gate(() => toggleLike(blog._id))}>
            <Icon name="heart" filled={liked} /><span>{likes.length}</span>
          </button>
          <a className="icon-btn" href="#comments" aria-label="Go to comments"><Icon name="comment" /><span>{nComments}</span></a>
          <BookmarkButton postId={blog._id} label />
          <button type="button" className="icon-btn" onClick={copy}><Icon name="link" /><span>Copy link</span></button>
        </div>
        <div className="md" dangerouslySetInnerHTML={{ __html: html }} />
      </div>

      <footer className="wrap prose post-foot">
        <p className="muted">Published {fmtDate(created(blog))}{author ? ` by ${author.username}` : ''}.</p>
        <Comments postId={blog._id} ownerId={authorId(blog)} />
        {more.length > 0 && (
          <>
            <h2 className="small-h">More from {author?.username || 'this writer'}</h2>
            {more.map((b) => <BlogRow key={b._id} blog={b} />)}
          </>
        )}
        <p><Link to="/">Back to all stories</Link></p>
      </footer>

      <ConfirmDialog open={ask} busy={busy} title="Delete this story?" confirmLabel="Delete story"
        body="It will be removed for every reader. This can't be undone." onConfirm={del} onCancel={() => !busy && setAsk(false)} />
    </article>
  );
}
