import { QueryClientProvider } from '@tanstack/react-query';
import { lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { Toaster } from './components/ui/sonner';
import { AuthProvider } from './contexts/AuthContext';
import { loadDashboard } from './lib/dashboardLoader';
import { queryClient } from './lib/queryClient';
import Login from './pages/Login';
import PrivacyPage from './pages/PrivacyPage';

const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const BetsPage = lazy(() => import('./pages/BetsPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const Dashboard = lazy(loadDashboard);
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function DashboardRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: '/dashboard', search, hash }} replace />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Toaster position="top-right" />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/personvern" element={<PrivacyPage />} />
            <Route path="/register" element={<Navigate to="/login" replace />} />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardRedirect />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/bets" element={<BetsPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/favorites" element={<FavoritesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
