import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AsyncButton } from '../components/AsyncButton';
import { DataStateWrapper } from '../components/DataStateWrapper';
import { FormField } from '../components/FormField';
import { LayoutShell } from '../components/LayoutShell';
import { ProductCard } from '../components/ProductCard';
import { AuthProvider } from '../context/AuthContext';
import { BasketProvider } from '../context/BasketContext';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { BrowseProductsPage } from '../pages/buyer/BrowseProductsPage';
import { MyOrdersPage } from '../pages/buyer/MyOrdersPage';
import { ProductDetailPage } from '../pages/buyer/ProductDetailPage';
import { ContactUsPage } from '../pages/public/ContactUsPage';
import { IncomingOrdersPage } from '../pages/seller/IncomingOrdersPage';
import { NotificationsPage } from '../pages/shared/NotificationsPage';
import { AppRoutes } from '../routes/AppRoutes';
import { ProtectedRoute } from '../routes/ProtectedRoute';

function mockMatchMedia(isMobile) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: isMobile && query.includes('max-width: 820px'),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

function renderShell(isMobile = false) {
  mockMatchMedia(isMobile);
    sessionStorage.setItem(
    'agrilink_session_v1',
    JSON.stringify({
      token: 'test-token',
      expiresAt: '2099-01-01T00:00:00Z',
      user: { id: 'u1', fullName: 'Tigist Alemu', email: 'tigist@agrilink.local', role: 'BUYER' },
    })
  );
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ unreadCount: 0 }),
  });

  return render(
    <MemoryRouter initialEntries={['/products']}>
      <AuthProvider>
        <BasketProvider>
          <Routes>
            <Route path="/" element={<div>Public Landing Page</div>} />
            <Route path="/login" element={<div>Login Screen</div>} />
            <Route element={<ProtectedRoute><LayoutShell /></ProtectedRoute>}>
              <Route path="/products" element={<div>Products Content</div>} />
              <Route path="/orders" element={<div>Orders Content</div>} />
            </Route>
          </Routes>
        </BasketProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('AgriLink React UI Components', () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('AsyncButton disables while loading to prevent duplicate submission', () => {
    const onClick = vi.fn();
    render(<AsyncButton loading={true} loadingText="Submitting..." onClick={onClick}>Submit</AsyncButton>);
    const btn = screen.getByRole('button', { name: 'Submitting...' });
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('DataStateWrapper renders loading, empty, error with retry, and success states', () => {
    const retry = vi.fn();
    const { rerender } = render(<DataStateWrapper loading={true}>ok</DataStateWrapper>);
    expect(screen.getByText('Loading data...')).toBeInTheDocument();

    rerender(<DataStateWrapper loading={false} error="Server offline" onRetry={retry}>ok</DataStateWrapper>);
    expect(screen.getByRole('alert')).toHaveTextContent('Server offline');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledTimes(1);

    rerender(<DataStateWrapper loading={false} empty={true} emptyMessage="Nothing found">ok</DataStateWrapper>);
    expect(screen.getByText('Nothing found')).toBeInTheDocument();

    rerender(<DataStateWrapper loading={false} empty={false}><span>Loaded items</span></DataStateWrapper>);
    expect(screen.getByText('Loaded items')).toBeInTheDocument();
  });

  it('FormField displays accessible validation error message', () => {
    render(
      <FormField id="price" label="Price" error="Price must be positive">
        <input id="price" />
      </FormField>
    );
    expect(screen.getByLabelText('Price')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Price must be positive');
  });

  it('LoginPage validates email and password client-side before calling backend', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
  });

  it('RegisterPage renders scenic layout, switches Seller fields, and validates client-side', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: /AgriLink Create Account/i })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Account Role'), { target: { value: 'SELLER' } });
    expect(screen.getByLabelText('Business / Farm Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Primary Location')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(screen.getByText('Full name is required (min 2 characters).')).toBeInTheDocument();
    expect(screen.getByText('Business name is required for sellers.')).toBeInTheDocument();
  });

  it('LayoutShell starts collapsed on desktop, auto-expands on hover, and auto-collapses on mouse leave', async () => {
    renderShell(false);
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    const toggleBtn = screen.getByRole('button', { name: 'Toggle navigation sidebar' });
    const sidebar = screen.getByRole('navigation', { name: 'Role Navigation' });
    const browseLink = screen.getByRole('link', { name: 'Browse Products' });

    // 1. Page loads -> collapsed by default with icon tooltips
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(sidebar).toHaveClass('sidebar--collapsed');
    expect(browseLink).toHaveAttribute('title', 'Browse Products');

    // 2. Cursor enters sidebar -> automatically expands
    fireEvent.mouseEnter(sidebar);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(sidebar).toHaveClass('sidebar--expanded');
    expect(browseLink).not.toHaveAttribute('title');

    // 3. Moving over child links keeps sidebar expanded
    fireEvent.mouseOver(screen.getByRole('link', { name: 'My Orders' }));
    expect(sidebar).toHaveClass('sidebar--expanded');

    // 4. Brief leave + re-enter inside delay does not collapse
    vi.useFakeTimers();
    fireEvent.mouseLeave(sidebar);
    act(() => {
      vi.advanceTimersByTime(60);
    });
    fireEvent.mouseEnter(sidebar);
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(sidebar).toHaveClass('sidebar--expanded');

    // 5. Cursor leaves sidebar -> automatically collapses after delay
    fireEvent.mouseLeave(sidebar);
    act(() => {
      vi.advanceTimersByTime(160);
    });
    vi.useRealTimers();

    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(sidebar).toHaveClass('sidebar--collapsed');
    expect(browseLink).toHaveAttribute('title', 'Browse Products');
  });

  it('LayoutShell behaves as off-canvas drawer on mobile without hover expansion', async () => {
    renderShell(true);
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    const toggleBtn = screen.getByRole('button', { name: 'Toggle navigation sidebar' });
    const sidebar = document.getElementById('role-sidebar');
    const backdrop = screen.getByTestId('sidebar-backdrop');

    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(sidebar).toHaveClass('sidebar--drawer-closed');
    expect(backdrop).not.toHaveClass('is-visible');

    // Hover does not open mobile drawer
    fireEvent.mouseEnter(sidebar);
    expect(sidebar).toHaveClass('sidebar--drawer-closed');

    // Open drawer via hamburger click
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(sidebar).toHaveClass('sidebar--drawer-open');
    expect(backdrop).toHaveClass('is-visible');

    // Close via backdrop
    fireEvent.click(backdrop);
    expect(sidebar).toHaveClass('sidebar--drawer-closed');

    // Re-open and close via Escape
    fireEvent.click(toggleBtn);
    expect(sidebar).toHaveClass('sidebar--drawer-open');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(sidebar).toHaveClass('sidebar--drawer-closed');

    // Re-open and close on navigation link click
    fireEvent.click(toggleBtn);
    expect(sidebar).toHaveClass('sidebar--drawer-open');
    fireEvent.click(screen.getByRole('link', { name: 'My Orders' }));
    expect(sidebar).toHaveClass('sidebar--drawer-closed');
    expect(screen.getByText('Orders Content')).toBeInTheDocument();
  });

  it('UserProfileDropdown displays user name/initials, opens/closes on outside click and Escape, and Sign Out terminates session', async () => {
    renderShell(false);
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());

    const trigger = screen.getByRole('button', { name: 'User menu for Tigist Alemu' });
    const menu = document.getElementById('user-profile-menu');

    // Shows dynamic user name and initials
    expect(trigger).toHaveTextContent('Tigist Alemu');
    expect(trigger).toHaveTextContent('TA');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(menu).not.toHaveClass('is-open');

    // Opens dropdown and shows user full name & email
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(menu).toHaveClass('is-open');
    expect(menu).toHaveTextContent('Tigist Alemu');
    expect(menu).toHaveTextContent('tigist@agrilink.local');

    // Clicking outside closes dropdown
    fireEvent.mouseDown(document.body);
    expect(menu).not.toHaveClass('is-open');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    // Re-open and press Escape closes dropdown
    fireEvent.click(trigger);
    expect(menu).toHaveClass('is-open');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menu).not.toHaveClass('is-open');

    // Re-open and click Sign Out terminates session and redirects to public landing page (/)
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign Out' }));
    expect(sessionStorage.getItem('agrilink_session_v1')).toBeNull();
    expect(screen.getByText('Public Landing Page')).toBeInTheDocument();
    expect(screen.queryByText('Products Content')).not.toBeInTheDocument();
  });

  it('LandingPage renders publicly at / without sidebar/profile dropdown and links to login/register', async () => {
    mockMatchMedia(false);
    global.fetch = vi.fn().mockImplementation(async (url, init) => {
      if (String(url).includes('/api/contact') && init?.method === 'POST') {
        const body = JSON.parse(init.body);
        return {
          ok: true,
          status: 201,
          json: async () => ({
            id: 'c-1',
            fullName: body.fullName,
            email: body.email,
            subject: body.subject,
            message: body.message,
            createdAt: '2026-12-21T10:00:00Z',
          }),
        };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Welcome to AgriLink — Direct Farm Marketplace')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Connecting Farmers and Buyers, One Order at a Time\./i })).toBeInTheDocument();
    expect(screen.getByText('Fresh & Quality Products')).toBeInTheDocument();
    expect(screen.queryByText('Secure Transactions')).not.toBeInTheDocument();
    expect(screen.queryByText('Fast & Reliable Delivery')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Our Categories' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Role Navigation' })).not.toBeInTheDocument();
    expect(screen.queryByText('Sign Out')).not.toBeInTheDocument();

    // Navbar links to public pages and tracks active Home underline
    const publicNav = screen.getByRole('navigation', { name: 'Public Navigation' });
    const homeNav = within(publicNav).getByRole('link', { name: 'Home' });
    const productsNav = within(publicNav).getByRole('link', { name: 'Products' });
    const aboutNav = within(publicNav).getByRole('link', { name: 'About Us' });
    const contactNav = within(publicNav).getByRole('link', { name: 'Contact Us' });
    expect(homeNav).toHaveClass('is-active');
    expect(homeNav).not.toHaveClass('is-home-pill');
    expect(homeNav).toHaveAttribute('aria-current', 'page');
    expect(productsNav).toHaveAttribute('href', '/marketplace');
    expect(aboutNav).toHaveAttribute('href', '/about');
    expect(contactNav).toHaveAttribute('href', '/contact');
    expect(productsNav.querySelector('svg')).toBeNull();

    // Categories, interactive spotlight, How It Works simulator, redesigned About Us, Contact
    expect(screen.getByRole('heading', { level: 3, name: 'Cereals and Grains' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Pulses and Legumes' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: 'Cereals and Grains' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('heading', { level: 3, name: 'Oilseeds' }));
    expect(screen.getByRole('heading', { level: 4, name: 'Oilseeds' })).toBeInTheDocument();
    expect(screen.getByText('Create an Account')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Place an Order'));
    expect(screen.getByText('Stage 03/04')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 4, name: 'Purchase Request Basket' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'About AgriLink' })).toBeInTheDocument();
    expect(screen.getByText('Connecting Ethiopian farmers with markets and knowledge.')).toBeInTheDocument();
    expect(screen.getByText('Direct Trade')).toBeInTheDocument();
    expect(screen.getByText('Producers & Buyers Connected Directly')).toBeInTheDocument();
    expect(screen.getByText('Why AgriLink?')).toBeInTheDocument();
    expect(screen.getByText('Market Access')).toBeInTheDocument();
    expect(screen.getByText('A Stronger Farming Community')).toBeInTheDocument();
    expect(screen.queryByText('Key Platform Benefits')).not.toBeInTheDocument();

    // Contact topic chip prefill, validation & submission
    fireEvent.click(screen.getByRole('button', { name: 'Seller Onboarding' }));
    expect(screen.getByLabelText('Subject')).toHaveValue('Seller Onboarding');
    fireEvent.click(screen.getByRole('button', { name: /Send Message/i }));
    expect(screen.getByText('Please enter your name.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Abebe' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'abebe@example.com' } });
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Wholesale inquiry' } });
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Interested in ordering white teff.' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Message/i }));
    expect(await screen.findByRole('status')).toHaveTextContent('Thank you, Abebe.');

    // Sign In link navigates to existing login page
    fireEvent.click(screen.getAllByRole('link', { name: 'Sign In' })[0]);
    expect(screen.getByRole('heading', { name: 'AgriLink Sign In' })).toBeInTheDocument();
  });

  it('LandingPage Explore Products and navbar Products link navigate to the Public Products Page (/marketplace)', async () => {
    mockMatchMedia(false);
    global.fetch = vi.fn().mockImplementation(async (url) => {
      if (String(url).includes('/api/categories')) {
        return { ok: true, status: 200, json: async () => [] };
      }
      if (String(url).includes('/api/products')) {
        return { ok: true, status: 200, json: async () => ({ items: [], page: 0, size: 12, totalElements: 0, totalPages: 0 }) };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('link', { name: /Explore Products/i }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Explore Agricultural Products' })).toBeInTheDocument();
  });

  it('LandingPage hides database product listings section even when an authenticated user returns to /', () => {
    mockMatchMedia(false);
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'buyer-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 'u1', fullName: 'Tigist Alemu', email: 'tigist@agrilink.local', role: 'BUYER' },
      })
    );
    global.fetch = vi.fn();

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getAllByRole('link', { name: /Sign In/i })[0]).toBeInTheDocument();
    expect(screen.queryByText('Available Listings from the Database')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'View Full Catalogue' })).not.toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('Protected routes remain inaccessible without authentication', () => {
    mockMatchMedia(false);
    render(
      <MemoryRouter initialEntries={['/products']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'AgriLink Sign In' })).toBeInTheDocument();
  });

  it('MyOrdersPage auto-decrements sequential 1..N numbers on buyer cancellation and allows removing cancelled orders', async () => {
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'buyer-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 'b1', fullName: 'Tigist Alemu', email: 'buyer@agrilink.local', role: 'BUYER' },
      })
    );

    let ordersState = [
      {
        id: '910ea34b-0000-0000-0000-000000000002',
        sellerName: 'Awi Farm',
        status: 'PENDING',
        totalAmount: 450,
        createdAt: '2026-12-16T12:00:00Z',
        items: [],
      },
      {
        id: '11111111-0000-0000-0000-000000000001',
        sellerName: 'Awi Farm',
        status: 'PENDING',
        totalAmount: 300,
        createdAt: '2026-12-16T10:00:00Z',
        items: [],
      },
    ];

    global.fetch = vi.fn().mockImplementation(async (url, init = {}) => {
      if (init.method === 'PATCH') {
        const id = String(url).split('/').slice(-2, -1)[0];
        const body = init.body ? JSON.parse(init.body) : {};
        const nextStatus = body.targetStatus || 'CANCELLED';
        ordersState = ordersState.map((o) => (o.id === id ? { ...o, status: nextStatus } : o));
        return { ok: true, status: 200, json: async () => ordersState.find((o) => o.id === id) };
      }
      if (init.method === 'DELETE') {
        const id = String(url).split('/').pop();
        ordersState = ordersState.filter((o) => o.id !== id);
        return { ok: true, status: 204 };
      }
      return { ok: true, status: 200, json: async () => ordersState };
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <MyOrdersPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('#2')).toBeInTheDocument());
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.queryByText('#910ea34b')).not.toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel' });
    expect(cancelButtons).toHaveLength(2);
    fireEvent.click(cancelButtons[0]);

    // Cancelling immediately decrements active numbering from #2 to #1 and offers Recover + Remove
    await waitFor(() => expect(screen.queryByText('#2')).not.toBeInTheDocument());
    expect(screen.getByText('#1')).toBeInTheDocument();
    const recoverBtn = screen.getByRole('button', { name: 'Recover' });
    expect(recoverBtn).toBeInTheDocument();

    // Buyer recovers the accidentally cancelled order -> #2 returns and Cancel replaces Recover/Remove
    fireEvent.click(recoverBtn);
    await waitFor(() => expect(screen.getByText('#2')).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Recover' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();

    // Cancel again and permanently remove it
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel' })[0]);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument());
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/orders/910ea34b-0000-0000-0000-000000000002'),
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('IncomingOrdersPage decrements active order numbers when an order is rejected or cancelled and lets sellers remove it', async () => {
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'seller-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 's1', fullName: 'Abebe Kebede', email: 'seller@agrilink.local', role: 'SELLER' },
      })
    );

    let ordersState = [
      {
        id: '22222222-0000-0000-0000-000000000002',
        buyerName: 'Buyer Two',
        status: 'ACCEPTED',
        totalAmount: 900,
        createdAt: '2026-12-16T12:00:00Z',
        items: [],
      },
      {
        id: '33333333-0000-0000-0000-000000000001',
        buyerName: 'Buyer One',
        status: 'REJECTED',
        totalAmount: 200,
        createdAt: '2026-12-16T10:00:00Z',
        items: [],
      },
    ];

    global.fetch = vi.fn().mockImplementation(async (url, init = {}) => {
      if (init.method === 'DELETE') {
        const id = String(url).split('/').pop();
        ordersState = ordersState.filter((o) => o.id !== id);
        return { ok: true, status: 204 };
      }
      return { ok: true, status: 200, json: async () => ordersState };
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <IncomingOrdersPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('#1')).toBeInTheDocument());
    expect(screen.queryByText('#2')).not.toBeInTheDocument();

    const removeButtons = screen.getAllByRole('button', { name: 'Remove' });
    expect(removeButtons).toHaveLength(1);

    fireEvent.click(removeButtons[0]);

    await waitFor(() => expect(screen.queryByText('Buyer One')).not.toBeInTheDocument());
    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('Buyer Two')).toBeInTheDocument();
  });

  it('NotificationsPage replaces 8-char hex order IDs with active order sequence or clean cancelled text', async () => {
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'seller-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 's1', fullName: 'Abebe Kebede', email: 'seller@agrilink.local', role: 'SELLER' },
      })
    );

    const activeOrderId = 'aaaaaaaa-0000-0000-0000-000000000001';
    const cancelledOrderId = '7a6d78d2-0000-0000-0000-000000000002';

    let notifState = [
      {
        id: 'n1',
        title: 'New purchase request received',
        message: 'Order #aaaaaaaa for ETB 500.00 was placed by Buyer One and awaits your review.',
        referenceType: 'ORDER',
        referenceId: activeOrderId,
        read: false,
        createdAt: '2026-12-17T10:00:00Z',
        actorId: 'b1',
        actorName: 'Buyer One',
      },
      {
        id: 'n2',
        title: 'Order status updated',
        message: 'Order #7a6d78d2 transitioned to CANCELLED by Seller One.',
        referenceType: 'ORDER',
        referenceId: cancelledOrderId,
        read: false,
        createdAt: '2026-12-17T09:55:00Z',
        actorId: 's1',
        actorName: 'Seller One',
      },
    ];

    global.fetch = vi.fn().mockImplementation(async (url, init = {}) => {
      const target = String(url);
      if (target.includes('/api/notifications/') && init.method === 'PATCH') {
        const id = target.split('/').slice(-2, -1)[0];
        notifState = notifState.map((n) => (n.id === id ? { ...n, read: true } : n));
        return { ok: true, status: 200, json: async () => notifState.find((n) => n.id === id) };
      }
      if (target.includes('/api/notifications/') && init.method === 'DELETE') {
        const id = target.split('/').pop();
        notifState = notifState.filter((n) => n.id !== id);
        return { ok: true, status: 204 };
      }
      if (target.includes('/api/notifications')) {
        return { ok: true, status: 200, json: async () => notifState };
      }
      return {
        ok: true,
        status: 200,
        json: async () => [
          { id: activeOrderId, status: 'PENDING', createdAt: '2026-12-17T10:00:00Z' },
          { id: cancelledOrderId, status: 'CANCELLED', createdAt: '2026-12-17T09:50:00Z' },
        ],
      };
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <NotificationsPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getByText('Order #1 for ETB 500.00 was placed by Buyer One and awaits your review.')).toBeInTheDocument()
    );
    expect(screen.getByText('Order transitioned to CANCELLED by Seller One.')).toBeInTheDocument();
    expect(screen.getAllByText(/Action by/)).toHaveLength(2);
    expect(screen.getByText('Buyer One')).toBeInTheDocument();
    expect(screen.getByText('Seller One')).toBeInTheDocument();
    expect(screen.queryByText(/7a6d78d2/)).not.toBeInTheDocument();
    expect(screen.queryByText(/aaaaaaaa/)).not.toBeInTheDocument();

    // Unread notifications show Mark Read only, not Remove
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument();
    const markReadButtons = screen.getAllByRole('button', { name: 'Mark Read' });
    expect(markReadButtons).toHaveLength(2);

    // Marking the cancelled-order notification as read unlocks Remove
    fireEvent.click(markReadButtons[1]);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument());

    // Removing the read notification sends DELETE and clears it from the seller's list
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(screen.queryByText('Order transitioned to CANCELLED by Seller One.')).not.toBeInTheDocument());
    expect(screen.getByText('Order #1 for ETB 500.00 was placed by Buyer One and awaits your review.')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/notifications/n2'),
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('MyProductsPage provides inline CSV upload & validation and removes separate Import CSV sidebar item', async () => {
    mockMatchMedia(false);
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'seller-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 's1', fullName: 'Abebe Kebede', email: 'seller@agrilink.local', role: 'SELLER' },
      })
    );

    let sellerProducts = [
      {
        id: 'p1',
        categoryId: 'c1',
        categoryName: 'Cereals & Grains',
        name: 'White Maize',
        description: 'Fresh harvest',
        price: 4200,
        quantity: 60,
        unit: 'QUINTAL',
        location: 'Adama',
        lowStockThreshold: 5,
        status: 'ACTIVE',
        images: [],
      },
    ];

    global.fetch = vi.fn().mockImplementation(async (url, init = {}) => {
      const target = String(url);
      if (target.includes('/api/notifications/unread-count')) {
        return { ok: true, status: 200, json: async () => ({ unreadCount: 0 }) };
      }
      if (target.includes('/api/categories')) {
        return { ok: true, status: 200, json: async () => [{ id: 'c1', name: 'Cereals & Grains' }] };
      }
      if (target.includes('/api/products/import') && init.method === 'POST') {
        const bodyFile = init.body?.get?.('file');
        if (bodyFile?.name === 'bad.csv') {
          return {
            ok: false,
            status: 400,
            json: async () => ({
              message: 'CSV validation failed.',
              fieldErrors: [{ field: 'Line 2', message: 'Price must be positive.' }],
            }),
          };
        }
        sellerProducts = [
          ...sellerProducts,
          {
            id: 'p2',
            categoryId: 'c1',
            categoryName: 'Cereals & Grains',
            name: 'Red Teff',
            description: 'CSV imported',
            price: 6500,
            quantity: 20,
            unit: 'QUINTAL',
            location: 'Bishoftu',
            lowStockThreshold: 5,
            status: 'ACTIVE',
            images: [],
          },
        ];
        return { ok: true, status: 200, json: async () => ({ importedCount: 1 }) };
      }
      if (target.includes('status=ACTIVE')) {
        return { ok: true, status: 200, json: async () => ({ items: sellerProducts }) };
      }
      if (target.includes('status=HIDDEN')) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: true, status: 200, json: async () => [] };
    });

    render(
      <MemoryRouter initialEntries={['/seller/import']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    // /seller/import redirects to My Products, and sidebar omits Import CSV
    await waitFor(() => expect(screen.getByRole('heading', { name: 'My Agricultural Products' })).toBeInTheDocument());
    expect(screen.queryByRole('link', { name: 'Import CSV' })).not.toBeInTheDocument();
    expect(screen.queryByText(/all-or-nothing validation/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Products' })).toBeInTheDocument();
    expect(screen.getByText('White Maize')).toBeInTheDocument();
    expect(screen.getByText('Choose Product CSV File')).toBeInTheDocument();

    // Validation when clicking Upload & Validate Product CSV with no file selected
    fireEvent.click(screen.getByRole('button', { name: 'Upload & Validate Product CSV' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please choose a CSV file first.');

    // Selecting an invalid CSV renders row validation errors
    const csvInput = screen.getByLabelText('Choose Product CSV File');
    const badFile = new File(['bad'], 'bad.csv', { type: 'text/csv' });
    fireEvent.change(csvInput, { target: { files: [badFile] } });
    expect(screen.getByText('bad.csv')).toBeInTheDocument();
    expect(screen.getByText('Change Product CSV File')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Upload & Validate Product CSV' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('CSV validation failed.'));
    expect(screen.getByText('Line 2')).toBeInTheDocument();
    expect(screen.getByText('Price must be positive.')).toBeInTheDocument();

    // Selecting and uploading a valid CSV imports products and refreshes table
    const csvFile = new File(['name,category,description,price,quantity,unit,location\n'], 'produce.csv', { type: 'text/csv' });
    fireEvent.change(csvInput, { target: { files: [csvFile] } });
    expect(screen.getByText('produce.csv')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Upload & Validate Product CSV' }));

    await waitFor(() => expect(screen.getByText('Successfully imported 1 products.')).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText('Red Teff')).toBeInTheDocument());
  });

  it('MyProductsPage hides native no-file-chosen text and shows clean 0/5..5/5 image count per product', async () => {
    mockMatchMedia(false);
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'seller-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 's1', fullName: 'Abebe Kebede', email: 'seller@agrilink.local', role: 'SELLER' },
      })
    );

    let uploadedImages = [];
    global.fetch = vi.fn().mockImplementation(async (url, init = {}) => {
      const target = String(url);
      if (target.includes('/api/notifications/unread-count')) {
        return { ok: true, status: 200, json: async () => ({ unreadCount: 0 }) };
      }
      if (target.includes('/api/categories')) {
        return { ok: true, status: 200, json: async () => [{ id: 'c1', name: 'Cereals & Grains' }] };
      }
      if (target.includes('/api/products/p1/images') && init.method === 'POST') {
        uploadedImages = [...uploadedImages, { id: `img-${uploadedImages.length + 1}` }];
        return { ok: true, status: 201, json: async () => ({ id: `img-${uploadedImages.length}` }) };
      }
      if (target.includes('status=ACTIVE')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 'p1',
                categoryId: 'c1',
                categoryName: 'Cereals & Grains',
                name: 'White Maize',
                description: 'Fresh harvest',
                price: 4200,
                quantity: 60,
                unit: 'QUINTAL',
                location: 'Adama',
                lowStockThreshold: 5,
                status: 'ACTIVE',
                images: uploadedImages,
              },
            ],
          }),
        };
      }
      if (target.includes('status=HIDDEN')) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: true, status: 200, json: async () => [] };
    });

    render(
      <MemoryRouter initialEntries={['/seller/products']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('White Maize')).toBeInTheDocument());
    expect(screen.getByText('0/5')).toBeInTheDocument();
    expect(screen.getByText('Choose Image')).toBeInTheDocument();
    expect(screen.queryByText(/No file chosen/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/You chose/i)).not.toBeInTheDocument();

    // Choosing 1 image updates count to 1/5 and shows clean upload message without row pill
    const imgInput = screen.getByLabelText('Upload image for White Maize');
    const photo1 = new File(['png'], 'maize1.png', { type: 'image/png' });
    fireEvent.change(imgInput, { target: { files: [photo1] } });

    await waitFor(() => expect(screen.getByText('1/5')).toBeInTheDocument());
    expect(screen.getByText('Add Image')).toBeInTheDocument();
    expect(document.querySelector('.products-img-chosen')).toBeNull();
    expect(screen.getByText('Uploaded 1 image.')).toBeInTheDocument();

    // Choosing 4 more images reaches 5/5 max and hides Add Image button
    const extraPhotos = [2, 3, 4, 5].map((n) => new File(['png'], `maize${n}.png`, { type: 'image/png' }));
    fireEvent.change(screen.getByLabelText('Upload image for White Maize'), { target: { files: extraPhotos } });

    await waitFor(() => expect(screen.getByText('5/5')).toBeInTheDocument());
    expect(document.querySelector('.products-img-chosen')).toBeNull();
    expect(screen.getByText('Uploaded 4 images.')).toBeInTheDocument();
    expect(screen.queryByText('Add Image')).not.toBeInTheDocument();
  });

  it('MyProductsPage Edit button populates form, scrolls to edit card, saves PUT changes, and Cancel Edit keeps default category', async () => {
    mockMatchMedia(false);
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'seller-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 's1', fullName: 'Abebe Kebede', email: 'seller@agrilink.local', role: 'SELLER' },
      })
    );

    const scrollMock = vi.fn();
    Element.prototype.scrollIntoView = scrollMock;

    let currentProduct = {
      id: 'p1',
      categoryId: 'c1',
      categoryName: 'Cereals & Grains',
      name: 'White Maize',
      description: 'Fresh harvest',
      price: 4200,
      quantity: 60,
      unit: 'QUINTAL',
      location: 'Tilili',
      lowStockThreshold: 5,
      status: 'ACTIVE',
      images: [],
    };

    global.fetch = vi.fn().mockImplementation(async (url, init = {}) => {
      const target = String(url);
      if (target.includes('/api/notifications/unread-count')) {
        return { ok: true, status: 200, json: async () => ({ unreadCount: 0 }) };
      }
      if (target.includes('/api/categories')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            { id: 'c1', name: 'Cereals & Grains' },
            { id: 'c2', name: 'Vegetables' },
          ],
        };
      }
      if (target.endsWith('/api/products/p1') && init.method === 'PUT') {
        const body = JSON.parse(init.body);
        const catName = body.categoryId === 'c2' ? 'Vegetables' : 'Cereals & Grains';
        currentProduct = {
          ...currentProduct,
          ...body,
          categoryName: catName,
        };
        return { ok: true, status: 200, json: async () => currentProduct };
      }
      if (target.includes('status=ACTIVE')) {
        return { ok: true, status: 200, json: async () => ({ items: [currentProduct] }) };
      }
      if (target.includes('status=HIDDEN')) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: true, status: 200, json: async () => [] };
    });

    render(
      <MemoryRouter initialEntries={['/seller/products']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('White Maize')).toBeInTheDocument());

    // Click Edit on product row -> form switches to Edit Product mode, scrolls into view, populates fields
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Edit Product' })).toBeInTheDocument();
    expect(screen.getByText('Editing: White Maize')).toBeInTheDocument();
    expect(scrollMock).toHaveBeenCalled();
    expect(screen.getByLabelText('Product Name')).toHaveValue('White Maize');
    expect(screen.getByLabelText('Price (ETB)')).toHaveValue(4200);
    expect(screen.getByLabelText('Quantity')).toHaveValue(60);
    expect(screen.getByLabelText('Location')).toHaveValue('Tilili');

    // Cancel Edit preserves valid default category so form isn't broken
    fireEvent.click(screen.getByRole('button', { name: 'Cancel Edit' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Register New Product' })).toBeInTheDocument();
    expect(screen.getByLabelText('Category')).toHaveAttribute('data-value', 'c1');

    // Re-enter Edit, modify fields, and Save Changes
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText('Product Name'), { target: { value: 'Cleaned White Maize' } });
    fireEvent.change(screen.getByLabelText('Price (ETB)'), { target: { value: '4500' } });
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '75' } });
    fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'Injibara' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => expect(screen.getByText('Product updated successfully.')).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText('Cleaned White Maize')).toBeInTheDocument());
    expect(screen.getByText(/ETB 4,500\.00/)).toBeInTheDocument();
    expect(screen.getByText('75 QUINTAL')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/products/p1'),
      expect.objectContaining({ method: 'PUT' })
    );
  });

  it('MyProductsPage keeps row Images column clean and reveals Edit Image controls when clicking Edit', async () => {
    mockMatchMedia(false);
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'seller-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 's1', fullName: 'Abebe Kebede', email: 'seller@agrilink.local', role: 'SELLER' },
      })
    );
    Element.prototype.scrollIntoView = vi.fn();

    let productImages = [1, 2, 3, 4, 5].map((n) => ({
      id: `img-${n}`,
      contentType: 'image/png',
      sizeBytes: 100,
    }));

    global.fetch = vi.fn().mockImplementation(async (url, init = {}) => {
      const target = String(url);
      if (target.includes('/api/notifications/unread-count')) {
        return { ok: true, status: 200, json: async () => ({ unreadCount: 0 }) };
      }
      if (target.includes('/api/categories')) {
        return { ok: true, status: 200, json: async () => [{ id: 'c1', name: 'Cereals & Grains' }] };
      }
      if (target.includes('/api/products/p1/images/') && init.method === 'PUT') {
        const oldId = target.split('/').pop();
        const nextId = `${oldId}-updated`;
        productImages = productImages.map((img) =>
          img.id === oldId ? { ...img, id: nextId, contentType: 'image/jpeg' } : img
        );
        return { ok: true, status: 200, json: async () => ({ id: nextId, contentType: 'image/jpeg' }) };
      }
      if (target.includes('/api/products/p1/images/') && init.method === 'DELETE') {
        const delId = target.split('/').pop();
        productImages = productImages.filter((img) => img.id !== delId);
        return { ok: true, status: 204 };
      }
      if (target.includes('status=ACTIVE')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            items: [
              {
                id: 'p1',
                categoryId: 'c1',
                categoryName: 'Cereals & Grains',
                name: 'White Maize',
                description: 'Fresh harvest',
                price: 4200,
                quantity: 60,
                unit: 'QUINTAL',
                location: 'Tilili',
                lowStockThreshold: 5,
                status: 'ACTIVE',
                images: productImages,
              },
            ],
          }),
        };
      }
      if (target.includes('status=HIDDEN')) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: true, status: 200, json: async () => [] };
    });

    render(
      <MemoryRouter initialEntries={['/seller/products']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByText('White Maize')).toBeInTheDocument());
    expect(screen.getByText('5/5')).toBeInTheDocument();
    expect(screen.queryByText(/You chose/i)).not.toBeInTheDocument();
    // Before clicking Edit, table row stays clean with no inline Edit Image / Change / Remove chips
    expect(screen.queryByText('Edit Image')).not.toBeInTheDocument();
    expect(screen.queryByText('Product Images (5/5)')).not.toBeInTheDocument();

    // Open Edit Product panel -> Product Images (5/5) appears with Edit Image and Remove controls
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByText('Product Images (5/5)')).toBeInTheDocument();
    expect(screen.getAllByText('Edit Image')).toHaveLength(5);

    // Replace image 1 from inside Edit Product panel even at 5/5 max images
    const editReplaceInput = screen.getByLabelText('Edit form change image 1 for White Maize');
    const updatedPhoto = new File(['jpg'], 'updated-maize.jpg', { type: 'image/jpeg' });
    fireEvent.change(editReplaceInput, { target: { files: [updatedPhoto] } });

    await waitFor(() => expect(screen.getByText('Product image updated.')).toBeInTheDocument());
    expect(productImages[0].id).toBe('img-1-updated');
    expect(screen.getByText('5/5')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/products/p1/images/img-1'),
      expect.objectContaining({ method: 'PUT' })
    );

    // Remove image 2 from Edit Product panel -> drops 5/5 -> 4/5 and unlocks Add Image
    fireEvent.click(screen.getByRole('button', { name: 'Edit form remove image 2 for White Maize' }));
    await waitFor(() => expect(screen.getByText('Product image removed.')).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText('4/5')).toBeInTheDocument());
    expect(screen.getByText('Product Images (4/5)')).toBeInTheDocument();
    expect(screen.queryByText(/You chose/i)).not.toBeInTheDocument();
    expect(screen.getByText('Add Image')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/products/p1/images/img-2'),
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('CategorySelect on Seller and Buyer dashboards orders Our Categories matching public page and updates selection cleanly', async () => {
    mockMatchMedia(false);
    const alignedCategories = [
      { id: 'c6', name: 'Other Agricultural Products', description: 'Honey and dairy' },
      { id: 'c3', name: 'Fruits', description: 'Orchard fruits' },
      { id: 'c1', name: 'Cereals and Grains', description: 'Grains and teff' },
      { id: 'c5', name: 'Oilseeds', description: 'Sesame and niger seed' },
      { id: 'c4', name: 'Pulses and Legumes', description: 'Chickpeas and lentils' },
      { id: 'c2', name: 'Vegetables', description: 'Potatoes and onions' },
    ];

    // 1. Seller dashboard custom CategorySelect orders canonical 01..06 categories
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'seller-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 's1', fullName: 'Abebe Kebede', email: 'seller@agrilink.local', role: 'SELLER' },
      })
    );
    global.fetch = vi.fn().mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('/api/categories')) {
        return { ok: true, status: 200, json: async () => alignedCategories };
      }
      if (target.includes('/api/products')) {
        return { ok: true, status: 200, json: async () => ({ items: [] }) };
      }
      return { ok: true, status: 200, json: async () => ({ unreadCount: 0 }) };
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/seller/products']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    const sellerCatTrigger = await waitFor(() => screen.getByLabelText('Category'));
    await waitFor(() => expect(sellerCatTrigger).toHaveAttribute('data-value', 'c1'));
    expect(sellerCatTrigger).toHaveTextContent('Cereals and Grains');

    fireEvent.click(sellerCatTrigger);
    const sellerOptions = screen.getAllByRole('option').map((el) => el.textContent);
    expect(sellerOptions[0]).toContain('Cereals and Grains');
    expect(sellerOptions[1]).toContain('Vegetables');
    expect(sellerOptions[2]).toContain('Fruits');
    expect(sellerOptions[3]).toContain('Pulses and Legumes');
    expect(sellerOptions[4]).toContain('Oilseeds');
    expect(sellerOptions[5]).toContain('Other Agricultural Products');

    fireEvent.click(screen.getByRole('option', { name: /Fruits/i }));
    expect(sellerCatTrigger).toHaveAttribute('data-value', 'c3');
    expect(sellerCatTrigger).toHaveTextContent('Fruits');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    unmount();
    sessionStorage.clear();

    // 2. Buyer BrowseProductsPage custom CategorySelect includes All Categories + Our Categories and filters queries
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'buyer-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 'b1', fullName: 'Tigist Alemu', email: 'buyer@agrilink.local', role: 'BUYER' },
      })
    );
    global.fetch = vi.fn().mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('/api/categories')) {
        return { ok: true, status: 200, json: async () => alignedCategories };
      }
      if (target.includes('/api/products')) {
        return { ok: true, status: 200, json: async () => ({ items: [], page: 0, totalPages: 0, totalElements: 0 }) };
      }
      return { ok: true, status: 200, json: async () => ({ unreadCount: 0 }) };
    });

    render(
      <MemoryRouter>
        <AuthProvider>
          <BasketProvider>
            <BrowseProductsPage />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    const buyerCatTrigger = await waitFor(() => screen.getByLabelText('Category'));
    expect(buyerCatTrigger).toHaveTextContent('All Categories');
    fireEvent.click(buyerCatTrigger);

    const buyerOptions = screen.getAllByRole('option').map((el) => el.textContent);
    expect(buyerOptions[0]).toContain('All Categories');
    expect(buyerOptions[1]).toContain('Cereals and Grains');
    expect(buyerOptions[6]).toContain('Other Agricultural Products');

    fireEvent.click(screen.getByRole('option', { name: /Oilseeds/i }));
    expect(buyerCatTrigger).toHaveAttribute('data-value', 'c5');
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('categoryId=c5'),
        expect.anything()
      )
    );
  });

  it('ProductDetailPage preserves loading, gallery, validation, and add-to-basket flow with glassmorphism UI', async () => {
    mockMatchMedia(false);
    sessionStorage.setItem(
      'agrilink_session_v1',
      JSON.stringify({
        token: 'buyer-token',
        expiresAt: '2099-01-01T00:00:00Z',
        user: { id: 'b1', fullName: 'Tigist Alemu', email: 'buyer@agrilink.local', role: 'BUYER' },
      })
    );
    const originalCreateObjectUrl = URL.createObjectURL;
    const originalRevokeObjectUrl = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((blob) => `blob:mock-${blob?.name || 'img'}`);
    URL.revokeObjectURL = vi.fn();

    try {
      global.fetch = vi.fn().mockImplementation(async (url) => {
        const target = String(url);
        if (target.includes('/api/products/p1')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              id: 'p1',
              name: 'White Magna Teff',
              categoryName: 'Cereals and Grains',
              location: 'Injibara',
              description: 'Clean highland teff harvested in Awi Zone.',
              price: 9800,
              quantity: 12,
              unit: 'QUINTAL',
              images: [{ id: 'img1' }, { id: 'img2' }],
              seller: {
                id: 's1',
                fullName: 'Abebe Kebede',
                businessName: 'Awi Highland Agro Produce',
                phone: '+251911223344',
                location: 'Injibara, Awi Zone',
              },
            }),
          };
        }
        if (target.includes('/api/images/')) {
          return {
            ok: true,
            status: 200,
            blob: async () => new Blob(['img'], { type: 'image/jpeg' }),
          };
        }
        return { ok: true, status: 200, json: async () => ({ unreadCount: 0 }) };
      });

      const { container } = render(
        <MemoryRouter initialEntries={['/products/p1']}>
          <AuthProvider>
            <BasketProvider>
              <Routes>
                <Route element={<ProtectedRoute><LayoutShell /></ProtectedRoute>}>
                  <Route path="/products/:id" element={<ProductDetailPage />} />
                  <Route path="/basket" element={<div>Basket Screen</div>} />
                </Route>
              </Routes>
            </BasketProvider>
          </AuthProvider>
        </MemoryRouter>
      );

      expect(await screen.findByRole('heading', { name: 'White Magna Teff' })).toBeInTheDocument();
      expect(screen.getByText(/Awi Highland Agro Produce/)).toBeInTheDocument();
      expect(screen.queryByText(/Available:|In Stock|Out of Stock/)).not.toBeInTheDocument();
      expect(container.querySelector('.product-detail-page')).toBeInTheDocument();
      expect(container.querySelectorAll('.glass-surface').length).toBeGreaterThanOrEqual(2);
      expect(container.querySelector('.glass-surface--mint')).toBeInTheDocument();

      // Switch gallery thumbnail
      const secondThumb = await screen.findByRole('button', { name: /View image 2 of White Magna Teff/i });
      fireEvent.click(secondThumb);
      expect(secondThumb).toHaveAttribute('aria-pressed', 'true');

      // Buyer may request any quantity regardless of current stock; seller decides on approval
      const qtyInput = screen.getByLabelText('Quantity (QUINTAL)');
      fireEvent.change(qtyInput, { target: { value: '20' } });
      fireEvent.click(screen.getByRole('button', { name: 'Add to Request Basket' }));
      expect(screen.getByText(/Added 20 QUINTAL of White Magna Teff to your request basket\./)).toBeInTheDocument();

      // Another quantity adds item to basket and enables Open Basket navigation
      fireEvent.change(qtyInput, { target: { value: '3' } });
      fireEvent.click(screen.getByRole('button', { name: 'Add to Request Basket' }));
      expect(screen.getByText(/Added 3 QUINTAL of White Magna Teff to your request basket\./)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Open Basket' }));
      expect(screen.getByText('Basket Screen')).toBeInTheDocument();
    } finally {
      URL.createObjectURL = originalCreateObjectUrl;
      URL.revokeObjectURL = originalRevokeObjectUrl;
    }
  });

  it('PublicProductsPage loads live DB categories & seller products, filters/searches/resets, and refreshes', async () => {
    mockMatchMedia(false);
    const categories = [
      { id: 'cat-cereals', name: 'Cereals and Grains', description: 'Highland grains', active: true },
      { id: 'cat-veg', name: 'Vegetables', description: 'Fresh farm vegetables', active: true },
      { id: 'cat-fruits', name: 'Fruits', description: 'Seasonal orchard fruits', active: true },
    ];
    let productsDb = [
      {
        id: 'pub-p1',
        name: 'White Magna Teff',
        description: 'Cleaned highland teff from Injibara.',
        price: 9800,
        quantity: 45,
        unit: 'QUINTAL',
        location: 'Injibara',
        status: 'ACTIVE',
        categoryId: 'cat-cereals',
        categoryName: 'Cereals and Grains',
        seller: { id: 's1', fullName: 'Abebe Kebede', businessName: 'Awi Highland Agro Produce', phone: '+251911223344', location: 'Injibara' },
        images: [{ id: 'img-101' }],
        createdAt: '2026-12-20T10:00:00Z',
      },
      {
        id: 'pub-p2',
        name: 'Red Shallot Onions',
        description: 'Cured red onions.',
        price: 85,
        quantity: 320,
        unit: 'KG',
        location: 'Chagni',
        status: 'ACTIVE',
        categoryId: 'cat-veg',
        categoryName: 'Vegetables',
        seller: { id: 's1', fullName: 'Abebe Kebede', businessName: 'Awi Highland Agro Produce', phone: '+251911223344', location: 'Injibara' },
        images: [],
        createdAt: '2026-12-20T11:00:00Z',
      },
    ];

    global.fetch = vi.fn().mockImplementation(async (url) => {
      const target = String(url);
      if (target.includes('/api/categories')) {
        return { ok: true, status: 200, json: async () => categories };
      }
      if (target.includes('/api/products')) {
        const parsed = new URL(target, 'http://localhost');
        const kw = (parsed.searchParams.get('keyword') || '').trim().toLowerCase();
        const catId = parsed.searchParams.get('categoryId') || '';
        const filtered = productsDb.filter((p) => {
          const matchesCat = !catId || p.categoryId === catId;
          const matchesKw = !kw || p.name.toLowerCase().includes(kw) || (p.description || '').toLowerCase().includes(kw);
          return matchesCat && matchesKw;
        });
        return {
          ok: true,
          status: 200,
          json: async () => ({ items: filtered, page: 0, size: 12, totalElements: filtered.length, totalPages: 1 }),
        };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    });

    render(
      <MemoryRouter initialEntries={['/marketplace']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Explore Agricultural Products' })).toBeInTheDocument();
    expect(
      screen.getByText('Discover fresh agricultural products from sellers and suppliers on AgriLink. Browse categories and find the products you need.')
    ).toBeInTheDocument();

    // Real seller-uploaded products & DB categories render
    expect(await screen.findByRole('heading', { level: 3, name: 'White Magna Teff' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Red Shallot Onions' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'White Magna Teff' })).toHaveAttribute('src', '/api/images/img-101');
    expect(screen.getByLabelText('No product image available')).toBeInTheDocument();

    // Filter by category Vegetables
    fireEvent.click(screen.getByRole('tab', { name: 'Vegetables' }));
    await waitFor(() => expect(screen.queryByRole('heading', { level: 3, name: 'White Magna Teff' })).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { level: 3, name: 'Red Shallot Onions' })).toBeInTheDocument();

    // Empty category state
    fireEvent.click(screen.getByRole('tab', { name: 'Fruits' }));
    expect(await screen.findByText('No products are currently available in Fruits.')).toBeInTheDocument();

    // Back to All Products
    fireEvent.click(screen.getByRole('tab', { name: 'All Products' }));
    expect(await screen.findByRole('heading', { level: 3, name: 'White Magna Teff' })).toBeInTheDocument();

    // Search by keyword + Reset Filters
    fireEvent.change(screen.getByLabelText('Search products by name or keyword'), { target: { value: 'Onion' } });
    await waitFor(() => expect(screen.queryByRole('heading', { level: 3, name: 'White Magna Teff' })).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { level: 3, name: 'Red Shallot Onions' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reset Filters' }));
    expect(await screen.findByRole('heading', { level: 3, name: 'White Magna Teff' })).toBeInTheDocument();

    // Newly uploaded seller product appears on refresh
    productsDb = [
      ...productsDb,
      {
        id: 'pub-p3',
        name: 'Awi Forest Honey',
        description: 'Pure forest white honey.',
        price: 720,
        quantity: 20,
        unit: 'KG',
        location: 'Banja',
        status: 'ACTIVE',
        categoryId: 'cat-cereals',
        categoryName: 'Cereals and Grains',
        seller: { id: 's1', fullName: 'Abebe Kebede', businessName: 'Awi Highland Agro Produce', phone: '+251911223344', location: 'Injibara' },
        images: [],
        createdAt: '2026-12-20T12:00:00Z',
      },
    ];
    fireEvent.click(screen.getByRole('button', { name: 'Refresh Listings' }));
    expect(await screen.findByRole('heading', { level: 3, name: 'Awi Forest Honey' })).toBeInTheDocument();
  });

  it('PublicProductDetailPage renders DB product details and routes unauthenticated visitors to existing login/register', async () => {
    mockMatchMedia(false);
    global.fetch = vi.fn().mockImplementation(async (url) => {
      if (String(url).includes('/api/products/pub-p1')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: 'pub-p1',
            name: 'White Magna Teff',
            description: 'Grade-A cleaned highland white teff.',
            price: 9800,
            quantity: 45,
            unit: 'QUINTAL',
            location: 'Injibara',
            status: 'ACTIVE',
            categoryId: 'cat-cereals',
            categoryName: 'Cereals and Grains',
            seller: { id: 's1', fullName: 'Abebe Kebede', businessName: 'Awi Highland Agro Produce', phone: '+251911223344', location: 'Injibara' },
            images: [{ id: 'img-101' }, { id: 'img-102' }],
            createdAt: '2026-12-20T10:00:00Z',
          }),
        };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    });

    render(
      <MemoryRouter initialEntries={['/marketplace/pub-p1']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { level: 1, name: 'White Magna Teff' })).toBeInTheDocument();
    expect(screen.getByText('Grade-A cleaned highland white teff.')).toBeInTheDocument();
    expect(screen.getByText('Available: 45 QUINTAL')).toBeInTheDocument();
    expect(screen.getByText('Awi Highland Agro Produce')).toBeInTheDocument();
    expect(screen.getByText('Phone: +251911223344')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'White Magna Teff' })).toHaveAttribute('src', '/api/images/img-101');
    expect(screen.getByRole('link', { name: 'Sign In to Order' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Create Buyer Account' })).toHaveAttribute('href', '/register');
  });

  it('HowItWorksPage renders buyer/seller journeys, expands/collapses FAQ, and navigates to public products and seller registration', async () => {
    mockMatchMedia(false);
    global.fetch = vi.fn().mockImplementation(async (url) => {
      if (String(url).includes('/api/categories')) {
        return { ok: true, status: 200, json: async () => [] };
      }
      if (String(url).includes('/api/products')) {
        return { ok: true, status: 200, json: async () => ({ items: [], page: 0, size: 12, totalElements: 0, totalPages: 0 }) };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    const publicNav = screen.getByRole('navigation', { name: 'Public Navigation' });
    fireEvent.click(within(publicNav).getByRole('link', { name: 'How It Works' }));

    expect(screen.getByRole('heading', { level: 1, name: 'How AgriLink Works' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'For Buyers – Find and Order Agricultural Products' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'For Sellers – Showcase and Sell Agricultural Products' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Bringing Buyers and Sellers Together' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Ready to Get Started with AgriLink?' })).toBeInTheDocument();

    // Actual categories are shown in Buyer Step 2
    expect(screen.getByRole('link', { name: 'Cereals and Grains' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Vegetables' })).toBeInTheDocument();

    // FAQ accordion expands & collapses
    const firstFaqBtn = screen.getByRole('button', { name: 'What is AgriLink?' });
    const sellerFaqBtn = screen.getByRole('button', { name: 'How can I become a seller?' });
    expect(firstFaqBtn).toHaveAttribute('aria-expanded', 'true');
    expect(sellerFaqBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(sellerFaqBtn);
    expect(sellerFaqBtn).toHaveAttribute('aria-expanded', 'true');
    expect(firstFaqBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(sellerFaqBtn);
    expect(sellerFaqBtn).toHaveAttribute('aria-expanded', 'false');

    // Become a Seller opens /register?role=SELLER with Seller fields preselected
    fireEvent.click(screen.getByRole('link', { name: 'Become a Seller' }));
    expect(screen.getByRole('heading', { name: /AgriLink Create Account/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Account Role')).toHaveValue('SELLER');
    expect(screen.getByLabelText('Business / Farm Name')).toBeInTheDocument();
    unmount();

    // Explore Products opens the Public Products Page (/marketplace)
    render(
      <MemoryRouter initialEntries={['/how-it-works']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    const exploreLinks = screen.getAllByRole('link', { name: /Explore Products/i });
    fireEvent.click(exploreLinks[0]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Explore Agricultural Products' })).toBeInTheDocument();
  });

  it('AboutUsPage renders sections, integrates public nav/footer, and connects Explore Products and Join as a Seller', async () => {
    mockMatchMedia(false);
    global.fetch = vi.fn().mockImplementation(async (url) => {
      if (String(url).includes('/api/categories')) {
        return { ok: true, status: 200, json: async () => [] };
      }
      if (String(url).includes('/api/products')) {
        return { ok: true, status: 200, json: async () => ({ items: [], page: 0, size: 12, totalElements: 0, totalPages: 0 }) };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    const publicNav = screen.getByRole('navigation', { name: 'Public Navigation' });
    fireEvent.click(within(publicNav).getByRole('link', { name: 'About Us' }));

    expect(screen.getByRole('heading', { level: 1, name: 'About AgriLink' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Who We Are' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Our Mission' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Our Vision' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'What AgriLink Offers' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'How AgriLink Works' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Why Choose AgriLink?' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Be Part of the AgriLink Marketplace' })).toBeInTheDocument();

    // Active nav state on About Us and shared footer present
    const aboutNav = within(screen.getByRole('navigation', { name: 'Public Navigation' })).getByRole('link', { name: 'About Us' });
    expect(aboutNav).toHaveClass('is-active');
    expect(aboutNav).toHaveAttribute('aria-current', 'page');

    // Join as a Seller opens Seller registration flow
    fireEvent.click(screen.getByRole('link', { name: 'Join as a Seller' }));
    expect(screen.getByRole('heading', { name: /AgriLink Create Account/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Account Role')).toHaveValue('SELLER');
    unmount();

    // Explore Products opens Public Products Page (/marketplace)
    render(
      <MemoryRouter initialEntries={['/about']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );
    const exploreLinks = screen.getAllByRole('link', { name: /Explore Products/i });
    fireEvent.click(exploreLinks[0]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Explore Agricultural Products' })).toBeInTheDocument();
  });

  it('ContactUsPage integrates public nav/footer, validates fields, submits to /api/contact with duplicate guard, handles failures, expands FAQ, and connects Explore Products', async () => {
    mockMatchMedia(false);

    let resolvePendingRequest;
    let shouldFailNext = false;

    global.fetch = vi.fn().mockImplementation(async (url, init = {}) => {
      const target = String(url);
      if (target.includes('/api/contact') && init.method === 'POST') {
        if (shouldFailNext) {
          return {
            ok: false,
            status: 500,
            json: async () => ({ code: 'INTERNAL_ERROR', message: 'Unable to store contact message right now.' }),
          };
        }
        const body = JSON.parse(init.body);
        return new Promise((resolve) => {
          resolvePendingRequest = () =>
            resolve({
              ok: true,
              status: 201,
              json: async () => ({
                id: 'msg-101',
                fullName: body.fullName,
                email: body.email,
                subject: body.subject,
                message: body.message,
                createdAt: '2026-12-21T10:30:00Z',
              }),
            });
        });
      }
      if (target.includes('/api/categories')) {
        return { ok: true, status: 200, json: async () => [] };
      }
      if (target.includes('/api/products')) {
        return { ok: true, status: 200, json: async () => ({ items: [], page: 0, size: 12, totalElements: 0, totalPages: 0 }) };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    const publicNav = screen.getByRole('navigation', { name: 'Public Navigation' });
    fireEvent.click(within(publicNav).getByRole('link', { name: 'Contact Us' }));

    // Hero, Contact Information, Form, FAQ, and CTA headings
    expect(screen.getByRole('heading', { level: 1, name: 'Get in Touch with AgriLink' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Contact Information' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Send Us a Message' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Frequently Asked Questions' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: "Let's Grow Together with AgriLink" })).toBeInTheDocument();

    // Active nav state
    const activeContactNav = within(screen.getByRole('navigation', { name: 'Public Navigation' })).getByRole('link', { name: 'Contact Us' });
    expect(activeContactNav).toHaveClass('is-active');
    expect(activeContactNav).toHaveAttribute('aria-current', 'page');

    // Placeholder state when official email/phone are not configured (no fake mailto/tel links)
    expect(screen.getByText('Official support email is not yet configured.')).toBeInTheDocument();
    expect(screen.getByText('Official support phone number is not yet configured.')).toBeInTheDocument();
    expect(screen.getByText('Injibara & Awi Zone Agricultural Producers')).toBeInTheDocument();
    expect(screen.getByText('Mon – Sat · EAT (Africa/Addis_Ababa)')).toBeInTheDocument();

    // Required field & email validation prevents submission
    fireEvent.click(screen.getByRole('button', { name: 'Send Message' }));
    expect(screen.getByText('Full name is required.')).toBeInTheDocument();
    expect(screen.getByText('Email address is required.')).toBeInTheDocument();
    expect(screen.getByText('Subject is required.')).toBeInTheDocument();
    expect(screen.getByText('Message is required.')).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Tigist Alemu' } });
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'not-an-email' } });
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Order Support' } });
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'I need help checking my order.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Message' }));
    expect(screen.getByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();

    // Fix email and submit -> loading state disables button and prevents duplicate submission
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'tigist@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Message' }));

    const sendingBtn = screen.getByRole('button', { name: 'Sending Message...' });
    expect(sendingBtn).toBeDisabled();
    fireEvent.click(sendingBtn);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    // Resolve backend request -> displays success message and resets form
    await act(async () => {
      resolvePendingRequest();
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Thank you, Tigist Alemu.');
    expect(screen.getByLabelText('Full Name')).toHaveValue('');

    // Failed submission displays error alert and never displays success
    shouldFailNext = true;
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Abebe Kebede' } });
    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'abebe@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Seller Onboarding' }));
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Interested in listing red onions.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Message' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to store contact message right now.');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    // FAQ accordion expand/collapse
    const q1 = screen.getByRole('button', { name: 'What is AgriLink?' });
    const q3 = screen.getByRole('button', { name: 'How can I become a seller?' });
    expect(q1).toHaveAttribute('aria-expanded', 'true');
    expect(q3).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(q3);
    expect(q3).toHaveAttribute('aria-expanded', 'true');
    expect(q1).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(q3);
    expect(q3).toHaveAttribute('aria-expanded', 'false');

    // Bottom Explore Products CTA navigates to /marketplace
    const ctaSection = screen.getByRole('heading', { level: 2, name: "Let's Grow Together with AgriLink" }).closest('section');
    fireEvent.click(within(ctaSection).getByRole('link', { name: /Explore Products/i }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Explore Agricultural Products' })).toBeInTheDocument();
    unmount();

    // Clickable mailto & tel links render when contactInfo is configured
    render(
      <MemoryRouter initialEntries={['/contact']}>
        <AuthProvider>
          <BasketProvider>
            <ContactUsPage
              contactInfo={{
                email: 'support@agrilink.org',
                phone: '+251 911 223344',
                location: 'Injibara, Ethiopia',
                hours: 'Mon - Fri 08:00 - 17:00',
              }}
            />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'support@agrilink.org' })).toHaveAttribute('href', 'mailto:support@agrilink.org');
    expect(screen.getByRole('link', { name: '+251 911 223344' })).toHaveAttribute('href', 'tel:+251911223344');
  });

  it('Public header exposes only Sign In and login page offers a single Buyer/Seller registration button', () => {
    mockMatchMedia(false);
    global.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });

    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    const header = document.querySelector('.landing-nav-wrap');
    const nav = within(header).getByRole('navigation', { name: 'Public Navigation' });
    ['Home', 'Products', 'How It Works', 'About Us', 'Contact Us'].forEach((label) => {
      expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument();
    });

    const signIn = within(header).getByRole('link', { name: 'Sign In' });
    expect(signIn).toHaveAttribute('href', '/login');
    expect(within(header).queryByRole('link', { name: /register/i })).not.toBeInTheDocument();
    expect(document.querySelectorAll('a[href^="/register"]')).toHaveLength(0);
    expect(within(header).getAllByRole('button', { name: 'Switch to dark mode' }).length).toBeGreaterThan(0);

    fireEvent.click(signIn);
    expect(screen.getByRole('heading', { name: 'AgriLink Sign In' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument();
    const passwordInput = screen.getByLabelText('Password');
    expect(passwordInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    const registerLinks = [...document.querySelectorAll('a[href^="/register"]')];
    expect(registerLinks).toHaveLength(1);
    expect(registerLinks[0]).toHaveTextContent('Create a Buyer or Seller Account');
    fireEvent.click(registerLinks[0]);
    expect(screen.getByRole('heading', { name: /Create Account/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Buyer/ })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Seller/ })).toBeInTheDocument();
  });

  it('ProductCard hides exact quantity and hides stock badges for buyers', () => {
    const product = {
      id: 'p-1',
      name: 'White Magna Teff',
      categoryName: 'Cereals and Grains',
      price: 120,
      quantity: 45,
      unit: 'QUINTAL',
      location: 'Injibara',
      seller: { businessName: 'Awi Highland Agro Produce' },
    };
    const { container, rerender } = render(
      <MemoryRouter>
        <AuthProvider>
          <BasketProvider>
            <ProductCard product={product} />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('In Stock')).toBeInTheDocument();
    expect(container.textContent).toContain('Injibara');
    expect(container.textContent).not.toMatch(/Available:/i);
    expect(container.textContent).not.toContain('45');
    expect(screen.getByRole('link', { name: 'View Details' })).toHaveAttribute('href', '/products/p-1');

    rerender(
      <MemoryRouter>
        <AuthProvider>
          <BasketProvider>
            <ProductCard product={product} showStockStatus={false} />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.queryByText(/In Stock|Out of Stock/)).not.toBeInTheDocument();
    expect(container.textContent).toContain('Injibara');
    expect(container.textContent).not.toContain('45');
  });
});
