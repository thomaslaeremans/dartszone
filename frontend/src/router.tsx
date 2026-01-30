import { createBrowserRouter, Navigate } from "react-router-dom";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import DashboardLayout from "@/layouts/DashboardLayout";
import Dashboard from "@/pages/Dashboard";
import QuickGame from "@/pages/QuickGame";
import Tournaments from "@/pages/Tournaments";
import Statistics from "@/pages/Statistics";
import Profile from "@/pages/Profile";
import Settings from "@/pages/Settings";

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

export const router = createBrowserRouter([
  {
    path: "/",
    element: localStorage.getItem('token') 
      ? <Navigate to="/dashboard" replace /> 
      : <Navigate to="/login" replace />
  },
  {
    path: "/login",
    element: <Login />
  },
  {
    path: "/register",
    element: <Register />
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        path: "dashboard",
        element: <Dashboard />
      },
      {
        path: "quick-game",
        element: <QuickGame />
      },
      {
        path: "tournaments",
        element: <Tournaments />
      },
      {
        path: "statistics",
        element: <Statistics />
      },
      {
        path: "profile",
        element: <Profile />
      },
      {
        path: "settings",
        element: <Settings />
      }
    ]
  },
  {
    path: "*",
    element: <Navigate to="/login" replace />
  }
]);