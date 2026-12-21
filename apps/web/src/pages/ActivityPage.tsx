import { useState } from 'react';
import { apiGet } from '../services/api';
import { ActivityEntry, Paginated } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import DataTable from '../components/DataTable';
import FilterBar from '../components/FilterBar';
import Pagination from '../components/Pagination';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import DateText from '../components/DateText';

export default function ActivityPage() {
  const { preferences } = useApp();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const { data, loading, error, reload } = useFetch(
    () => apiGet<Paginated<ActivityEntry>>('/activity', { search, action, from, to, page, pageSize: preferences.pageSize }),
    [search, action, from, to, page, preferences.pageSize],
  );

  function applySearch() {
    setSearch(searchInput.trim());
    setPage(1);
  }

  return (
    <div className='stack'>
      <FilterBar onSubmit={applySearch}>
        <FormField label='Search activity'>
          <input type='search' placeholder='User, action or description' value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
        </FormField>
        <FormField label='Action'>
          <select
            value={action}
            onChange={(event) => {
              setAction(event.target.value);
              setPage(1);
            }}
          >
            <option value=''>All actions</option>
            <option value='LOGIN'>Login</option>
            <option value='INVOICE_CREATED'>Invoice created</option>
            <option value='INVOICE_CANCELLED'>Invoice cancelled</option>
            <option value='INVOICE_EMAILED'>Invoice emailed</option>
            <option value='PRODUCT_CREATED'>Product created</option>
            <option value='PRODUCT_UPDATED'>Product updated</option>
            <option value='PRODUCT_IMPORT'>Product import</option>
            <option value='STOCK_ADJUSTED'>Stock adjusted</option>
            <option value='REORDER_DRAFT_CREATED'>Reorder draft</option>
          </select>
        </FormField>
        <FormField label='From date'>
          <input type='date' value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} />
        </FormField>
        <FormField label='To date'>
          <input type='date' value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} />
        </FormField>
        <button type='submit' className='btn btn-primary filter-reset'>
          Apply
        </button>
      </FilterBar>

      {loading && <LoadingState />}
      {error && <ErrorState message={error.message} onRetry={reload} />}
      {data && (
        <>
          <DataTable
            rows={data.items}
            rowKey={(row) => row.id}
            emptyMessage='No activity matches these filters.'
            columns={[
              { key: 'createdAt', header: 'When', render: (row) => <DateText value={row.createdAt} /> },
              { key: 'userName', header: 'User', render: (row) => <span>{row.userName} {row.role ? <StatusBadge status={row.role} /> : null}</span> },
              { key: 'action', header: 'Action' },
              { key: 'description', header: 'Description' },
            ]}
          />
          <Pagination page={data.page} totalPages={data.totalPages} totalItems={data.totalItems} pageSize={data.pageSize} onPage={setPage} />
        </>
      )}
    </div>
  );
}
