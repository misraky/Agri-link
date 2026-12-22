import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/authApi';
import { AsyncButton } from '../../components/AsyncButton';
import { AuthShowcaseLayout } from '../../components/AuthShowcaseLayout';
import { BrandMark } from '../../components/BrandMark';
import { useAuth } from '../../context/AuthContext';
import { homeRouteForRole } from '../../routes/ProtectedRoute';
import { validateEmail } from '../../utils/formatters';

export function RegisterPage() {
  const { saveSession } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role')?.toUpperCase() === 'SELLER' ? 'SELLER' : 'BUYER';
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: initialRole,
    businessName: '',
    sellerLocation: '',
    sellerDescription: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.fullName.trim().length < 2) errs.fullName = 'Full name is required (min 2 characters).';
    if (!validateEmail(form.email)) errs.email = 'Valid email address is required.';
    if (form.phone.trim().length < 7) errs.phone = 'Valid phone number is required.';
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters.';
    if (form.role === 'SELLER') {
      if (!form.businessName.trim()) errs.businessName = 'Business name is required for sellers.';
      if (!form.sellerLocation.trim()) errs.sellerLocation = 'Location is required for sellers.';
    }
    setErrors(errs);
    setServerError('');
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const auth = await authApi.register(form);
      saveSession(auth);
      navigate(homeRouteForRole(auth.user.role));
    } catch (err) {
      const mapped = {};
      (err.fieldErrors || []).forEach((f) => { mapped[f.field] = f.message; });
      if (Object.keys(mapped).length > 0) setErrors(mapped);
      setServerError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShowcaseLayout welcomeLine="Join" cardAriaLabel="Register Account Form" wideCard>
      <h1 className="auth-card-heading">
        <span className="auth-card-brand">
          <BrandMark size={26} />
          <span>AgriLink</span>
        </span>{' '}
        <span className="auth-card-title">Create Account</span>
      </h1>
      <p className="auth-card-sub">Register as a buyer or agricultural supplier</p>

      {serverError ? <div className="alert alert-error" role="alert">{serverError}</div> : null}

      <form onSubmit={handleSubmit} noValidate>
        <div className="auth-pill-field">
          <label htmlFor="reg-role" className="sr-only">Account Role</label>
          <div className="auth-pill-input-wrap">
            <span className="auth-pill-icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="8.5" cy="7" r="4" />
                <path d="M20 8v6M23 11h-6" />
              </svg>
            </span>
            <select
              id="reg-role"
              value={form.role}
              onChange={(e) => setField('role', e.target.value)}
              disabled={submitting}
            >
              <option value="BUYER">Account Role: Buyer</option>
              <option value="SELLER">Account Role: Seller (Farmer / Supplier)</option>
            </select>
          </div>
        </div>

        <div className="auth-reg-grid">
          <div className="auth-pill-field">
            <label htmlFor="reg-name" className="sr-only">Full Name</label>
            <div className="auth-pill-input-wrap">
              <span className="auth-pill-icon" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </span>
              <input
                id="reg-name"
                placeholder="Full Name"
                value={form.fullName}
                onChange={(e) => setField('fullName', e.target.value)}
                disabled={submitting}
                aria-invalid={errors.fullName ? 'true' : undefined}
              />
            </div>
            {errors.fullName ? <div className="field-error" role="alert" style={{ paddingLeft: 12, marginTop: 3 }}>{errors.fullName}</div> : null}
          </div>

          <div className="auth-pill-field">
            <label htmlFor="reg-phone" className="sr-only">Phone</label>
            <div className="auth-pill-input-wrap">
              <span className="auth-pill-icon" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </span>
              <input
                id="reg-phone"
                placeholder="Phone Number"
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
                disabled={submitting}
                aria-invalid={errors.phone ? 'true' : undefined}
              />
            </div>
            {errors.phone ? <div className="field-error" role="alert" style={{ paddingLeft: 12, marginTop: 3 }}>{errors.phone}</div> : null}
          </div>
        </div>

        <div className="auth-reg-grid">
          <div className="auth-pill-field">
            <label htmlFor="reg-email" className="sr-only">Email</label>
            <div className="auth-pill-input-wrap">
              <span className="auth-pill-icon" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <polyline points="3 7 12 13 21 7" />
                </svg>
              </span>
              <input
                id="reg-email"
                type="email"
                placeholder="Email Address"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                disabled={submitting}
                aria-invalid={errors.email ? 'true' : undefined}
              />
            </div>
            {errors.email ? <div className="field-error" role="alert" style={{ paddingLeft: 12, marginTop: 3 }}>{errors.email}</div> : null}
          </div>

          <div className="auth-pill-field">
            <label htmlFor="reg-pass" className="sr-only">Password</label>
            <div className="auth-pill-input-wrap">
              <span className="auth-pill-icon" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
              <input
                id="reg-pass"
                type={showPassword ? 'text' : 'password'}
                placeholder="Password (8+ chars)"
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
                disabled={submitting}
                aria-invalid={errors.password ? 'true' : undefined}
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
            {errors.password ? <div className="field-error" role="alert" style={{ paddingLeft: 12, marginTop: 3 }}>{errors.password}</div> : null}
          </div>
        </div>

        {form.role === 'SELLER' ? (
          <>
            <div className="auth-reg-grid">
              <div className="auth-pill-field">
                <label htmlFor="reg-biz" className="sr-only">Business / Farm Name</label>
                <div className="auth-pill-input-wrap">
                  <span className="auth-pill-icon" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 9l9-6 9 6v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    </svg>
                  </span>
                  <input
                    id="reg-biz"
                    placeholder="Business / Farm Name"
                    value={form.businessName}
                    onChange={(e) => setField('businessName', e.target.value)}
                    disabled={submitting}
                    aria-invalid={errors.businessName ? 'true' : undefined}
                  />
                </div>
                {errors.businessName ? <div className="field-error" role="alert" style={{ paddingLeft: 12, marginTop: 3 }}>{errors.businessName}</div> : null}
              </div>

              <div className="auth-pill-field">
                <label htmlFor="reg-loc" className="sr-only">Primary Location</label>
                <div className="auth-pill-input-wrap">
                  <span className="auth-pill-icon" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </span>
                  <input
                    id="reg-loc"
                    placeholder="Primary Location"
                    value={form.sellerLocation}
                    onChange={(e) => setField('sellerLocation', e.target.value)}
                    disabled={submitting}
                    aria-invalid={errors.sellerLocation ? 'true' : undefined}
                  />
                </div>
                {errors.sellerLocation ? <div className="field-error" role="alert" style={{ paddingLeft: 12, marginTop: 3 }}>{errors.sellerLocation}</div> : null}
              </div>
            </div>

            <div className="auth-pill-field">
              <label htmlFor="reg-desc" className="sr-only">Description (optional)</label>
              <div className="auth-pill-input-wrap">
                <span className="auth-pill-icon" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="8" y1="6" x2="21" y2="6" />
                    <line x1="8" y1="12" x2="21" y2="12" />
                    <line x1="8" y1="18" x2="15" y2="18" />
                  </svg>
                </span>
                <input
                  id="reg-desc"
                  placeholder="Farm / Produce Description (optional)"
                  value={form.sellerDescription}
                  onChange={(e) => setField('sellerDescription', e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>
          </>
        ) : null}

        <AsyncButton type="submit" className="btn btn-primary auth-login-submit" loading={submitting} loadingText="Creating account...">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="8.5" cy="7" r="4" />
            <line x1="20" y1="8" x2="20" y2="14" />
            <line x1="23" y1="11" x2="17" y2="11" />
          </svg>
          <span>Register</span>
        </AsyncButton>
      </form>

      <div className="auth-or-divider"><span>or</span></div>

      <Link to="/login" className="auth-register-pill">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <polyline points="10 17 15 12 10 7" />
          <line x1="15" y1="12" x2="3" y2="12" />
        </svg>
        <span>Sign In to Existing Account</span>
      </Link>

      <p className="auth-login-footer">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </AuthShowcaseLayout>
  );
}
