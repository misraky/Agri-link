import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AsyncButton } from '../components/AsyncButton';
import { DataStateWrapper } from '../components/DataStateWrapper';
import { FormField } from '../components/FormField';
import { LayoutShell } from '../components/LayoutShell';
import { AuthProvider } from '../context/AuthContext';
import { BasketProvider } from '../context/BasketContext';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { MyOrdersPage } from '../pages/buyer/MyOrdersPage';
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

  it('LandingPage renders publicly at / without sidebar/profile dropdown and links to login/register', () => {
    mockMatchMedia(false);
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <BasketProvider>
            <AppRoutes />
          </BasketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /Connecting Farmers and Buyers, One Order at a Time\./i })).toBeInTheDocument();
    expect(screen.getByText('Fresh & Quality Products')).toBeInTheDocument();
    expect(screen.queryByText('Secure Transactions')).not.toBeInTheDocument();
    expect(screen.queryByText('Fast & Reliable Delivery')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Our Categories' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Role Navigation' })).not.toBeInTheDocument();
    expect(screen.queryByText('Sign Out')).not.toBeInTheDocument();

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

    // Unauthenticated Explore Products prompts to sign in
    fireEvent.click(screen.getByRole('button', { name: /Explore Products/i }));
    expect(screen.getByText('Sign in required to browse live seller listings')).toBeInTheDocument();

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
    expect(screen.getByRole('status')).toHaveTextContent('Thank you, Abebe.');

    // Sign In link navigates to existing login page
    fireEvent.click(screen.getAllByRole('link', { name: 'Sign In' })[0]);
    expect(screen.getByRole('heading', { name: 'AgriLink Sign In' })).toBeInTheDocument();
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
        ordersState = ordersState.map((o) => (o.id === id ? { ...o, status: 'CANCELLED' } : o));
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

    // Cancelling immediately decrements active numbering from #2 to #1
    await waitFor(() => expect(screen.queryByText('#2')).not.toBeInTheDocument());
    expect(screen.getByText('#1')).toBeInTheDocument();

    const removeButtons = screen.getAllByRole('button', { name: 'Remove' });
    expect(removeButtons).toHaveLength(1);
    fireEvent.click(removeButtons[0]);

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

    global.fetch = vi.fn().mockImplementation(async (url) => {
      if (String(url).includes('/api/notifications')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            {
              id: 'n1',
              title: 'New purchase request received',
              message: 'Order #aaaaaaaa for ETB 500.00 is awaiting your review.',
              referenceType: 'ORDER',
              referenceId: activeOrderId,
              read: false,
              createdAt: '2026-12-17T10:00:00Z',
            },
            {
              id: 'n2',
              title: 'Order status updated',
              message: 'Order #7a6d78d2 transitioned to CANCELLED.',
              referenceType: 'ORDER',
              referenceId: cancelledOrderId,
              read: false,
              createdAt: '2026-12-17T09:55:00Z',
            },
          ],
        };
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
      expect(screen.getByText('Order #1 for ETB 500.00 is awaiting your review.')).toBeInTheDocument()
    );
    expect(screen.getByText('Order transitioned to CANCELLED.')).toBeInTheDocument();
    expect(screen.queryByText(/7a6d78d2/)).not.toBeInTheDocument();
    expect(screen.queryByText(/aaaaaaaa/)).not.toBeInTheDocument();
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
});
