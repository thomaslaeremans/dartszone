import { Toaster } from "@/components/ui/toaster";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard';
import QuickGame from './pages/QuickGame';
import Statistics from './pages/Statistics';
import Tournaments from './pages/Tournaments/Tournaments';
import TournamentDetail from './pages/Tournaments/TournamentDetail';
import CreateTournament from './pages/Tournaments/CreateTournament';
import Profile from './pages/Profile';
import Settings from "./pages/Settings";
import TournamentAdmin from "./pages/Admin/Tournaments/TournamentAdmin";

function AppRoutes() {
  const location = useLocation();

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected routes with DashboardLayout */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/quick-game" element={<QuickGame />} />
        <Route path="/statistics" element={<Statistics />} />
        <Route path="/tournaments" element={<Tournaments />} />

        <Route
          path="/tournaments/:id"
          element={<TournamentDetail key={location.pathname} />}
        />

        <Route path="/tournaments/create" element={<CreateTournament />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />

        {/* Tournament Admin */}
        <Route
          path="/admin/tournaments/:id"
          element={<TournamentAdmin key={location.pathname} />}
        />
      </Route>

      {/* Redirect root */}
      <Route
        path="/"
        element={
          localStorage.getItem('token')
            ? <Navigate to="/dashboard" replace />
            : <Navigate to="/login" replace />
        }
      />

      {/* 404 */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <AppRoutes />
      <Toaster />
    </Router>
  );
}