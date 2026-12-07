import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useApp } from '../store';
import { Logo, useTitle } from '../ui';

export default function Auth({ mode }) {
  const signup = mode === 'signup';
  useTitle(signup ? 'Create account' : 'Log in');
  const { signIn, toast } = useApp();
  const nav = useNavigate();
  const from = useLocation().state?.from || '/';
  const [f, setF] = useState({ username: '', email: '', password: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');
  const on = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrs((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (signup && f.username.trim().length < 2) v.username = 'Enter a name with at least 2 characters.';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) v.email = 'Enter a valid email address.';
    if (f.password.length < 6) v.password = 'Use at least 6 characters.';
    setErrs(v);
    setFormErr('');
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const body = signup ? { ...f, username: f.username.trim() } : { email: f.email, password: f.password };
      const data = await (signup ? api.signup(body) : api.login(body));
      signIn(data.user, data.token);
      toast(signup ? 'Account created.' : 'Logged in.');
      nav(signup ? '/write' : from, { replace: true });
    } catch (err) {
      setFormErr(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <aside className="auth-art">
        <Logo size={44} />
        <p>{signup ? 'Every writer on BloggyBeek started with one post.' : 'Good to see you again. Your stories are where you left them.'}</p>
      </aside>
      <form className="auth-form" onSubmit={submit} noValidate>
        <h1>{signup ? 'Create your account' : 'Log in'}</h1>
        {formErr && <div className="alert" role="alert">{formErr}</div>}
        {signup && (
          <label className="field"><span>Name</span>
            <input value={f.username} onChange={on('username')} autoComplete="name" aria-invalid={!!errs.username} />
            {errs.username && <em>{errs.username}</em>}
          </label>
        )}
        <label className="field"><span>Email</span>
          <input type="email" value={f.email} onChange={on('email')} autoComplete="email" aria-invalid={!!errs.email} />
          {errs.email && <em>{errs.email}</em>}
        </label>
        <label className="field"><span>Password</span>
          <input type="password" value={f.password} onChange={on('password')} autoComplete={signup ? 'new-password' : 'current-password'} aria-invalid={!!errs.password} />
          {errs.password && <em>{errs.password}</em>}
        </label>
        <button className="btn block" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
        <p className="muted">
          {signup ? 'Already have an account? ' : 'New to BloggyBeek? '}
          <Link to={signup ? '/login' : '/signup'} state={{ from }}>{signup ? 'Log in' : 'Create an account'}</Link>
        </p>
      </form>
    </div>
  );
}
