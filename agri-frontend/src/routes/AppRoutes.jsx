import { Navigate, Route, Routes } from 'react-router-dom';
import { LayoutShell } from '../components/LayoutShell';
import { useAuth } from '../context/AuthContext';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { LandingPage } from '../pages/public/LandingPage';
import { AboutUsPage } from '../pages/public/AboutUsPage';
import { ContactUsPage } from '../pages/public/ContactUsPage';
import { HowItWorksPage } from '../pages/public/HowItWorksPage';
import { PublicProductsPage } from '../pages/public/PublicProductsPage';
import { PublicProductDetailPage } from '../pages/public/PublicProductDetailPage';
import { BrowseProductsPage } from '../pages/buyer/BrowseProductsPage';
import { ProductDetailPage } from '../pages/buyer/ProductDetailPage';
import { BasketPage } from '../pages/buyer/BasketPage';
import { MyOrdersPage } from '../pages/buyer/MyOrdersPage';
import { SellerDashboardPage } from '../pages/seller/SellerDashboardPage';
import { MyProductsPage } from '../pages/seller/MyProductsPage';
import { IncomingOrdersPage } from '../pages/seller/IncomingOrdersPage';
import { ReportsPage } from '../pages/seller/ReportsPage';
import { CategoriesPage } from '../pages/admin/CategoriesPage';
import { UsersPage } from '../pages/admin/UsersPage';
import { ModerationPage } from '../pages/admin/ModerationPage';
import { AuditSummaryPage } from '../pages/admin/AuditSummaryPage';
import { NotificationsPage } from '../pages/shared/NotificationsPage';
import { ProfilePage } from '../pages/shared/ProfilePage';
import { homeRouteForRole, ProtectedRoute } from './ProtectedRoute';

export function AppRoutes() {
  const { isAuthenticated, role } = useAuth();
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutUsPage />} />
      <Route path="/contact" element={<ContactUsPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/marketplace" element={<PublicProductsPage />} />
      <Route path="/marketplace/:id" element={<PublicProductDetailPage />} />
      <Route path="/login" element={isAuthenticated ? <Navigate to={homeRouteForRole(role)} replace /> : <LoginPage />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to={homeRouteForRole(role)} replace /> : <RegisterPage />} />

      <Route element={<ProtectedRoute><LayoutShell /></ProtectedRoute>}>
        <Route path="/products" element={<BrowseProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/basket" element={<ProtectedRoute allowedRoles={['BUYER']}><BasketPage /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute allowedRoles={['BUYER']}><MyOrdersPage /></ProtectedRoute>} />

        <Route path="/seller/dashboard" element={<ProtectedRoute allowedRoles={['SELLER']}><SellerDashboardPage /></ProtectedRoute>} />
        <Route path="/seller/products" element={<ProtectedRoute allowedRoles={['SELLER']}><MyProductsPage /></ProtectedRoute>} />
        <Route path="/seller/orders" element={<ProtectedRoute allowedRoles={['SELLER']}><IncomingOrdersPage /></ProtectedRoute>} />
        <Route path="/seller/reports" element={<ProtectedRoute allowedRoles={['SELLER']}><ReportsPage /></ProtectedRoute>} />
        <Route path="/seller/import" element={<ProtectedRoute allowedRoles={['SELLER']}><Navigate to="/seller/products" replace /></ProtectedRoute>} />

        <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['ADMIN']}><CategoriesPage /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><UsersPage /></ProtectedRoute>} />
        <Route path="/admin/moderation" element={<ProtectedRoute allowedRoles={['ADMIN']}><ModerationPage /></ProtectedRoute>} />
        <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={['ADMIN']}><ReportsPage /></ProtectedRoute>} />
        <Route path="/admin/audit" element={<ProtectedRoute allowedRoles={['ADMIN']}><AuditSummaryPage /></ProtectedRoute>} />

        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to={isAuthenticated ? homeRouteForRole(role) : '/'} replace />} />
    </Routes>
  );
}
