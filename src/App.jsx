import { useEffect } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from './store';
import { HexAvatar, Icon, Logo, useTitle } from './ui';
import Profile from './pages/Profile';
import Home from './pages/Home';
import Post from './pages/Post';
import Auth from './pages/Auth';
import Write from './pages/Write';
import Mine from './pages/Mine';

function Header() {
  const { user, signOut, toast, isDark, toggleTheme } = useApp();
  const nav = useNavigate();
  return (
    <header className="site-header">
      <div className="wrap bar">
        <Link to="/" className="brand"><Logo /><span>BloggyBeek</span></Link>
        <nav aria-label="Main">
          <NavLink to="/" end>Read</NavLink>
          <NavLink to="/write">Write</NavLink>
          {user && <NavLink to="/me">My stories</NavLink>}
        </nav>
        <div className="bar-end">
          <button className="icon-btn" onClick={toggleTheme} aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}><Icon name={isDark ? 'sun' : 'moon'} size={20} /></button>
          {user ? (
            <>
              <Link className="who" to={`/u/${user._id}`}><HexAvatar name={user.username} uid={user._id} size={28} /><span>{user.username}</span></Link>
              <button className="btn ghost sm" onClick={() => { signOut(); toast('Logged out.'); nav('/'); }}>Log out</button>
            </>
          ) : (
            <>
              <Link className="btn ghost sm" to="/login">Log in</Link>
              <Link className="btn sm" to="/signup">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function RequireAuth({ children }) {
  const { user } = useApp();
  const loc = useLocation();
  return user ? children : <Navigate to="/login" replace state={{ from: loc.pathname }} />;
}

function NotFound() {
  useTitle('Not found');
  return (
    <div className="wrap narrow notice">
      <h3>That page doesn't exist</h3>
      <p>The link may be old, or the story may have been deleted.</p>
      <Link className="btn" to="/">Go to all stories</Link>
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/post/:id" element={<Post />} />
          <Route path="/u/:id" element={<Profile />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/signup" element={<Auth mode="signup" />} />
          <Route path="/write" element={<RequireAuth><Write /></RequireAuth>} />
          <Route path="/write/:id" element={<RequireAuth><Write /></RequireAuth>} />
          <Route path="/me" element={<RequireAuth><Mine /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="site-footer"><div className="wrap">BloggyBeek. Write it down, pass it on.</div></footer>
    </>
  );
}
