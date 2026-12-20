import { Link } from 'react-router-dom';
import loginFarmerImg from '../assets/login-farmer.png';
import loginGreenBgImg from '../assets/login-green-bg.jpg';
import { BrandMark } from './BrandMark';
import { ThemeToggleButton } from './ThemeToggleButton';

const AUTH_PILLARS = [
  {
    lines: ['Smart', 'Farming'],
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.7 20.5h-1.4v-7.2c-3.8-.5-6.6-3.4-6.9-7.1-.1-.5.3-.9.8-.8 3.6.3 6.3 2.8 6.8 6.3.6-3.9 3.6-6.9 7.6-7.2.5 0 .9.4.8.9-.3 4-3.3 7.2-7.7 7.7v7.4z" />
      </svg>
    ),
  },
  {
    lines: ['Easy', 'Market Access'],
    icon: (
      <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9l1.6-5h14.8L21 9" fill="currentColor" fillOpacity="0.16" />
        <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
        <path d="M5 12v8h14v-8" />
        <path d="M9.5 20v-5h5v5" />
      </svg>
    ),
  },
  {
    lines: ['Strong Farming', 'Community'],
    icon: (
      <svg width="27" height="27" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="6.2" cy="8.8" r="2.2" />
        <path d="M2.2 17.5c0-2.1 1.7-3.8 3.8-3.8.9 0 1.8.3 2.4.9-.9.9-1.5 2-1.7 3.3H2.2v-.4z" />
        <circle cx="17.8" cy="8.8" r="2.2" />
        <path d="M21.8 17.5c0-2.1-1.7-3.8-3.8-3.8-.9 0-1.8.3-2.4.9.9.9 1.5 2 1.7 3.3h4.5v-.4z" />
        <circle cx="12" cy="7.5" r="2.9" />
        <path d="M6.8 19.6c0-2.8 2.3-5 5.2-5s5.2 2.2 5.2 5H6.8z" />
      </svg>
    ),
  },
];

/**
 * Full-viewport agricultural green split showcase shared by Sign In and Register pages.
 */
export function AuthShowcaseLayout({
  welcomeLine = 'Welcome to',
  tagline = 'Connect. Trade. Grow.',
  cardAriaLabel = 'Authentication Form',
  wideCard = false,
  children,
}) {
  return (
    <div className="auth-login-page">
      <div className="auth-login-backdrop" aria-hidden="true">
        <img src={loginGreenBgImg} alt="" className="auth-login-bg-img" />
        <div className="auth-login-mist" />

        <svg className="auth-login-leaf-tr" viewBox="0 0 150 120" fill="none">
          <path d="M150 0C106 8 74 36 64 76C106 72 138 42 150 0Z" fill="#53A432" fillOpacity="0.72" />
          <path d="M150 0C122 24 110 56 112 96C136 74 150 38 150 0Z" fill="#236E29" fillOpacity="0.68" />
        </svg>
      </div>

      <svg className="auth-login-hills" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 32C300 76 620 104 960 80C1180 66 1330 44 1440 56V120H0V32Z" fill="#5CB03A" fillOpacity="0.92" />
        <path d="M0 50C260 90 580 112 920 94C1160 82 1320 68 1440 78V120H0V50Z" fill="#1F6A27" fillOpacity="0.96" />
        <path d="M0 60C240 96 490 112 760 108V120H0V60Z" fill="#0F471C" />
        <circle cx="1360" cy="60" r="22" fill="#44912D" />
        <circle cx="1342" cy="70" r="14" fill="#2F7624" />
        <circle cx="1378" cy="70" r="15" fill="#53A137" />
        <rect x="1357" y="76" width="6" height="22" fill="#184720" />
        <path d="M1240 86h24v-10h-14l-3-6h-7v16z" fill="#36842A" />
        <circle cx="1246" cy="88" r="5" fill="#164A1E" />
        <circle cx="1260" cy="89" r="3.5" fill="#164A1E" />
      </svg>

      <main className={`auth-login-main${wideCard ? ' auth-login-main--wide' : ''}`}>
        <div className="auth-login-left">
          <header className="auth-login-topbar">
            <Link to="/" className="auth-login-logo" aria-label="AgriLink Home">
              <BrandMark size={36} />
              <span className="auth-login-logo-text">
                <strong>AgriLink</strong>
                <span>Grow Smart. Farm Better.</span>
              </span>
            </Link>
            <ThemeToggleButton showLabel={false} />
          </header>

          <section className="auth-login-hero" aria-label="AgriLink Overview">
            <div className="auth-login-welcome">{welcomeLine}</div>
            <span className="auth-login-hero-brand">AgriLink</span>
            <svg className="auth-login-swoosh" viewBox="0 0 260 18" fill="none" aria-hidden="true">
              <path d="M3 14C76 4 176 3 257 10" stroke="#EAB308" strokeWidth="4.5" strokeLinecap="round" />
            </svg>
            <p className="auth-login-tagline">{tagline}</p>
          </section>

          <div className="auth-login-pillars">
            {AUTH_PILLARS.map((item) => (
              <div key={item.lines.join(' ')} className="auth-login-pillar">
                <span className="auth-login-pillar-ico" aria-hidden="true">{item.icon}</span>
                <span className="auth-login-pillar-label">
                  {item.lines[0]}
                  <br />
                  {item.lines[1]}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="auth-login-portrait-stage">
          <img
            src={loginFarmerImg}
            alt="Smiling Ethiopian farmer holding a smartphone with the AgriLink logo"
            className="auth-login-portrait-img"
          />
        </div>

        <section
          className={`auth-login-card${wideCard ? ' auth-login-card--register' : ''}`}
          aria-label={cardAriaLabel}
        >
          <svg className="auth-login-card-leaf" viewBox="0 0 110 90" fill="none" aria-hidden="true">
            <path d="M110 0C78 8 54 32 48 64C78 62 102 36 110 0Z" fill="#B5DF89" />
            <path d="M110 0C92 24 84 50 86 78C104 58 112 30 110 0Z" fill="#82C354" />
          </svg>
          {children}
        </section>
      </main>
    </div>
  );
}
