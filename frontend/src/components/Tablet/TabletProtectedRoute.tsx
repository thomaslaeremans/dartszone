import { Navigate } from 'react-router-dom';

export default function TabletProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('tablet_token');
  if (!token) {
    return <Navigate to="/tablet" replace />;
  }
  return <>{children}</>;
}
