import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Role } from '../types';
import StatusBadge from './StatusBadge';

interface NavItem {
  to: string;
  label: string;
  roles?: Role[];
}

const NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/products', label: 'Products' },
  { to: '/categories', label: 'Categories' },
  { to: '/suppliers', label: 'Suppliers' },
  { to: '/customers', label: 'Customers' },
  { to: '/sales/new', label: 'New sale', roles: ['ADMIN', 'CASHIER'] },
  { to: '/invoices', label: 'Invoices' },
  { to: '/reports/stock', label: 'Stock reports', roles: ['ADMIN', 'ACCOUNTANT'] },
  { to: '/notifications', label: 'Notifications' },
  { to: '/activity', label: 'Activity log', roles: ['ADMIN', 'ACCOUNTANT'] },
  { to: '/users', label: 'Users', roles: ['ADMIN'] },
  { to: '/profile', label: 'Profile & settings' },
];

const TITLES: [RegExp, string][] = [
  [/^\/dashboard/, 'Dashboard'],
  [/^\/products\/new/, 'New product'],
  [/^\/products\/\d+\/edit/, 'Edit product'],
  [/^\/products\/\d+/, 'Product details'],
  [/^\/products/, 'Products'],
  [/^\/import/, 'CSV import'],
  [/^\/categories/, 'Categories'],
  [/^\/suppliers/, 'Suppliers'],
  [/^\/customers\/\d+/, 'Customer details'],
  [/^\/customers/, 'Customers'],
  [/^\/sales\/new/, 'New sale'],
  [/^\/invoices\/\d+/, 'Invoice details'],
  [/^\/invoices/, 'Invoices'],
  [/^\/reports\/stock/, 'Stock reports'],
  [/^\/notifications/, 'Notifications'],
  [/^\/activity/, 'Activity log'],
  [/^\/users/, 'Users'],
  [/^\/profile/, 'Profile & settings'],
];

export default function AppLayout() {
  const { user, unreadCount, logout } = useApp();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  if (!user) return null;
  const title = TITLES.find(([pattern]) => pattern.test(location.pathname))?.[1] || 'Store Inventory';
  const items = NAV.filter((item) => !item.roles || item.roles.includes(user.role));

  return (
    <div className='app-shell'>
      {drawerOpen && <div className='sidebar-backdrop' onClick={() => setDrawerOpen(false)} />}
      <aside className={`sidebar${drawerOpen ? ' open' : ''}`}>
        <div className='sidebar-brand'>
          <span className='brand-mark'>SI</span>
          <span>Store Inventory</span>
        </div>
        <nav className='sidebar-nav' aria-label='Main navigation'>
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className='app-main'>
        <header className='topbar'>
          <button type='button' className='btn btn-ghost menu-btn' onClick={() => setDrawerOpen(true)} aria-label='Open navigation'>
            ☰
          </button>
          <h1 className='topbar-title'>{title}</h1>
          <div className='topbar-right'>
            <NavLink to='/notifications' className='notif-link'>
              <span>Alerts</span>
              {unreadCount > 0 && <span className='notif-count'>{unreadCount}</span>}
            </NavLink>
            <div className='user-chip'>
              <span className='user-name'>{user.name}</span>
              <StatusBadge status={user.role} />
            </div>
            <button type='button' className='btn btn-ghost' onClick={() => void logout()}>
              Log out
            </button>
          </div>
        </header>
        <main className='page-content'>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
