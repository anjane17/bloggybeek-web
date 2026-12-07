import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../store';
import { BlogRow, ConfirmDialog, Cover, Empty, Problem, Skeleton, Tag, useTitle } from '../ui';
import { authorId, created, excerpt, fmtDate } from '../utils';

export default function Mine() {
  useTitle('My stories');
  const { user, blogs, status, error, load, removeBlog, toast, db, account, deleteDraft } = useApp();
  const [sp, setSp] = useSearchParams();
  const tab = ['drafts', 'saved'].includes(sp.get('tab')) ? sp.get('tab') : 'published';
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const mine = blogs.filter((b) => authorId(b) === user._id);
  const drafts = db.drafts[user._id] || [];
  const savedIds = account.bookmarks;
  const saved = blogs.filter((b) => savedIds.includes(b._id));

  const del = async () => {
    setBusy(true);
    try { await removeBlog(target._id); toast('Deleted.'); }
    catch (e) { toast(e.message, 'err'); }
    setBusy(false);
    setTarget(null);
  };
  const tabs = [['published', 'Published', mine.length], ['drafts', 'Drafts', drafts.length], ['saved', 'Saved', saved.length]];

  return (
    <div className="wrap narrow">
      <div className="feed-head">
        <h1 className="page-h">My stories</h1>
        <Link className="btn" to="/write">Write a story</Link>
      </div>
      <p className="muted">Signed in as <Link to={`/u/${user._id}`}>{user.username}</Link> ({user.email}).</p>
      <div className="tabs" role="tablist">
        {tabs.map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setSp(k === 'published' ? {} : { tab: k }, { replace: true })}>{label} <small>{n}</small></button>
        ))}
      </div>

      {tab === 'published' && <>
        {status === 'loading' && <Skeleton rows={2} />}
        {status === 'error' && <Problem error={error} onRetry={load} />}
        {status === 'ready' && mine.length === 0 && (
          <Empty title="You haven't published anything yet" action={<Link className="btn" to="/write">Write your first story</Link>}>A few paragraphs is plenty to start.</Empty>
        )}
        {mine.map((b) => (
          <article className="row mine" key={b._id}>
            <div className="row-main">
              <Tag tag={b.tag} link={false} />
              <h3><Link to={`/post/${b._id}`}>{b.title}</Link></h3>
              <p>{excerpt(b.description, 120)}</p>
              <div className="by"><span>{fmtDate(created(b))}</span></div>
              <div className="owner">
                <Link className="btn ghost sm" to={`/write/${b._id}`}>Edit</Link>
                <button className="btn ghost sm danger-text" onClick={() => setTarget(b)}>Delete</button>
              </div>
            </div>
            <Link className="row-thumb" to={`/post/${b._id}`} tabIndex={-1} aria-hidden="true"><Cover blog={b} /></Link>
          </article>
        ))}
      </>}

      {tab === 'drafts' && <>
        {drafts.length === 0 && <Empty title="No drafts" action={<Link className="btn" to="/write">Start writing</Link>}>Use "Save draft" in the editor to keep a story for later. Drafts stay in this browser.</Empty>}
        {drafts.map((d) => (
          <article className="row draft" key={d.id}>
            <div className="row-main">
              <h3><Link to={`/write?draft=${d.id}`}>{d.title || 'Untitled draft'}</Link></h3>
              <p>{excerpt(d.description, 120) || 'No text yet.'}</p>
              <div className="by"><span>Saved {fmtDate(d.updated)}</span></div>
              <div className="owner">
                <Link className="btn ghost sm" to={`/write?draft=${d.id}`}>Continue writing</Link>
                <button className="btn ghost sm danger-text" onClick={() => { deleteDraft(d.id); toast('Draft deleted.'); }}>Delete draft</button>
              </div>
            </div>
          </article>
        ))}
      </>}

      {tab === 'saved' && <>
        {saved.length === 0 && <Empty title="Nothing saved yet" action={<Link className="btn" to="/">Browse stories</Link>}>Tap the bookmark on any story to keep it here.</Empty>}
        {saved.map((b) => <BlogRow key={b._id} blog={b} />)}
      </>}

      <ConfirmDialog open={!!target} busy={busy} title="Delete this story?" confirmLabel="Delete story"
        body={target ? `"${target.title}" will be removed for every reader. This can't be undone.` : ''}
        onConfirm={del} onCancel={() => !busy && setTarget(null)} />
    </div>
  );
}
