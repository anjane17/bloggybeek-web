import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fileToDataUrl } from '../image';
import { useApp } from '../store';
import { BlogRow, Empty, FollowButton, HexAvatar, Skeleton, useTitle } from '../ui';
import { authorId, authorOf } from '../utils';

export default function Profile() {
  const { id } = useParams();
  const { blogs, status, user, users, account, saveProfile, toast } = useApp();
  const posts = blogs.filter((b) => authorId(b) === id);
  const self = user?._id === id;
  const profile = users[id] || {};
  const author = users[id] ? { _id: id, username: users[id].username } : blogs.map(authorOf).find((u) => u && u._id === id) || (self ? user : null);
  const followers = profile.followers || 0;
  const following = account.following.length;
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const file = useRef(null);
  useTitle(author?.username);

  if (status === 'loading') return <div className="wrap narrow"><Skeleton rows={1} /></div>;
  if (!author) return <div className="wrap narrow"><Empty title="Writer not found" action={<Link className="btn" to="/">Go to all stories</Link>}>This writer hasn't published anything yet, or the link is wrong.</Empty></div>;

  const photo = async (f) => {
    if (!f) return;
    try { await saveProfile({ avatar: await fileToDataUrl(f, { max: 200, target: 14000 }) }); toast('Photo updated.'); }
    catch (e) { toast(e.message, 'err'); }
  };

  return (
    <div className="wrap narrow">
      <header className="profile">
        <HexAvatar name={author.username} uid={id} size={112} />
        <div className="profile-main">
          <h1 className="page-h">{author.username}</h1>
          {editing ? (
            <>
              <label className="field"><span>Bio</span>
                <textarea className="bio-input" value={bio} maxLength={240} onChange={(e) => setBio(e.target.value)} placeholder="A line or two about you" />
              </label>
              <div className="owner">
                <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { photo(e.target.files[0]); e.target.value = ''; }} />
                <button className="btn ghost sm" onClick={() => file.current.click()}>Change photo</button>
                {profile.avatar && <button className="btn ghost sm" onClick={() => saveProfile({ avatar: '' }).catch((e) => toast(e.message, 'err'))}>Remove photo</button>}
                <button className="btn sm" onClick={async () => { try { await saveProfile({ bio: bio.trim() }); setEditing(false); toast('Profile saved.'); } catch (e) { toast(e.message, 'err'); } }}>Save profile</button>
              </div>
            </>
          ) : (
            <>
              <p className="bio">{profile.bio || (self ? 'Add a short bio so readers know who you are.' : 'No bio yet.')}</p>
              <div className="by">
                <span>{posts.length} {posts.length === 1 ? 'story' : 'stories'}</span>
                <span>{followers} {followers === 1 ? 'follower' : 'followers'}</span>
                {self && <span>{following} following</span>}
              </div>
              <div className="owner">
                {self ? <button className="btn ghost sm" onClick={() => { setBio(profile.bio || ''); setEditing(true); }}>Edit profile</button> : <FollowButton writerId={id} />}
              </div>
            </>
          )}
        </div>
      </header>
      <h2 className="small-h">Stories by {author.username}</h2>
      {posts.length === 0
        ? <Empty title="No stories yet" action={self ? <Link className="btn" to="/write">Write your first story</Link> : null}>Nothing published so far.</Empty>
        : posts.map((b) => <BlogRow key={b._id} blog={b} />)}
    </div>
  );
}
