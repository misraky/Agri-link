import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { contactApi } from '../../api/otherApis';
import heroAgricultureImg from '../../assets/hero-agriculture.jpg';
import greenFarmlandImg from '../../assets/login-green-bg.jpg';
import { AsyncButton } from '../../components/AsyncButton';
import { FormField } from '../../components/FormField';
import { PublicProductsLayout } from '../../components/PublicProductsLayout';
import { validateEmail } from '../../utils/formatters';
import './ContactUsPage.css';

const INQUIRY_TOPICS = [
  'Seller Onboarding',
  'Wholesale Produce Inquiry',
  'Order Support',
  'Platform Feedback',
];

const FAQ_ITEMS = [
  {
    q: 'What is AgriLink?',
    a: 'AgriLink is an Agricultural Product Information and Ordering System that connects agricultural sellers (farmers and suppliers) and buyers in one digital marketplace for browsing listings, viewing seller details, and submitting purchase requests.',
  },
  {
    q: 'How can I browse agricultural products?',
    a: 'Visit the public Products page to search by keyword, filter by active categories (such as Cereals and Grains, Vegetables, Fruits, Pulses and Legumes, Oilseeds, and Other Agricultural Products), and sort by newest or price. Signed-in buyers can also filter by price range and location.',
  },
  {
    q: 'How can I become a seller?',
    a: 'Open the Register page, select Seller (Farmer / Supplier) under Account Role, and provide your full name, phone number, email, password, business or farm name, and primary location. Once registered, you can manage listings and incoming orders from your Seller Dashboard.',
  },
  {
    q: 'How can I contact a seller?',
    a: 'Open any product listing to view its Product Details page, where the Seller Information card displays the seller’s business name, contact person, phone number, and location. Signed-in buyers can also attach a note when submitting a purchase request in the Request Basket.',
  },
  {
    q: 'How can I get assistance with an order?',
    a: 'Sign in and open My Orders (for buyers) or Incoming Orders (for sellers) to check the current order status (PENDING, ACCEPTED, COMPLETED, REJECTED, or CANCELLED) and status history, or reach the seller directly via the contact details on the listing. You can also send our team a message using the form above.',
  },
];

function createSubmissionToken() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `contact-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getConfiguredContactInfo(overrideInfo) {
  const email = (overrideInfo?.email ?? import.meta.env.VITE_CONTACT_EMAIL ?? '').trim();
  const phone = (overrideInfo?.phone ?? import.meta.env.VITE_CONTACT_PHONE ?? '').trim();
  const location = (overrideInfo?.location ?? import.meta.env.VITE_CONTACT_LOCATION ?? 'Injibara & Awi Zone Agricultural Producers').trim();
  const hours = (overrideInfo?.hours ?? import.meta.env.VITE_CONTACT_HOURS ?? 'Mon – Sat · EAT (Africa/Addis_Ababa)').trim();
  return { email, phone, location, hours };
}

export function ContactUsPage({ contactInfo }) {
  const resolvedInfo = getConfiguredContactInfo(contactInfo);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const submittingRef = useRef(false);
  const submissionTokenRef = useRef(createSubmissionToken());

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateForm = () => {
    const nextErrors = {};
    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const subject = form.subject.trim();
    const message = form.message.trim();

    if (!fullName) {
      nextErrors.fullName = 'Full name is required.';
    } else if (fullName.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters.';
    } else if (fullName.length > 120) {
      nextErrors.fullName = 'Full name must not exceed 120 characters.';
    }

    if (!email) {
      nextErrors.email = 'Email address is required.';
    } else if (!validateEmail(email)) {
      nextErrors.email = 'Please enter a valid email address.';
    } else if (email.length > 180) {
      nextErrors.email = 'Email address must not exceed 180 characters.';
    }

    if (!subject) {
      nextErrors.subject = 'Subject is required.';
    } else if (subject.length < 3) {
      nextErrors.subject = 'Subject must be at least 3 characters.';
    } else if (subject.length > 180) {
      nextErrors.subject = 'Subject must not exceed 180 characters.';
    }

    if (!message) {
      nextErrors.message = 'Message is required.';
    } else if (message.length < 10) {
      nextErrors.message = 'Message must be at least 10 characters.';
    } else if (message.length > 2000) {
      nextErrors.message = 'Message must not exceed 2000 characters.';
    }

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;

    setSubmitSuccess('');
    setSubmitError('');

    const validationErrors = validateForm();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const response = await contactApi.submit({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
        submissionToken: submissionTokenRef.current,
      });

      setSubmitSuccess(
        `Thank you, ${response?.fullName || form.fullName.trim()}. Your message ("${response?.subject || form.subject.trim()}") has been received by the AgriLink team.`
      );
      setForm({ fullName: '', email: '', subject: '', message: '' });
      setErrors({});
      submissionTokenRef.current = createSubmissionToken();
    } catch (err) {
      if (Array.isArray(err?.fieldErrors) && err.fieldErrors.length > 0) {
        const serverFieldErrors = {};
        for (const fe of err.fieldErrors) {
          if (fe.field && fe.message && !serverFieldErrors[fe.field]) {
            serverFieldErrors[fe.field] = fe.message;
          }
        }
        if (Object.keys(serverFieldErrors).length > 0) {
          setErrors(serverFieldErrors);
        }
      }
      setSubmitError(err?.message || 'Unable to send your message right now. Please try again.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const toggleFaq = (idx) => {
    setOpenFaqIdx((current) => (current === idx ? null : idx));
  };

  return (
    <PublicProductsLayout activeNav="contact">
      <div className="contact-page">
        {/* A. Hero Section */}
        <section
          className="contact-hero"
          style={{ backgroundImage: `url(${greenFarmlandImg})` }}
          aria-labelledby="contact-hero-heading"
        >
          <div className="contact-hero-copy">
            <span className="contact-kicker">AgriLink Support &amp; Inquiries</span>
            <h1 id="contact-hero-heading">Get in Touch with AgriLink</h1>
            <p className="contact-hero-desc">
              Have a question, need assistance, or want to share your feedback? We are here to help. Reach out to us and
              let&apos;s build better connections in agriculture.
            </p>
            <div className="contact-hero-actions">
              <a href="#contact-form" className="btn landing-btn-green landing-cta-lg">
                Send a Message →
              </a>
              <Link to="/marketplace" className="contact-hero-secondary-btn">
                Explore Products
              </Link>
            </div>
          </div>

          <div className="contact-hero-media">
            <img
              src={heroAgricultureImg}
              alt="Fresh agricultural grains, vegetables, pulses, and forest honey arranged for marketplace trade"
            />
            <div className="contact-hero-caption">
              Supporting buyers, farmers, and suppliers across the AgriLink marketplace
            </div>
          </div>
        </section>

        {/* B. Contact Information Section */}
        <section className="contact-section contact-glass" aria-labelledby="contact-info-heading">
          <div className="contact-section-head">
            <div>
              <span className="contact-kicker">Reach Our Team</span>
              <h2 id="contact-info-heading">Contact Information</h2>
            </div>
            <p className="contact-section-lead">
              Official marketplace coverage, trading schedule, and available contact channels for AgriLink visitors,
              buyers, and sellers.
            </p>
          </div>

          <div className="contact-info-grid">
            <article className="contact-info-card">
              <span className="contact-info-icon" aria-hidden="true">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              </span>
              <h3>Email Address</h3>
              {resolvedInfo.email ? (
                <p className="contact-info-value">
                  <a href={`mailto:${resolvedInfo.email}`} className="contact-info-link">
                    {resolvedInfo.email}
                  </a>
                </p>
              ) : (
                <p className="contact-info-placeholder">
                  Official support email is not yet configured.
                </p>
              )}
              <p className="contact-info-note">
                {resolvedInfo.email
                  ? 'Click to compose an email to the AgriLink team.'
                  : 'Please use the Send Us a Message form below to reach us.'}
              </p>
            </article>

            <article className="contact-info-card">
              <span className="contact-info-icon" aria-hidden="true">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </span>
              <h3>Phone Number</h3>
              {resolvedInfo.phone ? (
                <p className="contact-info-value">
                  <a href={`tel:${resolvedInfo.phone.replace(/\s+/g, '')}`} className="contact-info-link">
                    {resolvedInfo.phone}
                  </a>
                </p>
              ) : (
                <p className="contact-info-placeholder">
                  Official support phone number is not yet configured.
                </p>
              )}
              <p className="contact-info-note">
                {resolvedInfo.phone
                  ? 'Call during marketplace support hours.'
                  : 'For seller phone numbers, open any product detail page.'}
              </p>
            </article>

            <article className="contact-info-card">
              <span className="contact-info-icon" aria-hidden="true">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </span>
              <h3>Location</h3>
              {resolvedInfo.location ? (
                <p className="contact-info-value">{resolvedInfo.location}</p>
              ) : (
                <p className="contact-info-placeholder">Location details pending.</p>
              )}
              <p className="contact-info-note">
                Connecting regional agricultural suppliers and buyers across the marketplace.
              </p>
            </article>

            <article className="contact-info-card">
              <span className="contact-info-icon" aria-hidden="true">
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </span>
              <h3>Working Hours</h3>
              {resolvedInfo.hours ? (
                <p className="contact-info-value">{resolvedInfo.hours}</p>
              ) : (
                <p className="contact-info-placeholder">Support hours pending.</p>
              )}
              <p className="contact-info-note">
                Messages submitted outside trading hours are stored and reviewed on the next business day.
              </p>
            </article>
          </div>
        </section>

        {/* C & D. Contact Form */}
        <section id="contact-form" className="contact-section contact-glass" aria-labelledby="contact-form-heading">
          <div className="contact-form-layout">
            <aside className="contact-guidance-panel">
              <div>
                <span className="contact-kicker">Direct Inquiry</span>
                <h3 style={{ marginTop: 10, fontSize: '1.5rem', fontWeight: 800 }}>
                  How Can We Help You Today?
                </h3>
                <p className="contact-guidance-lead">
                  Whether you are a buyer looking for produce information, a farmer preparing to list products, or a
                  visitor sharing platform feedback, our team is ready to assist.
                </p>

                <div style={{ marginTop: 22 }}>
                  <span className="contact-topics-label">Quick Inquiry Topics</span>
                  <div className="contact-topics-chips">
                    {INQUIRY_TOPICS.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        className={`contact-topic-chip${form.subject === topic ? ' is-selected' : ''}`}
                        onClick={() => updateField('subject', topic)}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <ul className="contact-guidance-checklist">
                <li>
                  <span className="contact-guidance-dot" aria-hidden="true">✓</span>
                  <span>Messages are validated and saved securely to the AgriLink backend.</span>
                </li>
                <li>
                  <span className="contact-guidance-dot" aria-hidden="true">✓</span>
                  <span>Need details about a specific crop? Check the seller contact card on any product listing.</span>
                </li>
                <li>
                  <span className="contact-guidance-dot" aria-hidden="true">✓</span>
                  <span>Already have an account? Sign in to track orders in real time from your dashboard.</span>
                </li>
              </ul>
            </aside>

            <div className="contact-form-card">
              <div className="contact-form-header">
                <h2 id="contact-form-heading">Send Us a Message</h2>
                <p>Complete all required fields below and click Send Message.</p>
              </div>

              {submitSuccess ? (
                <div className="alert alert-success" role="status">
                  {submitSuccess}
                </div>
              ) : null}

              {submitError ? (
                <div className="alert alert-error" role="alert">
                  {submitError}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} noValidate aria-busy={submitting}>
                <div className="contact-form-grid">
                  <FormField id="contact-full-name" label="Full Name" error={errors.fullName}>
                    <input
                      id="contact-full-name"
                      name="fullName"
                      type="text"
                      required
                      maxLength={120}
                      value={form.fullName}
                      onChange={(e) => updateField('fullName', e.target.value)}
                      placeholder="Your full name"
                      aria-invalid={Boolean(errors.fullName)}
                      disabled={submitting}
                    />
                  </FormField>

                  <FormField id="contact-email" label="Email Address" error={errors.email}>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      maxLength={180}
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="you@example.com"
                      aria-invalid={Boolean(errors.email)}
                      disabled={submitting}
                    />
                  </FormField>
                </div>

                <FormField id="contact-subject" label="Subject" error={errors.subject}>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    required
                    maxLength={180}
                    value={form.subject}
                    onChange={(e) => updateField('subject', e.target.value)}
                    placeholder="Choose a quick topic or enter your subject"
                    aria-invalid={Boolean(errors.subject)}
                    disabled={submitting}
                  />
                </FormField>

                <FormField id="contact-message" label="Message" error={errors.message}>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    required
                    maxLength={2000}
                    value={form.message}
                    onChange={(e) => updateField('message', e.target.value)}
                    placeholder="Share your question, order inquiry, seller onboarding request, or feedback..."
                    aria-invalid={Boolean(errors.message)}
                    disabled={submitting}
                  />
                </FormField>

                <div className="contact-form-actions">
                  <span className="contact-form-hint">
                    All fields are required (message minimum 10 characters).
                  </span>
                  <AsyncButton
                    type="submit"
                    loading={submitting}
                    loadingText="Sending Message..."
                    className="btn landing-btn-green contact-submit-btn"
                  >
                    Send Message
                  </AsyncButton>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* E. Frequently Asked Questions */}
        <section className="contact-section contact-glass" aria-labelledby="contact-faq-heading">
          <div className="contact-section-head">
            <div>
              <span className="contact-kicker">Quick Answers</span>
              <h2 id="contact-faq-heading">Frequently Asked Questions</h2>
            </div>
            <p className="contact-section-lead">
              Helpful answers based on how AgriLink&apos;s marketplace, registration, seller details, and order
              workflow operate.
            </p>
          </div>

          <div className="contact-faq-list">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              const panelId = `contact-faq-panel-${idx}`;
              const btnId = `contact-faq-btn-${idx}`;
              return (
                <div key={item.q} className={`contact-faq-item${isOpen ? ' is-open' : ''}`}>
                  <button
                    id={btnId}
                    type="button"
                    className="contact-faq-trigger"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleFaq(idx)}
                  >
                    <span>{item.q}</span>
                    <span className="contact-faq-chevron" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </span>
                  </button>
                  {isOpen ? (
                    <div id={panelId} role="region" aria-labelledby={btnId} className="contact-faq-panel">
                      {item.a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        {/* F. Additional Call-To-Action */}
        <section className="contact-cta-banner" aria-labelledby="contact-cta-heading">
          <div className="contact-cta-copy">
            <h2 id="contact-cta-heading">Let&apos;s Grow Together with AgriLink</h2>
            <p>
              Explore agricultural products, connect with sellers, and become part of the AgriLink marketplace.
            </p>
          </div>
          <div className="contact-cta-actions">
            <Link to="/marketplace" className="btn landing-btn-green landing-cta-lg">
              Explore Products →
            </Link>
          </div>
        </section>
      </div>
    </PublicProductsLayout>
  );
}
