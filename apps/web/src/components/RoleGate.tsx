import { ReactNode } from 'react';
import { useApp } from '../context/AppContext';
import { Role } from '../types';
import ErrorState from './ErrorState';

export default function RoleGate({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useApp();
  if (!user || !roles.includes(user.role)) {
    return (
      <ErrorState
        title='Access denied'
        message='Your role does not have permission to open this page. If you think this is a mistake, ask an administrator.'
      />
    );
  }
  return <>{children}</>;
}
