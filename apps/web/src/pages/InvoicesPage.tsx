import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiGet } from '../services/api';
import { Invoice, Paginated } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import DataTable from '../components/DataTable';
import FilterBar from '../components/FilterBar';
import Pagination from '../components/Pagination';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import Money from '../components/Money';
import DateText from '../components/DateText';
import FormField from '../components/FormField';

export default function InvoicesPage() {
  const { preferences } = useApp();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const status = params.get('status') || '';
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const page = Number(params.get('page') || '1') || 1;
  const [searchInput, setSearchInput] = useState(search);

  function update(patch: Record<string, string | number | undefined>) {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => {
      if (value === undefined || value === '' || value === null) next.delete(key);
      else next.set(key, String(value));
    });
    setParams(next, { replace: true });
  }

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput !== search) update({ search: searchInput, page: 1 });
    }, 450);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const { data, loading, error, reload } = useFetch(
    () => apiGet<Paginated<Invoice>>('/invoices', { search, status, from, to, page, pageSize: preferences.pageSize }),
    [search, status, from, to, page, preferences.pageSize],
  );

  return (
    <div className='stack'>
      <FilterBar>
        <FormField label='Search'>
          <input type='search' placeholder='Invoice number or customer' value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
        </FormField>
        <FormField label='Status'>
          <select value={status} onChange={(event) => update({ status: event.target.value, page: 1 })}>
            <option value=''>All statuses</option>
            <option value='COMPLETED'>Completed</option>
            <option value='CANCELLED'>Cancelled</option>
          </select>
        </FormField>
        <FormField label='From date'>
          <input type='date' value={from} onChange={(event) => update({ from: event.target.value, page: 1 })} />
        </FormField>
        <FormField label='To date'>
          <input type='date' value={to} onChange={(event) => update({ to: event.target.value, page: 1 })} />
        </FormField>
        <button
          type='button'
          className='btn btn-ghost filter-reset'
          onClick={() => {
            setSearchInput('');
            setParams(new URLSearchParams(), { replace: true });
          }}
        >
          Reset
        </button>
      </FilterBar>

      {loading && <LoadingState message='Loading invoices…' />}
      {error && <ErrorState message={error.message} onRetry={reload} />}
      {!loading && !error && data && data.items.length === 0 && (
        <EmptyState title='No invoices match these filters' message='Try another search, status or date range.' />
      )}
      {!loading && !error && data && data.items.length > 0 && (
        <>
          <DataTable
            rows={data.items}
            rowKey={(row) => row.id}
            columns={[
              { key: 'invoiceNumber', header: 'Invoice', render: (row) => <Link to={`/invoices/${row.id}`}>{row.invoiceNumber}</Link> },
              { key: 'createdAt', header: 'Date', render: (row) => <DateText value={row.createdAt} /> },
              { key: 'customer', header: 'Customer', render: (row) => row.customer?.name || 'Walk-in customer' },
              { key: 'cashier', header: 'Cashier', render: (row) => row.user?.name || '—' },
              { key: 'total', header: 'Total', className: 'num', render: (row) => <Money amount={row.total} /> },
              { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
            ]}
          />
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalItems={data.totalItems}
            pageSize={data.pageSize}
            onPage={(next) => update({ page: next })}
          />
        </>
      )}
    </div>
  );
}
