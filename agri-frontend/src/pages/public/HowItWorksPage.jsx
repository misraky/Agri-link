import { useState } from 'react';
import { Link } from 'react-router-dom';
import heroAgricultureImg from '../../assets/hero-agriculture.jpg';
import greenTerraceImg from '../../assets/login-green-bg.jpg';
import { PublicProductsLayout } from '../../components/PublicProductsLayout';
import { PUBLIC_CATEGORY_DEFINITIONS } from '../../utils/categoryMeta';
import './HowItWorksPage.css';

const OVERVIEW_STEPS = [
  {
    num: '01',
    title: 'Join AgriLink',
    desc: 'Create an account as a Buyer to source agricultural produce or as a Seller to showcase farm inventory.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7" r="4" />
        <line x1="20" y1="8" x2="20" y2="14" />
        <line x1="23" y1="11" x2="17" y2="11" />
      </svg>
    ),
  },
  {
    num: '02',
    title: 'Discover or Upload Products',
    desc: 'Buyers browse active listings by keyword and category; Sellers upload produce details, photos, prices, and stock.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
  {
    num: '03',
    title: 'Connect Buyers and Sellers',
    desc: 'Every active product listing shows the seller’s business name, contact person, phone number, and location.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    ),
  },
  {
    num: '04',
    title: 'Place and Manage Orders',
    desc: 'Buyers submit purchase requests from the Request Basket; Sellers accept, reject, or complete orders with full status history.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <polyline points="9 14 11 16 15 12" />
      </svg>
    ),
  },
];

const BUYER_STEPS = [
  {
    step: 'Step 1',
    title: 'Create an Account',
    desc: "Register on AgriLink and create a buyer account to access the platform's ordering functionality.",
    detail: 'Select Buyer on /register with your full name, phone number, email, and password.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    step: 'Step 2',
    title: 'Explore Agricultural Products',
    desc: 'Browse agricultural products uploaded by registered sellers. Explore different product categories and search for the products you need.',
    detail: 'Filter by category, search by keyword, and sort by newest or price.',
    showCategories: true,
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
    step: 'Step 3',
    title: 'View Product Details',
    desc: 'Select a product to view its available information, including images, descriptions, prices, quantities, and seller information.',
    detail: 'Check ETB unit price, stock availability (KG, QUINTAL, BAG, LITRE, PIECE), and farm location.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
  {
    step: 'Step 4',
    title: 'Connect with Sellers',
    desc: 'Contact the seller when you need additional information about a product, its availability, or its price.',
    detail: 'Use the seller’s business name, contact person, phone number, and location displayed on the product detail page, or include a note in your purchase request.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    ),
  },
  {
    step: 'Step 5',
    title: 'Place an Order',
    desc: "Select the products you want and submit an order using AgriLink's existing ordering process.",
    detail: 'Add items to your Request Basket (grouped by seller), add an optional pickup/packaging note, and submit.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
      </svg>
    ),
  },
  {
    step: 'Step 6',
    title: 'Manage and Track Orders',
    desc: 'View your orders and follow their progress through the available order statuses in your buyer dashboard.',
    detail: 'Inspect PENDING, ACCEPTED, COMPLETED, REJECTED, or CANCELLED statuses, status history, notifications, and cancel/recover actions.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <path d="M9 12h6M9 16h4" />
      </svg>
    ),
  },
];

const SELLER_STEPS = [
  {
    step: 'Step 1',
    title: 'Register as a Seller',
    desc: 'Create an AgriLink account and select the seller role through the existing registration process.',
    detail: 'Choose Seller (Farmer / Supplier) and enter your business/farm name and primary location.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7" r="4" />
        <path d="M20 8v6M23 11h-6" />
      </svg>
    ),
  },
  {
    step: 'Step 2',
    title: 'Set Up Your Seller Profile',
    desc: 'Complete your seller profile using the information supported by the existing application.',
    detail: 'Maintain your full name, phone number, business name, location, and farm description on the Profile page.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 9l9-6 9 6v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  {
    step: 'Step 3',
    title: 'Upload Agricultural Products',
    desc: 'Add your agricultural products by providing product names, descriptions, images, prices, available quantities, and categories.',
    detail: 'Supports up to 5 photos per product, ETB pricing, low-stock alert thresholds, and bulk CSV product import.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    step: 'Step 4',
    title: 'Manage Your Products',
    desc: 'Access your seller dashboard to view, update, and manage your uploaded agricultural products.',
    detail: 'Edit pricing or stock, replace or delete photos, hide/restore listings, and monitor low-stock alerts.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
      </svg>
    ),
  },
  {
    step: 'Step 5',
    title: 'Receive and Manage Orders',
    desc: 'View incoming buyer orders and manage them through the existing order management functionality.',
    detail: 'Open Incoming Orders to inspect requested items, quantities, ETB totals, and buyer notes.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    ),
  },
  {
    step: 'Step 6',
    title: 'Update Order Status',
    desc: 'Update order progress using the order statuses supported by AgriLink so buyers can see the current status of their orders.',
    detail: 'Accept or reject PENDING requests (with a required rejection reason), and mark ACCEPTED orders as COMPLETED.',
    icon: (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    ),
  },
];

const CONNECTION_POINTS = [
  {
    title: 'Sellers publish structured produce listings',
    desc: 'Registered sellers list crops and farm goods with categories, unit prices in ETB, available stock, locations, and photos.',
  },
  {
    title: 'Active listings appear in the marketplace',
    desc: 'Products with ACTIVE status are visible in both the public Marketplace and the signed-in Buyer catalogue; hidden listings stay private.',
  },
  {
    title: 'Buyers search, filter, and compare offerings',
    desc: 'Visitors and buyers filter across categories, keywords, price, and location to find matching produce.',
  },
  {
    title: 'Direct seller contact details on every listing',
    desc: 'Each product detail view displays the seller’s business name, contact name, phone number, and locality.',
  },
  {
    title: 'Seller-grouped Request Basket submission',
    desc: 'Signed-in buyers submit purchase requests grouped by seller, reserving stock atomically at order creation.',
  },
  {
    title: 'Shared order lifecycle and status history',
    desc: 'Sellers update incoming orders through PENDING, ACCEPTED, COMPLETED, or REJECTED while both parties view the same audit trail.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'What is AgriLink?',
    a: 'AgriLink is an Agricultural Product Information and Ordering System that connects agricultural sellers (farmers and suppliers) with buyers in one structured marketplace. It supports product discovery, seller-grouped purchase requests, order lifecycle tracking, and summary reporting without an online payment gateway.',
  },
  {
    q: 'Who can register on AgriLink?',
    a: 'Anyone looking to buy or sell agricultural produce can register through the Create Account page as either a Buyer or a Seller (Farmer / Supplier). Platform categories, users, and listing moderation are managed by Administrators.',
  },
  {
    q: 'How can I become a seller?',
    a: 'Go to the Register page, choose "Seller (Farmer / Supplier)" under Account Role, and fill in your full name, phone number, email, password, Business / Farm Name, Primary Location, and an optional farm description. Once registered, your Seller Dashboard opens immediately.',
  },
  {
    q: 'How can I upload agricultural products?',
    a: 'After signing in as a Seller, open "My Products" from your dashboard sidebar. Enter the product name, select a category, set the ETB price, quantity, unit (KG, QUINTAL, LITRE, PIECE, or BAG), location, and low-stock threshold. You can also upload up to 5 product images or bulk-import products via CSV.',
  },
  {
    q: 'How can I find products by category?',
    a: 'Visit the public Products Marketplace (/marketplace) and click any category pill such as Cereals and Grains, Vegetables, Fruits, Pulses and Legumes, Oilseeds, or Other Agricultural Products. Signed-in buyers can also filter by category, keyword, price range, and location on the Browse Products page.',
  },
  {
    q: 'How can I contact a seller?',
    a: 'Open any product to view its Product Details page, where the Seller Information card displays the seller’s business name, contact person, phone number, and location. When placing an order in the Request Basket, you can also include a written note for the seller.',
  },
  {
    q: 'How can I place an order?',
    a: 'Sign in with a Buyer account, open a product’s detail page, enter the quantity you want (within available stock), and click "Add to Request Basket". Then open your Request Basket, review items grouped by seller, add an optional note, and click "Submit Purchase Request".',
  },
  {
    q: 'How can I check my order status?',
    a: 'Sign in as a Buyer and open "My Orders" to view all your purchase requests, filter by status (PENDING, ACCEPTED, COMPLETED, REJECTED, or CANCELLED), and inspect the timestamped Status History. AgriLink also sends in-app notifications whenever an order status changes.',
  },
  {
    q: 'How can I get assistance from the AgriLink team?',
    a: 'Visit the Contact Us section on the AgriLink home page to submit a direct inquiry with your name, email, subject (such as Seller Onboarding, Wholesale Produce Inquiry, or Order Support), and message.',
  },
];

export function HowItWorksPage() {
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const toggleFaq = (idx) => {
    setOpenFaqIdx((current) => (current === idx ? null : idx));
  };

  return (
    <PublicProductsLayout activeNav="how-it-works">
      <div className="hiw-page">
        {/* 2. Hero Section */}
        <section className="hiw-hero hiw-glass" aria-labelledby="hiw-hero-heading">
          <div className="hiw-hero-copy">
            <span className="hiw-kicker">AgriLink Platform Guide</span>
            <h1 id="hiw-hero-heading">How AgriLink Works</h1>
            <p className="hiw-hero-subtitle">
              Connecting agricultural product sellers and buyers through a simple and convenient digital marketplace.
            </p>
            <p className="hiw-hero-desc">
              Whether you want to discover agricultural products or sell your agricultural produce, AgriLink makes it
              easier to connect, explore products, and manage orders.
            </p>
            <div className="hiw-hero-actions">
              <Link to="/marketplace" className="btn landing-btn-green landing-cta-lg">
                Explore Products →
              </Link>
              <Link to="/register" className="btn landing-btn-play landing-cta-lg">
                Join AgriLink
              </Link>
            </div>
          </div>

          <div className="hiw-hero-media">
            <img
              src={heroAgricultureImg}
              alt="Fresh grains, vegetables, pulses, and natural honey harvested from green agricultural fields"
            />
            <div className="hiw-hero-media-caption">
              Structured agricultural produce discovery and purchase-request management
            </div>
          </div>
        </section>

        {/* 3. How AgriLink Works – Overview */}
        <section className="hiw-section hiw-glass" aria-labelledby="hiw-overview-heading">
          <div className="hiw-section-head">
            <div>
              <span className="hiw-kicker">Platform Overview</span>
              <h2 id="hiw-overview-heading">Four Clear Steps From Discovery to Order Completion</h2>
            </div>
            <p className="hiw-section-lead">
              Buyers and sellers each have dedicated workspaces and responsibilities inside AgriLink while sharing the
              same transparent catalogue and order lifecycle.
            </p>
          </div>

          <div className="hiw-overview-flow">
            {OVERVIEW_STEPS.map((item) => (
              <article key={item.num} className="hiw-overview-step">
                <div className="hiw-overview-top">
                  <span className="hiw-overview-ico">{item.icon}</span>
                  <span className="hiw-overview-num">Step {item.num}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </article>
            ))}
          </div>

          <div className="hiw-role-split-note">
            <span>
              Buyers browse listings, contact sellers, and submit purchase requests. Sellers maintain profiles, upload
              produce, and manage incoming orders.
            </span>
            <div className="hiw-role-jump-links">
              <a href="#buyer-journey" className="btn btn-secondary btn-sm">
                Buyer Journey
              </a>
              <a href="#seller-journey" className="btn btn-secondary btn-sm">
                Seller Journey
              </a>
            </div>
          </div>
        </section>

        {/* 4. How It Works for Buyers */}
        <section id="buyer-journey" className="hiw-section hiw-glass hiw-buyer-section" aria-labelledby="hiw-buyers-heading">
          <div className="hiw-section-head">
            <div>
              <span className="hiw-role-pill hiw-role-pill--buyer">Buyer Workflow</span>
              <h2 id="hiw-buyers-heading">For Buyers – Find and Order Agricultural Products</h2>
            </div>
            <p className="hiw-section-lead">
              Explore live seller listings publicly, check full product and seller details, and submit structured
              purchase requests with a Buyer account.
            </p>
          </div>

          <div className="hiw-steps-grid">
            {BUYER_STEPS.map((item) => (
              <article key={item.step} className="hiw-step-card">
                <div className="hiw-step-card-head">
                  <span className="hiw-step-icon">{item.icon}</span>
                  <div>
                    <span className="hiw-step-label">{item.step}</span>
                    <h3>{item.title}</h3>
                  </div>
                </div>
                <p>{item.desc}</p>
                {item.showCategories ? (
                  <div className="hiw-cat-chips" aria-label="Available product categories">
                    {PUBLIC_CATEGORY_DEFINITIONS.map((cat) => (
                      <Link
                        key={cat.code}
                        to={`/marketplace?category=${encodeURIComponent(cat.name)}`}
                        className="hiw-cat-chip"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                ) : null}
                <div className="hiw-step-detail">{item.detail}</div>
              </article>
            ))}
          </div>

          <div className="hiw-section-cta">
            <p>Ready to browse fresh cereals, vegetables, fruits, pulses, oilseeds, and farm goods?</p>
            <Link to="/marketplace" className="btn landing-btn-green">
              Start Exploring Products →
            </Link>
          </div>
        </section>

        {/* 5. How It Works for Sellers */}
        <section id="seller-journey" className="hiw-section hiw-glass hiw-seller-section" aria-labelledby="hiw-sellers-heading">
          <div className="hiw-section-head">
            <div>
              <span className="hiw-role-pill hiw-role-pill--seller">Seller Workflow</span>
              <h2 id="hiw-sellers-heading">For Sellers – Showcase and Sell Agricultural Products</h2>
            </div>
            <p className="hiw-section-lead">
              Register as a Farmer or Agricultural Supplier, publish produce with photos and inventory quantities, and
              manage incoming buyer orders from your Seller Dashboard.
            </p>
          </div>

          <div className="hiw-steps-grid">
            {SELLER_STEPS.map((item) => (
              <article key={item.step} className="hiw-step-card">
                <div className="hiw-step-card-head">
                  <span className="hiw-step-icon">{item.icon}</span>
                  <div>
                    <span className="hiw-step-label">{item.step}</span>
                    <h3>{item.title}</h3>
                  </div>
                </div>
                <p>{item.desc}</p>
                <div className="hiw-step-detail">{item.detail}</div>
              </article>
            ))}
          </div>

          <div className="hiw-section-cta">
            <p>Want to publish your agricultural produce and manage buyer orders in one place?</p>
            <Link to="/register?role=SELLER" className="btn landing-btn-gold">
              Start Selling on AgriLink →
            </Link>
          </div>
        </section>

        {/* 6. How Buyers and Sellers Connect */}
        <section className="hiw-section hiw-glass" aria-labelledby="hiw-connect-heading">
          <div className="hiw-section-head">
            <div>
              <span className="hiw-kicker">Marketplace Flow</span>
              <h2 id="hiw-connect-heading">Bringing Buyers and Sellers Together</h2>
            </div>
            <p className="hiw-section-lead">
              How sellers, active product listings, buyers, and purchase requests connect inside the existing AgriLink
              platform.
            </p>
          </div>

          <div className="hiw-connect-grid">
            <ul className="hiw-connect-list">
              {CONNECTION_POINTS.map((point, idx) => (
                <li key={point.title} className="hiw-connect-item">
                  <span className="hiw-connect-bullet" aria-hidden="true">
                    {idx + 1}
                  </span>
                  <div>
                    <strong>{point.title}</strong>
                    <span>{point.desc}</span>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="hiw-diagram-card" aria-label="AgriLink marketplace connection diagram">
              <div className="hiw-diagram-photo">
                <img
                  src={greenTerraceImg}
                  alt="Green cultivated highland agricultural fields connected by AgriLink"
                />
                <span className="hiw-diagram-photo-tag">AgriLink Marketplace Cycle</span>
              </div>

              <div className="hiw-diagram-nodes">
                <div className="hiw-diagram-node">
                  <span className="hiw-diagram-node-tag">Sellers</span>
                  <strong>Upload &amp; Price Produce</strong>
                  <span>Manage active/hidden status, stock units, and up to 5 photos.</span>
                </div>
                <span className="hiw-diagram-arrow" aria-hidden="true">
                  →
                </span>
                <div className="hiw-diagram-node">
                  <span className="hiw-diagram-node-tag">Products</span>
                  <strong>Public &amp; Buyer Catalogue</strong>
                  <span>ACTIVE listings display price, quantity, location, and seller contact info.</span>
                </div>
              </div>

              <div className="hiw-diagram-center">
                <strong>Direct Seller Contact + Purchase Request Orders</strong>
                <span>
                  Buyers call sellers directly using listed phone details or submit seller-grouped requests in the
                  Request Basket.
                </span>
              </div>

              <div className="hiw-diagram-nodes">
                <div className="hiw-diagram-node">
                  <span className="hiw-diagram-node-tag">Buyers</span>
                  <strong>Discover &amp; Request</strong>
                  <span>Filter listings, submit orders, and track status history.</span>
                </div>
                <span className="hiw-diagram-arrow" aria-hidden="true">
                  ↔
                </span>
                <div className="hiw-diagram-node">
                  <span className="hiw-diagram-node-tag">Orders</span>
                  <strong>Shared Lifecycle</strong>
                  <span>PENDING → ACCEPTED → COMPLETED (or REJECTED / CANCELLED).</span>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* 7. Frequently Asked Questions */}
        <section className="hiw-section hiw-glass" aria-labelledby="hiw-faq-heading">
          <div className="hiw-section-head">
            <div>
              <span className="hiw-kicker">Help &amp; Guidance</span>
              <h2 id="hiw-faq-heading">Frequently Asked Questions</h2>
            </div>
            <p className="hiw-section-lead">
              Answers based on how AgriLink’s registration, catalogue, seller contact, and order lifecycle work today.
            </p>
          </div>

          <div className="hiw-faq-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              const panelId = `hiw-faq-panel-${idx}`;
              const btnId = `hiw-faq-btn-${idx}`;
              return (
                <div key={item.q} className={`hiw-faq-item${isOpen ? ' is-open' : ''}`}>
                  <button
                    id={btnId}
                    type="button"
                    className="hiw-faq-trigger"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleFaq(idx)}
                  >
                    <span>{item.q}</span>
                    <span className="hiw-faq-chevron" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </span>
                  </button>
                  {isOpen ? (
                    <div id={panelId} role="region" aria-labelledby={btnId} className="hiw-faq-panel">
                      {item.a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        {/* 8. Final Call-to-Action Section */}
        <section className="hiw-cta-banner" aria-labelledby="hiw-cta-heading">
          <div className="hiw-cta-copy">
            <h2 id="hiw-cta-heading">Ready to Get Started with AgriLink?</h2>
            <p>
              Whether you are looking for agricultural products or want to showcase your products to buyers, AgriLink
              brings you closer to the agricultural marketplace.
            </p>
          </div>
          <div className="hiw-cta-actions">
            <Link to="/marketplace" className="btn landing-btn-green landing-cta-lg">
              Explore Products →
            </Link>
            <Link to="/register?role=SELLER" className="btn landing-btn-gold landing-cta-lg">
              Become a Seller
            </Link>
          </div>
        </section>
      </div>
    </PublicProductsLayout>
  );
}
