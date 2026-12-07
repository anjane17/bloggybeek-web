import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { fileToDataUrl } from '../image';
import { renderMd } from '../md';
import { useApp } from '../store';
import { Cover, Problem, useTitle } from '../ui';
import { authorId, wordCount } from '../utils';

const TOPICS = ['Tech', 'Life', 'Travel', 'Food', 'Design', 'Health', 'Money', 'Fiction'];
const BLANK = { title: '', description: '', image: '', tag: '' };

export default function Write() {
  const { id } = useParams();
  const editing = Boolean(id);
  useTitle(editing ? 'Edit story' : 'Write a story');
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const draftId = sp.get('draft');
  const { user, blogs, status, load, toast, db, saveDraft, deleteDraft } = useApp();
  const existing = blogs.find((b) => b._id === id);
  const draft = draftId ? (db.drafts[user._id] || []).find((d) => d.id === draftId) : null;
  const [f, setF] = useState(BLANK);
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const ta = useRef(null);
  const fileRef = useRef(null);
  const on = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrs((x) => ({ ...x, [k]: undefined })); };

  useEffect(() => {
    if (existing) setF({ title: existing.title, description: existing.description, image: existing.image || '', tag: existing.tag || '' });
  }, [existing?._id]); // eslint-disable-line
  useEffect(() => {
    if (editing) return;
    setF(draft ? { title: draft.title, description: draft.description, image: draft.image || '', tag: draft.tag || '' } : BLANK);
  }, [draftId]); // eslint-disable-line

  if (editing && status === 'loading') return <div className="wrap narrow"><p className="muted">Loading your story…</p></div>;
  if (editing && !existing) return <div className="wrap narrow"><Problem error={new Error("We couldn't find that story.")} /></div>;
  if (editing && authorId(existing) !== user._id) return <div className="wrap narrow"><Problem error={new Error('You can only edit your own stories.')} /><Link to="/">Back to all stories</Link></div>;

  /* Markdown toolbar: wrap the selection, or prefix the current line. */
  const edit = (fn) => {
    const el = ta.current;
    const [s, e] = [el.selectionStart, el.selectionEnd];
    const { text, from, to } = fn(f.description, s, e);
    setF({ ...f, description: text });
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(from, to); });
  };
  const wrap = (a, b = a, ph = 'text') => edit((t, s, e) => {
    const sel = t.slice(s, e) || ph;
    return { text: t.slice(0, s) + a + sel + b + t.slice(e), from: s + a.length, to: s + a.length + sel.length };
  });
  const prefix = (p) => edit((t, s, e) => {
    const ls = t.lastIndexOf('\n', s - 1) + 1;
    return { text: t.slice(0, ls) + p + t.slice(ls), from: s + p.length, to: e + p.length };
  });
  const onKey = (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    if (e.key === 'b') { e.preventDefault(); wrap('**'); }
    if (e.key === 'i') { e.preventDefault(); wrap('*'); }
  };
  const tools = [
    ['B', 'Bold (Ctrl+B)', () => wrap('**')], ['I', 'Italic (Ctrl+I)', () => wrap('*')],
    ['H2', 'Heading', () => prefix('## ')], ['H3', 'Subheading', () => prefix('### ')],
    ['Quote', 'Quote', () => prefix('> ')], ['List', 'Bulleted list', () => prefix('- ')],
    ['Code', 'Code', () => wrap('`', '`', 'code')], ['Link', 'Link', () => wrap('[', '](https://)', 'link text')],
  ];

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const image = await fileToDataUrl(file);
      setF((x) => ({ ...x, image }));
      setErrs((x) => ({ ...x, image: undefined }));
    } catch (err) { toast(err.message, 'err'); }
    setUploading(false);
  };
  const randomPhoto = () => {
    setErrs((x) => ({ ...x, image: undefined }));
    setF({ ...f, image: `https://picsum.photos/seed/${Math.random().toString(36).slice(2, 8)}/1200/900` });
  };
  const isData = f.image.startsWith('data:');

  const keepDraft = () => {
    if (!f.title.trim() && !f.description.trim()) { toast('Write something first.', 'err'); return; }
    const newId = saveDraft({ ...f, id: draftId || undefined });
    nav(`/write?draft=${newId}`, { replace: true });
    toast('Draft saved.');
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!f.title.trim()) v.title = 'Give your story a title.';
    if (wordCount(f.description) < 5) v.description = 'Write at least a few words.';
    if (!/^(https?:\/\/\S+|data:image\/)/i.test(f.image.trim())) v.image = 'Upload a cover photo or add an image link.';
    setErrs(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      if (editing) {
        await api.update(id, { title: f.title.trim(), description: f.description, image: f.image.trim(), tag: f.tag.trim() });
        await load();
        toast('Saved.');
        nav(`/post/${id}`);
      } else {
        const data = await api.add({ ...f, title: f.title.trim(), image: f.image.trim(), tag: f.tag.trim() });
        if (draftId) deleteDraft(draftId);
        await load();
        toast('Published.');
        nav(`/post/${data.blog._id}`);
      }
    } catch (err) {
      toast(err.message, 'err');
      setBusy(false);
    }
  };

  return (
    <form className="wrap editor" onSubmit={submit} noValidate>
      <div className="editor-main">
        <input className="title-input" value={f.title} onChange={on('title')} placeholder="Title" aria-label="Title" aria-invalid={!!errs.title} />
        {errs.title && <em className="err">{errs.title}</em>}
        <div className="toolbar" role="toolbar" aria-label="Formatting">
          {tools.map(([label, tip, run]) => <button key={label} type="button" title={tip} aria-label={tip} disabled={preview} onClick={run}>{label}</button>)}
          <span className="grow" />
          <div className="seg" role="tablist" aria-label="Editor mode">
            <button type="button" role="tab" aria-selected={!preview} onClick={() => setPreview(false)}>Write</button>
            <button type="button" role="tab" aria-selected={preview} onClick={() => setPreview(true)}>Preview</button>
          </div>
        </div>
        {preview
          ? <div className="md preview" dangerouslySetInnerHTML={{ __html: renderMd(f.description) || '<p class="muted">Nothing to preview yet.</p>' }} />
          : <textarea ref={ta} className="body-input" value={f.description} onChange={on('description')} onKeyDown={onKey} placeholder={'Tell your story. Markdown works: **bold**, ## headings, > quotes, `code`.'} aria-label="Story" aria-invalid={!!errs.description} />}
        {errs.description && <em className="err">{errs.description}</em>}
      </div>
      <aside className="editor-side">
        <div className="panel">
          <div className="thumb-preview" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}>
            <Cover key={f.image} blog={{ ...f }} />
          </div>
          {(
            <div className="photo-btns">
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value = ''; }} />
              <button type="button" className="btn sm" disabled={uploading} onClick={() => fileRef.current.click()}>{uploading ? 'Uploading…' : 'Upload photo'}</button>
              <button type="button" className="btn ghost sm" onClick={randomPhoto}>Random photo</button>
            </div>
          )}
          {isData ? (
            <p className="hint">Uploaded photo, {Math.round((f.image.length * 0.75) / 1024)} KB. <button type="button" className="link" onClick={() => setF({ ...f, image: '' })}>Remove</button></p>
          ) : (
            <label className="field"><span>Or paste an image link</span>
              <input value={f.image} onChange={on('image')} placeholder="https://…" aria-invalid={!!errs.image} />
            </label>
          )}
          {errs.image && <em className="err">{errs.image}</em>}
          <label className="field"><span>Topic</span>
            <input value={f.tag} onChange={on('tag')} list="topics" placeholder="Tech, Life, Travel…" />
            <datalist id="topics">{TOPICS.map((t) => <option key={t} value={t} />)}</datalist>
          </label>
          <p className="hint">{wordCount(f.description)} words</p>
          <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : editing ? 'Save changes' : 'Publish'}</button>
          {!editing && <button type="button" className="btn ghost block" onClick={keepDraft}>Save draft</button>}
        </div>
      </aside>
    </form>
  );
}
