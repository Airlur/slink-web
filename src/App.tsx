import { Routes, Route, Outlet, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/auth';
import { PublicLayout } from './components/layout/PublicLayout';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { AuthLayout } from './components/layout/AuthLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { LinksManagementPage } from './pages/LinksManagementPage';
import { LinkDetailsPage } from './pages/LinkDetailsPage';
import { AnalyticsPage } from './pages/AnalyticsPage'; // Import AnalyticsPage
import { SettingsPage } from './pages/SettingsPage';   // Import SettingsPage
import { ProfilePage } from './pages/ProfilePage';     // Import ProfilePage
import { NotFoundPage } from './pages/NotFoundPage';   // Import NotFoundPage
import { Toaster } from 'sonner';

// Route guards
const ProtectedRoute = () => {
  const { isAuthenticated } = useAuthStore();
  // TODO: Add loading state for auth check
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

const GuestRoute = () => {
  const { isAuthenticated } = useAuthStore();
  // TODO: Add loading state for auth check
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />;
};

// Dashboard Layout component (moved here to centralize layout definition)
const DashboardLayout = () => (
  <div className="flex min-h-screen w-full flex-col bg-muted/40 lg:grid lg:grid-cols-[240px_1fr]">
    <Sidebar />
    <div className="flex flex-col">
      <Header />
      <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
        <Outlet />
      </main>
    </div>
  </div>
);

function App() {
  return (
    <>
      <Toaster position="top-center" richColors />
      <Routes>
        {/* Public Routes */}
        <Route element={<GuestRoute />}>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
          </Route>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>
        </Route>

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/links" element={<LinksManagementPage />} />
            <Route path="/links/:shortCode" element={<LinkDetailsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Catch all - 404 Page */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}

export default App;
;