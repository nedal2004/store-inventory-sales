import { Link } from 'react-router-dom';
import { apiGet } from '../services/api';
import { DashboardSummary } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import Money from '../components/Money';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import DateText from '../components/DateText';
import SalesBarChart from '../components/SalesBarChart';

export default function DashboardPage() {
  const { user } = useApp();
  const { data, loading, error, reload } = useFetch(() => apiGet<DashboardSummary>('/dashboard/summary'), []);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState message={error?.message || 'Could not load the dashboard.'} onRetry={reload} />;

  return (
    <div className='stack'>
      <div className='kpi-grid'>
        <div className='kpi-card'>
          <span className='kpi-label'>Today sales</span>
          <strong className='kpi-value'>
            <Money amount={data.today.sales} />
          </strong>
          <span className='kpi-hint'>{data.today.invoiceCount} invoices today</span>
        </div>
        <div className='kpi-card'>
          <span className='kpi-label'>This month</span>
          <strong className='kpi-value'>
            <Money amount={data.month.sales} />
          </strong>
          <span className='kpi-hint'>{data.month.invoiceCount} invoices this month</span>
        </div>
        <div className='kpi-card'>
          <span className='kpi-label'>Low stock</span>
          <strong className='kpi-value'>{data.lowStockCount}</strong>
          <span className='kpi-hint'>at or below minimum</span>
        </div>
        <div className='kpi-card'>
          <span className='kpi-label'>Out of stock</span>
          <strong className='kpi-value'>{data.outOfStockCount}</strong>
          <span className='kpi-hint'>of {data.totalProducts} products</span>
        </div>
      </div>

      <section className='panel'>
        <div className='panel-head'>
          <h2>Sales — last 7 days</h2>
        </div>
        <SalesBarChart data={data.salesSeries} />
      </section>

      <div className='two-col'>
        <section className='panel'>
          <div className='panel-head'>
            <h2>Latest invoices</h2>
            <Link className='btn btn-ghost btn-sm' to='/invoices'>
              View all
            </Link>
          </div>
          <DataTable
            rows={data.recentInvoices}
            rowKey={(row) => row.id}
            emptyMessage='No invoices yet.'
            columns={[
              { key: 'invoiceNumber', header: 'Invoice', render: (row) => <Link to={`/invoices/${row.id}`}>{row.invoiceNumber}</Link> },
              { key: 'customerName', header: 'Customer' },
              { key: 'createdAt', header: 'Date', render: (row) => <DateText value={row.createdAt} /> },
              { key: 'total', header: 'Total', className: 'num', render: (row) => <Money amount={row.total} /> },
              { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            ]}
          />
        </section>
        <section className='panel'>
          <div className='panel-head'>
            <h2>Low stock</h2>
            {user?.role !== 'CASHIER' && (
              <Link className='btn btn-ghost btn-sm' to='/reports/stock'>
                Stock report
              </Link>
            )}
          </div>
          <DataTable
            rows={data.lowStock}
            rowKey={(row) => row.id}
            emptyMessage='No low-stock products.'
            columns={[
              { key: 'name', header: 'Product', render: (row) => <Link to={`/products/${row.id}`}>{row.name}</Link> },
              { key: 'sku', header: 'SKU' },
              { key: 'quantity', header: 'Qty', className: 'num' },
              { key: 'minQuantity', header: 'Min', className: 'num' },
            ]}
          />
        </section>
      </div>
    </div>
  );
}
