import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import InboxIllustration from '../components/InboxIllustration';
import { AlertIcon, EyeIcon, EyeOffIcon, InboxIcon, LockIcon, MailIcon, ShieldIcon } from '../components/Icons';

// Seeded accounts (see backend/seeds). Clicking one only fills the form.
const DEMO_ACCOUNTS = [
  { name: 'Staff One', role: 'staff', email: 'staff1@example.com', password: 'Staff@123' },
  { name: 'Staff Two', role: 'staff', email: 'staff2@example.com', password: 'Staff@123' },
  { name: 'Admin', role: 'admin', email: 'admin@example.com', password: 'Admin@123' },
];

const REMEMBER_KEY = 'inquiryDesk.rememberedEmail';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Only the email is remembered, never the password
function readRememberedEmail() {
  try {
    return localStorage.getItem(REMEMBER_KEY) || '';
  } catch {
    return '';
  }
}

function saveRememberedEmail(email, remember) {
  try {
    if (remember) localStorage.setItem(REMEMBER_KEY, email);
    else localStorage.removeItem(REMEMBER_KEY);
  } catch {
    // Storage can be unavailable (private mode); remembering is optional
  }
}

function friendlyMessage(err) {
  if (err.code === 'INVALID_CREDENTIALS') {
    return "That email and password don't match. Check them and try again.";
  }
  return err.message;
}

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(readRememberedEmail);
  const [remember, setRemember] = useState(() => Boolean(readRememberedEmail()));
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [errorKey, setErrorKey] = useState(0); // changes on each failure to replay the shake
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/inquiries" replace />;

  function clearFieldError(name) {
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  function fillDemo(account) {
    setEmail(account.email);
    setPassword(account.password);
    setFieldErrors({});
    setError('');
  }

  function checkCapsLock(e) {
    setCapsLock(Boolean(e.getModifierState?.('CapsLock')));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const trimmed = email.trim();
    const nextErrors = {};
    if (!trimmed) nextErrors.email = 'Enter your email address';
    else if (!EMAIL_RE.test(trimmed)) nextErrors.email = 'Enter a valid email address';
    if (!password) nextErrors.password = 'Enter your password';

    setFieldErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await login(trimmed, password);
      saveRememberedEmail(trimmed, remember);
      navigate(location.state?.from?.pathname || '/inquiries', { replace: true });
    } catch (err) {
      setError(friendlyMessage(err));
      setErrorKey((k) => k + 1);
      if (err.code === 'INVALID_CREDENTIALS') {
        setPassword('');
        document.getElementById('password')?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login">
      <section className="login-brand">
        <div className="brand">
          <span className="brand-mark"><InboxIcon size={17} /></span>
          Inquiry Desk
        </div>
        <div className="login-brand-body">
          <InboxIllustration variant="large" />
          <div className="rise">
            <p className="login-headline">Every inquiry lands in one place.</p>
            <p className="login-sub">Record it, track it, resolve it.</p>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <form className="login-card login-card-box rise" onSubmit={handleSubmit} noValidate>
          <div>
            <h1>Sign in</h1>
            <p className="subtitle">Welcome back. Use your staff account to continue.</p>
          </div>

          <div className="field">
            <label htmlFor="email">Email</label>
            <div className="input-icon">
              <MailIcon size={18} />
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                autoComplete="username"
                placeholder="you@example.com"
                aria-invalid={fieldErrors.email ? 'true' : undefined}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
              />
            </div>
            {fieldErrors.email && <p className="field-error" id="email-error">{fieldErrors.email}</p>}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="input-icon">
              <LockIcon size={18} />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="has-action"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                onKeyDown={checkCapsLock}
                onKeyUp={checkCapsLock}
                autoComplete="current-password"
                placeholder="Enter your password"
                aria-invalid={fieldErrors.password ? 'true' : undefined}
                aria-describedby={fieldErrors.password ? 'password-error' : undefined}
              />
              <button
                type="button"
                className="input-action"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
            {fieldErrors.password && <p className="field-error" id="password-error">{fieldErrors.password}</p>}
            {capsLock && (
              <p className="caps-warning"><AlertIcon size={14} /> Caps Lock is on</p>
            )}
          </div>

          <div className="field-row">
            <label className="checkbox" htmlFor="remember">
              <input
                id="remember"
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember my email
            </label>
          </div>

          {error && (
            <p key={errorKey} className="error shake" role="alert" style={{ margin: 0 }}>
              {error}
            </p>
          )}

          <button className="btn" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner" aria-hidden="true" /> Signing in…
              </>
            ) : (
              'Sign in'
            )}
          </button>

          <div className="divider">Demo accounts</div>
          <div className="demo-accounts">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                className="demo-chip"
                onClick={() => fillDemo(account)}
                title={`Fill in ${account.email}`}
              >
                <strong>{account.name}</strong>
                <span>{account.role}</span>
              </button>
            ))}
          </div>

          <p className="login-footnote">
            <ShieldIcon size={14} /> Internal tool. Access is limited to staff accounts.
          </p>
        </form>
      </section>
    </div>
  );
}
