import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/landing.css';
import heroFarmerImg from '../../assets/hero-farmer.jpg';
import aboutFarmerImg from '../../assets/about-farmer.jpg';
import catCerealsImg from '../../assets/cat-cereals.jpg';
import catVegetablesImg from '../../assets/cat-vegetables.jpg';
import catFruitsImg from '../../assets/cat-fruits.jpg';
import catPulsesImg from '../../assets/cat-pulses.jpg';
import catOilseedsImg from '../../assets/cat-oilseeds.jpg';
import catOtherImg from '../../assets/cat-other.jpg';
import { BrandMark as BrandLeafIcon } from '../../components/BrandMark';
import { FormField } from '../../components/FormField';
import { useAuth } from '../../context/AuthContext';
import { homeRouteForRole } from '../../routes/ProtectedRoute';
import { validateEmail } from '../../utils/formatters';

const CATEGORIES = [
  {
    code: '01',
    name: 'Cereals and Grains',
    image: catCerealsImg,
    units: 'QUINTAL · KG · BAG',
    sample: 'White Magna Teff, White Maize, Highland Barley',
    description: 'Staple highland and lowland grains including teff, maize, wheat, barley, and sorghum.',
  },
  {
    code: '02',
    name: 'Vegetables',
    image: catVegetablesImg,
    units: 'KG · QUINTAL · BAG',
    sample: 'Red Shallot Onions, Highland Potatoes, Tomatoes',
    description: 'Farm-fresh red onions, potatoes, tomatoes, peppers, and seasonal market vegetables.',
  },
  {
    code: '03',
    name: 'Fruits',
    image: catFruitsImg,
    units: 'KG · PIECE · BAG',
    sample: 'Orchard Citrus, Avocado, Mangoes & Bananas',
    description: 'Fresh orchard and seasonal produce supplied directly by local growers and cooperatives.',
  },
  {
    code: '04',
    name: 'Pulses and Legumes',
    image: catPulsesImg,
    units: 'BAG · QUINTAL · KG',
    sample: 'Red Kidney Beans, Chickpeas, Lentils, Fava Beans',
    description: 'Protein-rich dried chickpeas, lentils, fava beans, and haricot beans in bulk or retail.',
  },
  {
    code: '05',
    name: 'Oilseeds',
    image: catOilseedsImg,
    units: 'QUINTAL · KG · BAG',
    sample: 'Sesame Seed, Niger Seed, Flaxseed, Sunflower',
    description: 'Quality oilseed crops such as sesame, niger seed, flaxseed, and sunflower harvests.',
  },
  {
    code: '06',
    name: 'Other Agricultural Products',
    image: catOtherImg,
    units: 'KG · LITRE · PIECE',
    sample: 'Awi Forest White Honey, Farm Butter, Spices',
    description: 'Natural forest honey, dairy products, spices, and other farm-origin commodities.',
  },
];

const HERO_FEATURE_BADGE = {
  label: 'Fresh & Quality Products',
  icon: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="7" cy="17" r="3" />
      <circle cx="17.5" cy="17.5" r="2" />
      <path d="M10 17h5.5M5 14V8h6l2 4h5v3M8 8V5h3" />
    </svg>
  ),
};

const WORKFLOW_STEPS = [
  {
    num: '01',
    role: 'Buyer or Seller',
    title: 'Create an Account',
    desc: 'Register in minutes with a Buyer profile for sourcing or a Seller profile with your farm business details and location.',
    screenTitle: 'Account Registration',
    screenUrl: 'agrilink.local/register',
    previewRows: [
      { label: 'Selected Role', value: 'SELLER · Agricultural Supplier' },
      { label: 'Business / Farm', value: 'Awi Highland Agro Produce' },
      { label: 'Primary Region', value: 'Injibara, Awi Zone' },
    ],
    previewNote: 'Role-specific workspace unlocked immediately after sign-in.',
  },
  {
    num: '02',
    role: 'Marketplace Search',
    title: 'Explore Products',
    desc: 'Filter live agricultural commodities by keyword, category, price range, and locality with transparent ETB unit pricing.',
    screenTitle: 'Live Catalogue Filter',
    screenUrl: 'agrilink.local/products?keyword=Teff',
    previewRows: [
      { label: 'White Magna Teff', value: 'ETB 9,800 / QUINTAL' },
      { label: 'Available Stock', value: '45.000 QUINTAL · Injibara' },
      { label: 'Awi Forest Honey', value: 'ETB 720 / KG · Banja' },
    ],
    previewNote: 'Compare verified seller profiles and real-time available stock.',
  },
  {
    num: '03',
    role: 'Seller-Grouped Basket',
    title: 'Place an Order',
    desc: 'Group items by supplier in your Request Basket, add pickup or packaging notes, and submit with atomic stock checks.',
    screenTitle: 'Purchase Request Basket',
    screenUrl: 'agrilink.local/basket',
    previewRows: [
      { label: 'Supplier Group', value: 'Awi Highland Agro Produce' },
      { label: 'Requested Item', value: '5 QUINTAL × White Magna Teff' },
      { label: 'Calculated Total', value: 'ETB 49,000.00' },
    ],
    previewNote: 'Stock is reserved atomically at submission—preventing overselling.',
  },
  {
    num: '04',
    role: 'Order Governance',
    title: 'Manage Orders',
    desc: 'Track explicit order transitions (PENDING → ACCEPTED → COMPLETED), review status history, and receive instant alerts.',
    screenTitle: 'Order #1 · Lifecycle & History',
    screenUrl: 'agrilink.local/orders',
    previewRows: [
      { label: 'Current Status', value: 'ACCEPTED · Ready for Pickup' },
      { label: 'Seller Action', value: 'Mark Completed or Reject w/ Reason' },
      { label: 'Audit Trail', value: 'Timestamped status history log' },
    ],
    previewNote: 'Cancelled or rejected requests restore stock and can be removed cleanly.',
  },
];

const ABOUT_PILLARS = [
  {
    title: 'Direct Trade',
    desc: 'Producers & Buyers Connected Directly',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 17a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2h1.5l3.5-3.5a2 2 0 0 1 2.83 2.83L16 14.16" />
        <path d="M14 14l2.5 2.5a1.5 1.5 0 0 1-2.12 2.12L12.5 16.75" />
        <path d="M7.5 11.5L4.8 8.8a2 2 0 0 1 2.83-2.83L10.3 8.6" />
        <path d="M2 12l3.5-3.5M22 12l-3.5-3.5" />
      </svg>
    ),
  },
  {
    title: 'Structured Discovery',
    desc: 'Clear Discovery Across Regions & Crops.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <line x1="15.5" y1="15.5" x2="21" y2="21" />
        <path d="M10.5 13c0-2.8 2-4.5 4.2-5-.4 2.4-1.8 4.4-4.2 5z" fill="currentColor" fillOpacity="0.22" />
        <path d="M10.5 13c0-2.2-1.6-3.6-3.4-4 .3 2 1.4 3.5 3.4 4z" fill="currentColor" fillOpacity="0.22" />
      </svg>
    ),
  },
  {
    title: 'End-to-End Traceability',
    desc: 'Centralized Orders & Auditable History.',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2.2L4.2 5.7v6c0 5 3.3 9.5 7.8 10.6 4.5-1.1 7.8-5.6 7.8-10.6v-6L12 2.2zm-1.1 13.1l-3.4-3.4 1.4-1.4 2 2 4.3-4.3 1.4 1.4-5.7 5.7z" />
      </svg>
    ),
  },
];

const WHY_AGRILINK_ITEMS = [
  {
    title: 'Market Access',
    desc: 'Reach more buyers and get better prices.',
    icon: (
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <rect x="6" y="29" width="6" height="9" rx="1.5" fill="#4D8B2A" />
        <rect x="15" y="24" width="6" height="14" rx="1.5" fill="#3B8437" />
        <rect x="24" y="19" width="6" height="19" rx="1.5" fill="#286A38" />
        <rect x="33" y="13" width="6" height="25" rx="1.5" fill="#1E542B" />
        <path d="M6 22C14 21 24 16 36 6" stroke="#1E542B" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M30 6h6.5v6.5" stroke="#1E542B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'A Stronger Farming Community',
    desc: 'Grow together with fellow farmers.',
    icon: (
      <svg width="48" height="44" viewBox="0 0 48 44" fill="none" aria-hidden="true">
        <circle cx="13" cy="14" r="4.5" fill="#4D8B2A" />
        <path d="M5 32c0-4.4 3.6-8 8-8 2.2 0 4.2.9 5.6 2.3" fill="#4D8B2A" />
        <circle cx="35" cy="14" r="4.5" fill="#4D8B2A" />
        <path d="M43 32c0-4.4-3.6-8-8-8-2.2 0-4.2.9-5.6 2.3" fill="#4D8B2A" />
        <circle cx="24" cy="12" r="5.5" fill="#1E542B" />
        <path d="M13 35c0-5.8 4.9-10.5 11-10.5s11 4.7 11 10.5H13z" fill="#1E542B" />
      </svg>
    ),
  },
];

const CONTACT_TOPICS = [
  'Seller Onboarding',
  'Wholesale Produce Inquiry',
  'Order Support',
  'Platform Feedback',
];

const LANDING_NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'products', label: 'Products' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'about', label: 'About Us' },
  { id: 'contact', label: 'Contact Us' },
];

export function LandingPage() {
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState(() => {
    const hashId = typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '';
    return LANDING_NAV_ITEMS.some((item) => item.id === hashId) ? hashId : 'home';
  });
  const clickScrollLockRef = useRef(0);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0].name);
  const [activeStep, setActiveStep] = useState(WORKFLOW_STEPS[0].num);

  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactErrors, setContactErrors] = useState({});
  const [contactSent, setContactSent] = useState('');

  const handleNavSelect = (sectionId) => {
    clickScrollLockRef.current = Date.now() + 950;
    setActiveSection(sectionId);
    setMobileMenuOpen(false);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const detectVisibleSection = () => {
      if (Date.now() < clickScrollLockRef.current) return;
      if (window.scrollY <= 80) {
        setActiveSection('home');
        return;
      }
      const docEl = document.documentElement;
      if (docEl && docEl.scrollHeight > window.innerHeight && window.innerHeight + window.scrollY >= docEl.scrollHeight - 40) {
        setActiveSection('contact');
        return;
      }
      let current = LANDING_NAV_ITEMS[0].id;
      for (const item of LANDING_NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 160) {
          current = item.id;
        }
      }
      setActiveSection(current);
    };

    const onHashChange = () => {
      const hashId = window.location.hash.replace('#', '');
      if (LANDING_NAV_ITEMS.some((item) => item.id === hashId)) {
        clickScrollLockRef.current = Date.now() + 950;
        setActiveSection(hashId);
      }
    };

    window.addEventListener('scroll', detectVisibleSection, { passive: true });
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('scroll', detectVisibleSection);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const handleExploreProducts = () => {
    if (isAuthenticated) {
      navigate('/products');
    } else {
      setAuthPromptOpen(true);
    }
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    if (contact.name.trim().length < 2) errs.name = 'Please enter your name.';
    if (!validateEmail(contact.email)) errs.email = 'Please enter a valid email address.';
    if (contact.subject.trim().length < 3) errs.subject = 'Please enter a subject.';
    if (contact.message.trim().length < 10) errs.message = 'Message must be at least 10 characters.';
    setContactErrors(errs);
    setContactSent('');
    if (Object.keys(errs).length > 0) return;

    setContactSent(
      `Thank you, ${contact.name.trim()}. Your message ("${contact.subject.trim()}") has been recorded for review; sign in to interact directly with sellers or administrators.`
    );
    setContact({ name: '', email: '', subject: '', message: '' });
  };

  const selectedCat = CATEGORIES.find((c) => c.name === activeCategory) || CATEGORIES[0];
  const selectedStep = WORKFLOW_STEPS.find((s) => s.num === activeStep) || WORKFLOW_STEPS[0];

  return (
    <div className="landing-page">
      {/* Header Navigation */}
      <header className="landing-nav-wrap">
        <div className="landing-container landing-nav">
          <a href="#home" className="landing-logo" aria-label="AgriLink Home" onClick={() => handleNavSelect('home')}>
            <BrandLeafIcon />
            <span className="landing-logo-text">
              AgriLink
              <span className="landing-logo-sub">Agricultural Marketplace</span>
            </span>
          </a>

          <span className="landing-nav-divider" aria-hidden="true" />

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

          <nav className={`landing-nav-links${mobileMenuOpen ? ' is-open' : ''}`} aria-label="Public Navigation">
            <div className="landing-nav-center">
              {LANDING_NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={isActive ? 'is-active' : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleNavSelect(item.id)}
                  >
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </div>

            <span className="landing-nav-divider" aria-hidden="true" />

            <div className="landing-nav-cta">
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

      {/* Hero Section — Sunlit Farm Panorama */}
      <section id="home" className="landing-hero">
        <div className="landing-hero-backdrop" aria-hidden="true">
          <img src={heroFarmerImg} alt="" className="landing-hero-bg-img" />
          <div className="landing-hero-green-canopy" />
          <div className="landing-hero-mist" />
          <svg className="landing-hero-wave" viewBox="0 0 1440 180" preserveAspectRatio="none">
            <path d="M720 180C920 116 1150 48 1440 80V180H720Z" fill="#3B8437" fillOpacity="0.92" />
            <path d="M900 180C1095 130 1270 84 1440 112V180H900Z" fill="#194B23" />
          </svg>
          <span className="landing-hero-script">Grow Together</span>
        </div>

        {/* Subtle Botanical Corner Accents */}
        <svg className="landing-leaf-corner landing-leaf-tl" viewBox="0 0 130 100" fill="none" aria-hidden="true">
          <path d="M0 0C42 10 74 40 80 78C44 74 14 44 0 0Z" fill="#3D8526" fillOpacity="0.88" />
          <path d="M24 0C62 2 96 22 116 52C80 52 46 30 24 0Z" fill="#63A835" fillOpacity="0.82" />
        </svg>
        <svg className="landing-leaf-corner landing-leaf-bl" viewBox="0 0 130 110" fill="none" aria-hidden="true">
          <path d="M0 110C22 68 58 40 102 40C84 80 46 106 0 110Z" fill="#4E962E" fillOpacity="0.85" />
          <path d="M0 110C10 82 32 64 60 64C48 90 26 106 0 110Z" fill="#2A6624" fillOpacity="0.78" />
        </svg>

        <div className="landing-container landing-hero-inner">
          <div className="landing-hero-copy">
            <div className="landing-hero-pill">
              <span className="landing-hero-pill-ico" aria-hidden="true">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 22c0-6-4-10.5-9-12 1 6 4.5 10 9 11zm0 0c0-7.5 4.5-13 10-15-1 7-4.5 12-10 13.5z" />
                </svg>
              </span>
              <span>Welcome to AgriLink &mdash; Direct Farm Marketplace</span>
            </div>

            <h1>
              Connecting Farmers <br />
              and Buyers,{' '}
              <span className="landing-hero-accent">
                One Order
                <svg className="landing-hero-swoosh" viewBox="0 0 230 18" fill="none" aria-hidden="true">
                  <path d="M3 14C66 4 156 3 227 11" stroke="#EAB308" strokeWidth="4.5" strokeLinecap="round" />
                </svg>
              </span>{' '}
              <br />
              at a Time.
            </h1>

            <p className="landing-hero-lead">
              AgriLink is an agricultural product ordering platform that connects farmers, agricultural suppliers,
              and customers through a convenient digital marketplace.
            </p>

            <div className="landing-hero-actions">
              <button type="button" className="btn landing-btn-green landing-cta-lg" onClick={handleExploreProducts}>
                Explore Products →
              </button>
              <a href="#how-it-works" className="btn landing-cta-lg landing-btn-play" onClick={() => handleNavSelect('how-it-works')}>
                <span className="landing-play-badge" aria-hidden="true">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="6 4 20 12 6 20 6 4" />
                  </svg>
                </span>
                <span>How It Works</span>
              </a>
            </div>

            <div className="landing-trust-bar" aria-label="Marketplace Highlight">
              <div className="landing-trust-item">
                <span className="landing-trust-ico">{HERO_FEATURE_BADGE.icon}</span>
                <strong>{HERO_FEATURE_BADGE.label}</strong>
              </div>
            </div>

            {authPromptOpen && !isAuthenticated ? (
              <div className="landing-auth-prompt" role="alert">
                <strong>Sign in required to browse live seller listings</strong>
                <p>
                  Live agricultural product quantities, prices, and ordering require an authenticated buyer or seller
                  session.
                </p>
                <div className="landing-auth-prompt-actions">
                  <Link to="/login" className="btn landing-btn-green btn-sm">Sign In</Link>
                  <Link to="/register" className="btn btn-secondary btn-sm">Create Account</Link>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAuthPromptOpen(false)}>
                    Dismiss
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Our Categories Section */}
      <section id="products" className="landing-section landing-section-paper">
        <div className="landing-container">
          <div className="landing-ruled-heading">
            <span className="landing-rule" aria-hidden="true" />
            <h2>Our Categories</h2>
            <span className="landing-rule" aria-hidden="true" />
          </div>

          <div className="landing-cat-strip">
            {CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat.name;
              return (
                <article
                  key={cat.name}
                  className={`landing-cat-photo-card${isSelected ? ' is-selected' : ''}`}
                  onClick={() => setActiveCategory(cat.name)}
                >
                  <div className="landing-cat-thumb">
                    <img src={cat.image} alt={cat.name} />
                  </div>
                  <div className="landing-cat-card-body">
                    <h3>{cat.name}</h3>
                    <span className="landing-cat-units">{cat.units}</span>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Interactive Selected Category Spotlight Strip */}
          <aside className="landing-cat-focus-bar" aria-live="polite">
            <div className="landing-cat-focus-info">
              <span className="landing-cat-focus-tag">Category Focus · {selectedCat.code}</span>
              <h4>{selectedCat.name}</h4>
              <p>{selectedCat.description}</p>
            </div>
            <div className="landing-cat-focus-meta">
              <div>
                <span>Typical Produce</span>
                <strong>{selectedCat.sample}</strong>
              </div>
              <div>
                <span>Trade Units</span>
                <strong>{selectedCat.units}</strong>
              </div>
            </div>
            <div className="landing-cat-focus-cta">
              {isAuthenticated ? (
                <Link to="/products" className="btn landing-btn-gold btn-sm">Browse Live Catalogue</Link>
              ) : (
                <>
                  <Link to="/login" className="btn landing-btn-gold btn-sm">Sign In to Browse</Link>
                  <Link to="/register" className="btn btn-sm landing-btn-ghost">Register Now</Link>
                </>
              )}
            </div>
          </aside>
        </div>
      </section>

      {/* 02 / Interactive Trade Simulator: How It Works */}
      <section id="how-it-works" className="landing-section landing-section-sage">
        <div className="landing-container">
          <div className="landing-head-split">
            <div>
              <span className="landing-kicker">02 / Interactive Trade Walkthrough</span>
              <h2>How AgriLink Works</h2>
            </div>
            <p>Select any stage on the timeline to inspect how orders move from discovery to completion.</p>
          </div>

          <div className="landing-stepper-shell">
            <div className="landing-stepper-rail" role="tablist" aria-label="Order workflow steps">
              {WORKFLOW_STEPS.map((step) => {
                const isActive = activeStep === step.num;
                return (
                  <button
                    key={step.num}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`landing-stepper-item${isActive ? ' is-active' : ''}`}
                    onClick={() => setActiveStep(step.num)}
                  >
                    <span className="landing-stepper-node">{step.num}</span>
                    <div className="landing-stepper-copy">
                      <span className="landing-stepper-role">{step.role}</span>
                      <h3>{step.title}</h3>
                      <p>{step.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="landing-simulator-window" role="tabpanel" aria-live="polite">
              <div className="landing-sim-chrome">
                <div className="landing-sim-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="landing-sim-url">{selectedStep.screenUrl}</span>
                <span className="landing-sim-stage">Stage {selectedStep.num}/04</span>
              </div>

              <div className="landing-sim-body">
                <div className="landing-sim-header">
                  <span className="landing-sim-kicker">{selectedStep.role}</span>
                  <h4>{selectedStep.screenTitle}</h4>
                </div>

                <div className="landing-sim-rows">
                  {selectedStep.previewRows.map((row) => (
                    <div key={row.label} className="landing-sim-row">
                      <span>{row.label}</span>
                      <strong>{row.value}</strong>
                    </div>
                  ))}
                </div>

                <div className="landing-sim-footer">
                  <span className="landing-sim-check" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  <span>{selectedStep.previewNote}</span>
                </div>

                <div className="landing-sim-actions">
                  <Link to={isAuthenticated ? homeRouteForRole(role) : '/register'} className="btn landing-btn-gold btn-sm">
                    {isAuthenticated ? 'Open Workspace' : 'Try This Workflow'}
                  </Link>
                  <div className="landing-sim-nav">
                    {WORKFLOW_STEPS.map((s) => (
                      <button
                        key={s.num}
                        type="button"
                        aria-label={`Jump to step ${s.num}`}
                        className={`landing-sim-pip${activeStep === s.num ? ' is-active' : ''}`}
                        onClick={() => setActiveStep(s.num)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03 / About Us Showcase — Single-Screen Home-Style Seamless Blend */}
      <section id="about" className="landing-about-section">
        <div className="landing-about-backdrop" aria-hidden="true">
          <div className="landing-about-glow" />
          <div className="landing-about-media">
            <img
              src={aboutFarmerImg}
              alt="Smiling Ethiopian farmer using AgriLink on her phone surrounded by fresh baskets of tomatoes, carrots, citrus, cabbages, and farm fields"
              className="landing-about-bg-img"
            />
          </div>
          <div className="landing-about-green-tint" />
          <svg className="landing-about-wave" viewBox="0 0 1440 120" preserveAspectRatio="none">
            <path d="M0 72C260 32 560 92 880 94C1130 96 1310 56 1440 72V120H0V72Z" fill="#3B8437" fillOpacity="0.9" />
            <path d="M0 94C320 68 640 100 960 104C1190 106 1340 80 1440 94V120H0V94Z" fill="#194B23" />
          </svg>
        </div>

        <svg className="landing-leaf-corner landing-leaf-tl" viewBox="0 0 130 100" fill="none" aria-hidden="true">
          <path d="M0 0C42 10 74 40 80 78C44 74 14 44 0 0Z" fill="#3D8526" fillOpacity="0.86" />
          <path d="M24 0C62 2 96 22 116 52C80 52 46 30 24 0Z" fill="#63A835" fillOpacity="0.8" />
        </svg>
        <svg className="landing-leaf-corner landing-leaf-bl" viewBox="0 0 130 110" fill="none" aria-hidden="true">
          <path d="M0 110C22 68 58 40 102 40C84 80 46 106 0 110Z" fill="#4E962E" fillOpacity="0.82" />
          <path d="M0 110C10 82 32 64 60 64C48 90 26 106 0 110Z" fill="#2A6624" fillOpacity="0.75" />
        </svg>

        <div className="landing-container landing-about-stage">
          <div className="landing-about-left">
            <div className="landing-hero-pill landing-about-pill">
              <span className="landing-hero-pill-ico" aria-hidden="true">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 22c0-6-4-10.5-9-12 1 6 4.5 10 9 11zm0 0c0-7.5 4.5-13 10-15-1 7-4.5 12-10 13.5z" />
                </svg>
              </span>
              <span>About Us · Ethiopian Farm Network</span>
            </div>

            <h2 className="landing-about-title">
              About{' '}
              <span className="landing-hero-accent">
                AgriLink
                <svg className="landing-hero-swoosh" viewBox="0 0 230 18" fill="none" aria-hidden="true">
                  <path d="M3 14C66 4 156 3 227 11" stroke="#EAB308" strokeWidth="4.5" strokeLinecap="round" />
                </svg>
              </span>
            </h2>

            <p className="landing-about-lead">
              Connecting Ethiopian farmers with markets and knowledge.
            </p>

            <div className="landing-about-deck">
              {ABOUT_PILLARS.map((pillar) => (
                <article key={pillar.title} className="landing-about-deck-card">
                  <div className="landing-about-card-icon" aria-hidden="true">
                    {pillar.icon}
                  </div>
                  <div className="landing-about-card-copy">
                    <h3>{pillar.title}</h3>
                    <p>{pillar.desc}</p>
                  </div>
                </article>
              ))}
            </div>

            <div className="landing-about-why-bar">
              <div className="landing-why-heading landing-why-heading--compact">
                <span className="landing-why-rule" aria-hidden="true" />
                <h3>Why AgriLink?</h3>
                <span className="landing-why-rule" aria-hidden="true" />
              </div>

              <div className="landing-why-compact-grid">
                {WHY_AGRILINK_ITEMS.map((item) => (
                  <div key={item.title} className="landing-why-chip">
                    <div className="landing-why-chip-ico">{item.icon}</div>
                    <div>
                      <h4>{item.title}</h4>
                      <p>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 04 / Modern Split Contact Hub */}
      <section id="contact" className="landing-section landing-section-sage">
        <div className="landing-container">
          <div className="landing-contact-shell">
            <div className="landing-contact-panel">
              <div>
                <span className="landing-kicker landing-kicker--gold">04 / Get In Touch</span>
                <h2>Contact Us</h2>
                <p className="landing-contact-sub">
                  Have questions about onboarding farm listings, placing wholesale orders, or collaborating with local
                  producers? Send our team a direct inquiry.
                </p>

                <div className="landing-topic-wrap">
                  <span className="landing-topic-label">Quick Inquiry Topics</span>
                  <div className="landing-topic-chips">
                    {CONTACT_TOPICS.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        className={`landing-topic-chip${contact.subject === topic ? ' is-selected' : ''}`}
                        onClick={() => setContact((c) => ({ ...c, subject: topic }))}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="landing-contact-info">
                <div className="landing-contact-row">
                  <span className="landing-contact-ico" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </span>
                  <div>
                    <strong>Marketplace Coverage</strong>
                    <span>Injibara &amp; Awi Zone Agricultural Producers</span>
                  </div>
                </div>
                <div className="landing-contact-row">
                  <span className="landing-contact-ico" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </span>
                  <div>
                    <strong>Trading Hours</strong>
                    <span>Mon – Sat · EAT (Africa/Addis_Ababa)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="landing-contact-form-wrap">
              <div className="landing-form-header">
                <h3>Send a Direct Message</h3>
                <span>All fields are validated before submission.</span>
              </div>
              {contactSent ? <div className="alert alert-success" role="status">{contactSent}</div> : null}
              <form onSubmit={handleContactSubmit} noValidate>
                <div className="landing-form-row">
                  <FormField id="contact-name" label="Name" error={contactErrors.name}>
                    <input
                      id="contact-name"
                      value={contact.name}
                      onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                      placeholder="Your full name"
                    />
                  </FormField>
                  <FormField id="contact-email" label="Email" error={contactErrors.email}>
                    <input
                      id="contact-email"
                      type="email"
                      value={contact.email}
                      onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                      placeholder="you@example.com"
                    />
                  </FormField>
                </div>
                <FormField id="contact-subject" label="Subject" error={contactErrors.subject}>
                  <input
                    id="contact-subject"
                    value={contact.subject}
                    onChange={(e) => setContact((c) => ({ ...c, subject: e.target.value }))}
                    placeholder="Choose a quick topic or type your subject"
                  />
                </FormField>
                <FormField id="contact-message" label="Message" error={contactErrors.message}>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={contact.message}
                    onChange={(e) => setContact((c) => ({ ...c, message: e.target.value }))}
                    placeholder="Write your question, product inquiry, or onboarding details..."
                  />
                </FormField>
                <button type="submit" className="btn landing-btn-green landing-submit-btn">
                  Send Message →
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container landing-footer-grid">
          <div>
            <div className="landing-logo landing-logo--footer" style={{ marginBottom: 12 }}>
              <BrandLeafIcon />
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
              <li><a href="#home" onClick={() => handleNavSelect('home')}>Home</a></li>
              <li><a href="#about" onClick={() => handleNavSelect('about')}>About Us</a></li>
              <li><a href="#products" onClick={() => handleNavSelect('products')}>Products</a></li>
              <li><a href="#how-it-works" onClick={() => handleNavSelect('how-it-works')}>How It Works</a></li>
              <li><a href="#contact" onClick={() => handleNavSelect('contact')}>Contact Us</a></li>
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/register">Register</Link></li>
            </ul>
          </div>
          <div>
            <h4>Product Categories</h4>
            <ul className="landing-footer-links">
              {CATEGORIES.map((c) => (
                <li key={c.name}><a href="#products" onClick={() => handleNavSelect('products')}>{c.name}</a></li>
              ))}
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
