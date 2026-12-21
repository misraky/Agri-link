import { useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/landing.css';
import { BrandMark } from './BrandMark';
import { ThemeToggleButton } from './ThemeToggleButton';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { homeRouteForRole } from '../routes/ProtectedRoute';

export function PublicProductsLayout({ activeNav = 'products', children }) {
  const { isAuthenticated, role } = useAuth();
  const { theme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="landing-page public-products-shell" data-theme={theme}>
      <div className="agri-bg-layer landing-bg-layer" aria-hidden="true" />

      <header className="landing-nav-wrap">
        <div className="landing-container landing-nav">
          <Link to="/" className="landing-logo" aria-label="AgriLink Home">
            <BrandMark />
            <span className="landing-logo-text">
              AgriLink
              <span className="landing-logo-sub">Agricultural Marketplace</span>
            </span>
          </Link>

          <span className="landing-nav-divider" aria-hidden="true" />

          <div className="landing-mobile-controls">
            <ThemeToggleButton />
            <button
              type="button"
              className="landing-mobile-toggle"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
          </div>

          <nav className={`landing-nav-links${mobileMenuOpen ? ' is-open' : ''}`} aria-label="Public Navigation">
            <div className="landing-nav-center">
              <Link to="/" onClick={() => setMobileMenuOpen(false)}>
                <span>Home</span>
              </Link>
              <Link
                to="/marketplace"
                className={activeNav === 'products' ? 'is-active' : undefined}
                aria-current={activeNav === 'products' ? 'page' : undefined}
                onClick={() => setMobileMenuOpen(false)}
              >
                <span>Products</span>
              </Link>
              <Link
                to="/how-it-works"
                className={activeNav === 'how-it-works' ? 'is-active' : undefined}
                aria-current={activeNav === 'how-it-works' ? 'page' : undefined}
                onClick={() => setMobileMenuOpen(false)}
              >
                <span>How It Works</span>
              </Link>
              <Link
                to="/about"
                className={activeNav === 'about' ? 'is-active' : undefined}
                aria-current={activeNav === 'about' ? 'page' : undefined}
                onClick={() => setMobileMenuOpen(false)}
              >
                <span>About Us</span>
              </Link>
              <Link
                to="/contact"
                className={activeNav === 'contact' ? 'is-active' : undefined}
                aria-current={activeNav === 'contact' ? 'page' : undefined}
                onClick={() => setMobileMenuOpen(false)}
              >
                <span>Contact Us</span>
              </Link>
            </div>

            <span className="landing-nav-divider" aria-hidden="true" />

            <div className="landing-nav-cta">
              <ThemeToggleButton className="landing-theme-toggle-desktop" />
              {isAuthenticated ? (
                <Link to={homeRouteForRole(role)} className="btn landing-btn-green btn-sm">
                  Go to Workspace →
                </Link>
              ) : (
                <>
                  <Link to="/login" className="landing-signin-link">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
                    </svg>
                    <span>Sign In</span>
                  </Link>
                  <Link to="/register" className="btn landing-btn-green btn-sm">
                    Register →
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main className="public-products-main">
        <div className="landing-container">{children}</div>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-grid">
          <div>
            <div className="landing-logo landing-logo--footer" style={{ marginBottom: 12 }}>
              <BrandMark />
              <span className="landing-logo-text">
                AgriLink
                <span className="landing-logo-sub">Agricultural Marketplace</span>
              </span>
            </div>
            <p className="landing-footer-desc">
              Agricultural Product Information and Ordering System connecting farmers, suppliers, and buyers in one
              structured marketplace.
            </p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <ul className="landing-footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/marketplace">Products</Link></li>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/how-it-works">How It Works</Link></li>
              <li><Link to="/contact">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <h4>Account Access</h4>
            <ul className="landing-footer-links">
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/register">Register as Buyer or Seller</Link></li>
              {isAuthenticated ? (
                <li><Link to={homeRouteForRole(role)}>Open Workspace</Link></li>
              ) : null}
            </ul>
          </div>
        </div>
        <div className="landing-footer-bottom">
          <div className="landing-container">
            &copy; {new Date().getFullYear()} AgriLink &mdash; Agricultural Product Information and Ordering System. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
