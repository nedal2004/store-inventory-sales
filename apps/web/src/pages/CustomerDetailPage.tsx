import { Link, useParams } from 'react-router-dom';
import { apiGet } from '../services/api';
import { Customer } from '../types';
import { useFetch } from '../hooks/useFetch';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Money from '../components/Money';
import DateText from '../components/DateText';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const { data: customer, loading, error, reload } = useFetch(() => apiGet<Customer>(`/customers/${id}`), [id]);

  if (loading) return <LoadingState message='Loading customer…' />;
  if (error || !customer) return <ErrorState message={error?.message || 'Customer not found.'} onRetry={reload} />;

  return (
    <div className='stack'>
      <div className='page-actions'>
        <Link className='btn btn-ghost' to='/customers'>
          Back to customers
        </Link>
      </div>
      <section className='panel'>
        <div className='panel-head'>
          <h2>{customer.name}</h2>
        </div>
        <dl className='detail-grid'>
          <div className='detail-item'>
            <dt className='detail-label'>Phone</dt>
            <dd className='detail-value'>{customer.phone || '—'}</dd>
          </div>
          <div className='detail-item'>
            <dt className='detail-label'>Email</dt>
            <dd className='detail-value'>{customer.email || '—'}</dd>
          </div>
          <div className='detail-item'>
            <dt className='detail-label'>Address</dt>
            <dd className='detail-value'>{customer.address || '—'}</dd>
          </div>
          <div className='detail-item detail-wide'>
            <dt className='detail-label'>Notes</dt>
            <dd className='detail-value'>{customer.notes || '—'}</dd>
          </div>
        </dl>
      </section>
      <section className='panel'>
        <div className='panel-head'>
          <h2>Invoices</h2>
        </div>
        <DataTable
          rows={customer.invoices || []}
          rowKey={(row) => row.id}
          emptyMessage='No invoices for this customer yet.'
          columns={[
            { key: 'invoiceNumber', header: 'Invoice', render: (row) => <Link to={`/invoices/${row.id}`}>{row.invoiceNumber}</Link> },
            { key: 'createdAt', header: 'Date', render: (row) => <DateText value={row.createdAt} /> },
            { key: 'total', header: 'Total', className: 'num', render: (row) => <Money amount={row.total} /> },
            { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
          ]}
        />
      </section>
    </div>
  );
}
