import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBasket } from '../context/BasketContext';
import { useNotificationPolling } from '../hooks/useNotificationPolling';
import { BrandMark } from './BrandMark';
import { NotificationBell } from './NotificationBell';
import { ThemeToggleButton } from './ThemeToggleButton';
import { UserProfileDropdown } from './UserProfileDropdown';

const ROLE_LABELS = {
  BUYER: 'Buyer Portal',
  SELLER: 'Seller Portal',
  ADMIN: 'Admin Portal',
};

const ICONS = {
  browse: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  basket: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  ),
  orders: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12h6M9 16h4" />
    </svg>
  ),
  dashboard: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 13h8V3H3v10zM3 21h8v-6H3v6zM13 21h8V11h-8v10zM13 3v6h8V3h-8z" />
    </svg>
  ),
  products: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
    </svg>
  ),
  reports: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3v18h18" />
      <path d="M18 17V9M13 17V5M8 17v-3" />
    </svg>
  ),
  upload: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  ),
  categories: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  ),
  users: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  shield: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  bell: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  ),
  user: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
};

const NAV_BY_ROLE = {
  BUYER: [
    { to: '/products', label: 'Browse Products', icon: 'browse' },
    { to: '/basket', label: 'Request Basket', icon: 'basket' },
    { to: '/orders', label: 'My Orders', icon: 'orders' },
    { to: '/notifications', label: 'Notifications', icon: 'bell' },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ],
  SELLER: [
    { to: '/seller/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { to: '/seller/products', label: 'My Products', icon: 'products' },
    { to: '/seller/orders', label: 'Incoming Orders', icon: 'orders' },
    { to: '/seller/reports', label: 'Sales & Reports', icon: 'reports' },
    { to: '/notifications', label: 'Notifications', icon: 'bell' },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ],
  ADMIN: [
    { to: '/admin/categories', label: 'Categories', icon: 'categories' },
    { to: '/admin/users', label: 'Users', icon: 'users' },
    { to: '/admin/moderation', label: 'Moderation', icon: 'shield' },
    { to: '/admin/reports', label: 'Platform Reports', icon: 'reports' },
    { to: '/admin/audit', label: 'Audit & Summary', icon: 'orders' },
    { to: '/notifications', label: 'Notifications', icon: 'bell' },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ],
};

function checkIsMobile() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(max-width: 820px)').matches;
}

export function LayoutShell() {
  const { role } = useAuth();
  const { items } = useBasket();
  const { unreadCount, offline } = useNotificationPolling(30000);
  const location = useLocation();

  const [isMobile, setIsMobile] = useState(checkIsMobile);
  const [desktopPinned, setDesktopPinned] = useState(false);
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const collapseTimerRef = useRef(null);

  const links = NAV_BY_ROLE[role] || [];
  const desktopExpanded = desktopPinned || hoverExpanded;

  const clearCollapseTimer = () => {
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearCollapseTimer();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(max-width: 820px)');
    const onChange = (e) => {
      setIsMobile(e.matches);
      if (!e.matches) {
        setMobileDrawerOpen(false);
      } else {
        clearCollapseTimer();
        setHoverExpanded(false);
      }
    };
    setIsMobile(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  // Close mobile off-canvas drawer after route changes
  useEffect(() => {
    if (isMobile) {
      setMobileDrawerOpen(false);
    }
  }, [location.pathname, isMobile]);

  // Allow Escape key to close the mobile drawer
  useEffect(() => {
    if (!isMobile || !mobileDrawerOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobile, mobileDrawerOpen]);

  const isSidebarOpen = isMobile ? mobileDrawerOpen : desktopExpanded;

  const handleToggleSidebar = () => {
    if (isMobile) {
      setMobileDrawerOpen((prev) => !prev);
    } else {
      clearCollapseTimer();
      setDesktopPinned((prev) => !prev);
      setHoverExpanded(false);
    }
  };

  const handleMouseEnterSidebar = () => {
    if (isMobile) return;
    clearCollapseTimer();
    setHoverExpanded(true);
  };

  const handleMouseLeaveSidebar = () => {
    if (isMobile) return;
    clearCollapseTimer();
    collapseTimerRef.current = setTimeout(() => {
      setHoverExpanded(false);
    }, 140);
  };

  const sidebarClasses = [
    'sidebar',
    isMobile
      ? mobileDrawerOpen
        ? 'sidebar--drawer-open'
        : 'sidebar--drawer-closed'
      : desktopExpanded
        ? 'sidebar--expanded'
        : 'sidebar--collapsed',
  ].join(' ');

  return (
    <div className="app-shell" data-role={role ? role.toLowerCase() : undefined}>
      <div className="agri-bg-layer" aria-hidden="true" />
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="hamburger-btn"
            onClick={handleToggleSidebar}
            aria-label="Toggle navigation sidebar"
            aria-expanded={isSidebarOpen}
            aria-controls="role-sidebar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <span className="topbar-brand">
            <BrandMark size={26} />
            <span>AgriLink</span>
            {role && ROLE_LABELS[role] ? (
              <span className="topbar-role-pill">{ROLE_LABELS[role]}</span>
            ) : null}
          </span>
        </div>
        <div className="topbar-actions">
          <ThemeToggleButton showLabel={false} />
          {role === 'BUYER' ? (
            <NavLink to="/basket" className="btn btn-sm topbar-btn">
              Basket ({items.length})
            </NavLink>
          ) : null}
          <NotificationBell unreadCount={unreadCount} offline={offline} />
          <UserProfileDropdown />
        </div>
      </header>
      <div className="app-body">
        {isMobile ? (
          <div
            className={`sidebar-backdrop${mobileDrawerOpen ? ' is-visible' : ''}`}
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
            data-testid="sidebar-backdrop"
          />
        ) : null}
        <nav
          id="role-sidebar"
          className={sidebarClasses}
          aria-label="Role Navigation"
          aria-hidden={isMobile ? !mobileDrawerOpen : false}
          onMouseEnter={handleMouseEnterSidebar}
          onMouseLeave={handleMouseLeaveSidebar}
        >
          {isMobile ? (
            <div className="sidebar-drawer-header">
              <span className="sidebar-drawer-title">Menu</span>
              <button
                type="button"
                className="sidebar-close-btn"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
              >
                ×
              </button>
            </div>
          ) : null}
          <div className="sidebar-links">
            {links.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                title={!isMobile && !desktopExpanded ? item.label : undefined}
                aria-label={item.label}
                onClick={() => {
                  if (isMobile) setMobileDrawerOpen(false);
                }}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <span className="nav-icon">{ICONS[item.icon]}</span>
                <span className="nav-label">{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
