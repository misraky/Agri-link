import { Link } from 'react-router-dom';
import heroAgricultureImg from '../../assets/hero-agriculture.jpg';
import greenFarmlandImg from '../../assets/login-green-bg.jpg';
import { PublicProductsLayout } from '../../components/PublicProductsLayout';
import './AboutUsPage.css';

const WHO_HIGHLIGHTS = [
  {
    title: 'Centralized Product Information',
    desc: 'Browse structured listings with descriptions, unit prices in ETB, quantities, and locations.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
  },
  {
    title: 'Direct Seller & Buyer Connections',
    desc: 'Connect farmers and agricultural suppliers with buyers in one shared marketplace.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    title: 'Transparent Ordering Workflow',
    desc: 'Submit seller-grouped purchase requests and follow each order status clearly.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    ),
  },
];

const OFFER_ITEMS = [
  {
    title: 'Product Discovery',
    desc: 'Help buyers explore agricultural products available from registered sellers.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
  {
    title: 'Product Categories',
    desc: 'Organize agricultural products into categories for easier browsing.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
  },
  {
    title: 'Seller Connections',
    desc: 'Help buyers discover sellers and access their available product information.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    ),
  },
  {
    title: 'Product Information',
    desc: 'Provide product descriptions, images, prices, and availability information where provided.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </svg>
    ),
  },
  {
    title: 'Online Ordering',
    desc: 'Support the existing ordering process between buyers and sellers.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
      </svg>
    ),
  },
  {
    title: 'Product Management',
    desc: 'Allow registered sellers to manage their agricultural product listings through the existing seller dashboard.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
      </svg>
    ),
  },
];

const SELLER_PROCESS = [
  'Register or sign in.',
  'Access the seller dashboard.',
  'Upload and manage agricultural products.',
  'Receive and manage orders using the existing system.',
];

const BUYER_PROCESS = [
  'Visit AgriLink.',
  'Explore products and categories.',
  'View product details and seller information.',
  'Sign in or register when required.',
  'Use the existing ordering functionality.',
];

const WHY_CHOOSE_BENEFITS = [
  'Convenient product discovery.',
  'Organized agricultural product categories.',
  'Easier access to product information.',
  'Direct connections between buyers and sellers.',
  'Centralized product listings.',
  'A simple and user-friendly experience.',
];

export function AboutUsPage() {
  return (
    <PublicProductsLayout activeNav="about">
      <div className="about-page">
        {/* A. Hero Section */}
        <section className="about-hero about-glass" aria-labelledby="about-hero-heading">
          <div className="about-hero-copy">
            <span className="about-kicker">AgriLink Marketplace</span>
            <h1 id="about-hero-heading">About AgriLink</h1>
            <p className="about-hero-subtitle">
              Building a stronger connection between agricultural product sellers and buyers.
            </p>
            <p className="about-hero-desc">
              AgriLink is an agricultural marketplace designed to make discovering agricultural products and connecting
              with sellers easier, bringing structured product listings and purchase requests together in one clear
              platform.
            </p>
            <div className="about-hero-actions">
              <Link to="/marketplace" className="btn landing-btn-green landing-cta-lg">
                Explore Products →
              </Link>
              <Link to="/how-it-works" className="btn landing-btn-play landing-cta-lg">
                How It Works
              </Link>
            </div>
          </div>

          <div className="about-hero-media">
            <img
              src={greenFarmlandImg}
              alt="Bright green cultivated agricultural terraced farmland under soft daylight"
            />
            <div className="about-hero-caption">
              Supporting transparent and accessible agricultural trade
            </div>
          </div>
        </section>

        {/* B. Who We Are */}
        <section className="about-who-card about-glass" aria-labelledby="about-who-heading">
          <div className="about-who-copy">
            <span className="about-kicker">Who We Are</span>
            <h2 id="about-who-heading">Who We Are</h2>
            <p>
              AgriLink is an agricultural product information and ordering platform that connects sellers and buyers
              through a centralized digital marketplace. It provides a convenient way to discover agricultural products,
              explore product information, and connect with sellers.
            </p>
            <p>
              Instead of relying on scattered phone calls or informal messages to learn what produce is available,
              AgriLink organizes listings by category, price, quantity, and location so buyers and sellers can interact
              with shared, structured records.
            </p>
          </div>

          <div className="about-who-highlights">
            {WHO_HIGHLIGHTS.map((item) => (
              <div key={item.title} className="about-who-highlight-item">
                <span className="about-who-ico">{item.icon}</span>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* C. Our Mission & D. Our Vision */}
        <section className="about-mv-grid" aria-label="Mission and Vision">
          <article className="about-mv-card about-mv-card--mission about-glass">
            <div className="about-mv-head">
              <span className="about-mv-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="12" r="6" />
                  <circle cx="12" cy="12" r="2" />
                </svg>
              </span>
              <h2>Our Mission</h2>
            </div>
            <p>
              To make agricultural product information more accessible and simplify the connection between agricultural
              sellers and buyers through a convenient and reliable digital platform.
            </p>
          </article>

          <article className="about-mv-card about-mv-card--vision about-glass">
            <div className="about-mv-head">
              <span className="about-mv-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </span>
              <h2>Our Vision</h2>
            </div>
            <p>
              To become a trusted digital marketplace that strengthens connections between agricultural sellers and buyers
              and supports more accessible agricultural trade.
            </p>
          </article>
        </section>

        {/* E. What AgriLink Offers */}
        <section className="about-section about-glass" aria-labelledby="about-offers-heading">
          <div className="about-section-head">
            <div>
              <span className="about-kicker">Platform Capabilities</span>
              <h2 id="about-offers-heading">What AgriLink Offers</h2>
            </div>
            <p className="about-section-lead">
              Practical features built around product discovery, clear seller details, catalog management, and
              structured purchase requests.
            </p>
          </div>

          <div className="about-offers-grid">
            {OFFER_ITEMS.map((item) => (
              <article key={item.title} className="about-offer-card">
                <span className="about-offer-icon">{item.icon}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* F. How AgriLink Works */}
        <section className="about-section about-glass" aria-labelledby="about-how-heading">
          <div className="about-section-head">
            <div>
              <span className="about-kicker">Platform Process</span>
              <h2 id="about-how-heading">How AgriLink Works</h2>
            </div>
            <p className="about-section-lead">
              A clear role-based workflow designed for agricultural sellers managing stock and buyers placing purchase
              requests.
            </p>
          </div>

          <div className="about-process-grid">
            <article className="about-process-card about-process-card--seller">
              <div className="about-process-header">
                <h3>For Sellers</h3>
                <span className="about-process-badge about-process-badge--seller">Seller Portal</span>
              </div>
              <ol className="about-process-list">
                {SELLER_PROCESS.map((step, idx) => (
                  <li key={step} className="about-process-step">
                    <span className="about-process-num" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </article>

            <article className="about-process-card about-process-card--buyer">
              <div className="about-process-header">
                <h3>For Buyers</h3>
                <span className="about-process-badge about-process-badge--buyer">Buyer Portal</span>
              </div>
              <ol className="about-process-list">
                {BUYER_PROCESS.map((step, idx) => (
                  <li key={step} className="about-process-step">
                    <span className="about-process-num" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </article>
          </div>
        </section>

        {/* G. Why Choose AgriLink? */}
        <section className="about-section about-glass" aria-labelledby="about-why-heading">
          <div className="about-section-head">
            <div>
              <span className="about-kicker">Platform Benefits</span>
              <h2 id="about-why-heading">Why Choose AgriLink?</h2>
            </div>
            <p className="about-section-lead">
              Designed to make finding agricultural produce and coordinating purchase requests simpler and more
              organized.
            </p>
          </div>

          <div className="about-why-grid">
            <div className="about-why-photo">
              <img
                src={heroAgricultureImg}
                alt="Freshly harvested grains, onions, tomatoes, peppers, and honey arranged on a wooden farm table"
              />
            </div>

            <ul className="about-benefits-list">
              {WHY_CHOOSE_BENEFITS.map((benefit) => (
                <li key={benefit} className="about-benefit-item">
                  <span className="about-benefit-check" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* H. Call-to-Action Section */}
        <section className="about-cta-banner" aria-labelledby="about-cta-heading">
          <div className="about-cta-copy">
            <h2 id="about-cta-heading">Be Part of the AgriLink Marketplace</h2>
            <p>
              Whether you are looking to discover agricultural products or share your products with buyers, AgriLink
              provides a platform to connect.
            </p>
          </div>
          <div className="about-cta-actions">
            <Link to="/marketplace" className="btn landing-btn-green landing-cta-lg">
              Explore Products →
            </Link>
            <Link to="/register?role=SELLER" className="btn landing-btn-gold landing-cta-lg">
              Join as a Seller
            </Link>
          </div>
        </section>
      </div>
    </PublicProductsLayout>
  );
}
