import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { AsyncButton } from '../../components/AsyncButton';
import { AuthShowcaseLayout } from '../../components/AuthShowcaseLayout';
import { BrandMark } from '../../components/BrandMark';
import { useAuth } from '../../context/AuthContext';
import { homeRouteForRole } from '../../routes/ProtectedRoute';
import { validateEmail } from '../../utils/formatters';

export function LoginPage() {
  const { saveSession } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!validateEmail(email)) nextErrors.email = 'Please enter a valid email address.';
    if (!password) nextErrors.password = 'Password is required.';
    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const auth = await authApi.login({ email, password });
      saveSession(auth);
      navigate(homeRouteForRole(auth.user.role));
    } catch (err) {
      setServerError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShowcaseLayout cardAriaLabel="Sign In Form">
      <h1 className="auth-card-heading">
        <span className="auth-card-brand">
          <BrandMark size={28} />
          <span>AgriLink</span>
        </span>{' '}
        <span className="auth-card-title">Sign In</span>
      </h1>
      <p className="auth-card-sub">Access your account to continue</p>

      {serverError ? <div className="alert alert-error" role="alert">{serverError}</div> : null}

      <form onSubmit={handleSubmit} noValidate>
        <div className="auth-pill-field">
          <label htmlFor="login-email" className="sr-only">Email Address</label>
          <div className="auth-pill-input-wrap">
            <span className="auth-pill-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <polyline points="3 7 12 13 21 7" />
              </svg>
            </span>
            <input
              id="login-email"
              type="email"
              placeholder="Email Address"
              value={email}
              disabled={submitting}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={errors.email ? 'true' : undefined}
            />
          </div>
          {errors.email ? <div className="field-error" role="alert" style={{ paddingLeft: 14, marginTop: 4 }}>{errors.email}</div> : null}
        </div>

        <div className="auth-pill-field">
          <label htmlFor="login-password" className="sr-only">Password</label>
          <div className="auth-pill-input-wrap">
            <span className="auth-pill-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </span>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              disabled={submitting}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={errors.password ? 'true' : undefined}
            />
            <button
              type="button"
              className="auth-eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
          {errors.password ? <div className="field-error" role="alert" style={{ paddingLeft: 14, marginTop: 4 }}>{errors.password}</div> : null}
        </div>

        <AsyncButton type="submit" className="btn btn-primary auth-login-submit" loading={submitting} loadingText="Signing in...">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
            <polyline points="10 17 15 12 10 7" />
            <line x1="15" y1="12" x2="3" y2="12" />
          </svg>
          <span>Sign In</span>
        </AsyncButton>
      </form>

      <div className="auth-or-divider"><span>or</span></div>

      <Link to="/register" className="auth-register-pill">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8.5" cy="7" r="4" />
          <line x1="20" y1="8" x2="20" y2="14" />
          <line x1="23" y1="11" x2="17" y2="11" />
        </svg>
        <span>Create a Buyer or Seller Account</span>
      </Link>

      <p className="auth-login-footer">
        New to AgriLink? <Link to="/register">Create an account</Link>
      </p>
    </AuthShowcaseLayout>
  );
}
