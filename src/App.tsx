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

import { useUIStore } from './store/ui';
import { CreateEditLinkDialog } from './components/CreateEditLinkDialog';

// Dashboard Layout component (moved here to centralize layout definition)
const DashboardLayout = () => {
  const { isCreateLinkDialogOpen, setCreateLinkDialogOpen } = useUIStore();

  return (
    <div className="grid h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[240px_1fr] overflow-hidden">
      <Sidebar />
      <div className="flex flex-col h-full overflow-hidden"> {/* Add overflow-hidden here to constrain flex child */}
        <Header />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
      <CreateEditLinkDialog 
        open={isCreateLinkDialogOpen} 
        onOpenChange={setCreateLinkDialogOpen} 
        onSuccess={() => {
           // 简单处理：如果在相关页面，刷新以更新数据
           if (window.location.pathname === '/links' || window.location.pathname === '/dashboard') {
             window.location.reload(); 
           }
        }}
      />
    </div>
  );
};

function App() {
  return (
    <>
      <Toaster position="top-center" richColors />
      <Routes>
        {/* Public Landing Route (always accessible) */}
        <Route element={<PublicLayout />}>
          <Route path="/landing" element={<LandingPage />} />
        </Route>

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
