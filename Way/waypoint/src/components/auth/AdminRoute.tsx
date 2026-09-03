import { Navigate } from 'react-router-dom';
import { useAuth, useUserRole } from '@/hooks';

interface AdminRouteProps {
  children: React.ReactNode;
}

export function AdminRoute({ children }: AdminRouteProps) {
  const { user } = useAuth();
  const { role, loading } = useUserRole();

  console.log('[AdminRoute] loading:', loading, 'user:', user?.id, 'role:', role);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#0F0F0F',
        color: '#F5F5F7',
      }}>
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (role !== 'admin') {
    console.log('[AdminRoute] Role is not admin, redirecting. Role:', role);
    return <Navigate to="/trips" replace />;
  }

  return <>{children}</>;
}
