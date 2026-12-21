import { Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ToastProvider } from './components/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import RoleGate from './components/RoleGate';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProductsPage from './pages/ProductsPage';
import ProductFormPage from './pages/ProductFormPage';
import ProductDetailPage from './pages/ProductDetailPage';
import ImportPage from './pages/ImportPage';
import CategoriesPage from './pages/CategoriesPage';
import SuppliersPage from './pages/SuppliersPage';
import CustomersPage from './pages/CustomersPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import NewSalePage from './pages/NewSalePage';
import InvoicesPage from './pages/InvoicesPage';
import InvoiceDetailPage from './pages/InvoiceDetailPage';
import StockReportPage from './pages/StockReportPage';
import NotificationsPage from './pages/NotificationsPage';
import ActivityPage from './pages/ActivityPage';
import ProfilePage from './pages/ProfilePage';
import UsersPage from './pages/UsersPage';

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <Routes>
          <Route path='/login' element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path='/' element={<Navigate to='/dashboard' replace />} />
              <Route path='/dashboard' element={<DashboardPage />} />
              <Route path='/products' element={<ProductsPage />} />
              <Route
                path='/products/new'
                element={
                  <RoleGate roles={['ADMIN']}>
                    <ProductFormPage />
                  </RoleGate>
                }
              />
              <Route path='/products/:id' element={<ProductDetailPage />} />
              <Route
                path='/products/:id/edit'
                element={
                  <RoleGate roles={['ADMIN']}>
                    <ProductFormPage />
                  </RoleGate>
                }
              />
              <Route
                path='/import'
                element={
                  <RoleGate roles={['ADMIN']}>
                    <ImportPage />
                  </RoleGate>
                }
              />
              <Route path='/categories' element={<CategoriesPage />} />
              <Route path='/suppliers' element={<SuppliersPage />} />
              <Route path='/customers' element={<CustomersPage />} />
              <Route path='/customers/:id' element={<CustomerDetailPage />} />
              <Route
                path='/sales/new'
                element={
                  <RoleGate roles={['ADMIN', 'CASHIER']}>
                    <NewSalePage />
                  </RoleGate>
                }
              />
              <Route path='/invoices' element={<InvoicesPage />} />
              <Route path='/invoices/:id' element={<InvoiceDetailPage />} />
              <Route
                path='/reports/stock'
                element={
                  <RoleGate roles={['ADMIN', 'ACCOUNTANT']}>
                    <StockReportPage />
                  </RoleGate>
                }
              />
              <Route path='/notifications' element={<NotificationsPage />} />
              <Route
                path='/activity'
                element={
                  <RoleGate roles={['ADMIN', 'ACCOUNTANT']}>
                    <ActivityPage />
                  </RoleGate>
                }
              />
              <Route
                path='/users'
                element={
                  <RoleGate roles={['ADMIN']}>
                    <UsersPage />
                  </RoleGate>
                }
              />
              <Route path='/profile' element={<ProfilePage />} />
            </Route>
          </Route>
          <Route path='*' element={<Navigate to='/dashboard' replace />} />
        </Routes>
      </ToastProvider>
    </AppProvider>
  );
}
