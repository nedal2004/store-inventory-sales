import { Navigate, Outlet } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import LoadingState from './LoadingState';

export default function ProtectedRoute() {
  const { user, loading } = useApp();
  if (loading) {
    return (
      <div className='page-loader'>
        <LoadingState message='Checking your session…' />
      </div>
    );
  }
  if (!user) return <Navigate to='/login' replace />;
  return <Outlet />;
}
