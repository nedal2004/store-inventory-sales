import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiDelete, apiGet, apiPatch, apiPost, ApiError } from '../services/api';
import { Customer, Paginated } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import { useToast } from '../components/Toast';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import FilterBar from '../components/FilterBar';
import FormField from '../components/FormField';
import ConfirmDialog from '../components/ConfirmDialog';

interface CustomerForm {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}

const EMPTY: CustomerForm = { name: '', phone: '', email: '', address: '', notes: '' };

export default function CustomersPage() {
  const { user, preferences } = useApp();
  const { showToast } = useToast();
  const canEdit = user?.role === 'ADMIN' || user?.role === 'CASHIER';
  const canDelete = user?.role === 'ADMIN';
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CustomerForm>(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, loading, error, reload } = useFetch(
    () => apiGet<Paginated<Customer>>('/customers', { search, page, pageSize: preferences.pageSize }),
    [search, page, preferences.pageSize],
  );

  function set(key: keyof CustomerForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setFormError(null);
    setShowForm(true);
  }

  function openEdit(customer: Customer) {
    setEditing(customer);
    setForm({
      name: customer.name,
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
      notes: customer.notes || '',
    });
    setFormError(null);
    setShowForm(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (form.name.trim().length < 2) {
      setFormError('Name must be at least 2 characters');
      return;
    }
    setBusy(true);
    setFormError(null);
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
      notes: form.notes.trim() || undefined,
    };
    try {
      if (editing) await apiPatch(`/customers/${editing.id}`, payload);
      else await apiPost('/customers', payload);
      showToast(editing ? 'Customer updated' : 'Customer created');
      setShowForm(false);
      reload();
    } catch (err) {
      if (err instanceof ApiError) setFormError(err.fields?.email || err.fields?.name || err.message);
      else setFormError('Could not save the customer');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiDelete(`/customers/${deleteTarget.id}`);
      showToast('Customer deleted');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not delete the customer', 'error');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='stack'>
      <div className='page-actions'>
        <span className='muted'>{data ? `${data.totalItems} customers` : ''}</span>
        {canEdit && (
          <button type='button' className='btn btn-primary' onClick={openCreate}>
            Add customer
          </button>
        )}
      </div>

      {showForm && (
        <section className='panel'>
          <div className='panel-head'>
            <h2>{editing ? 'Edit customer' : 'New customer'}</h2>
          </div>
          {formError && (
            <div className='alert alert-error' role='alert'>
              {formError}
            </div>
          )}
          <form onSubmit={save} className='form-grid'>
            <FormField label='Name' htmlFor='customerName' required>
              <input id='customerName' value={form.name} onChange={(event) => set('name', event.target.value)} />
            </FormField>
            <FormField label='Phone' htmlFor='customerPhone'>
              <input id='customerPhone' value={form.phone} onChange={(event) => set('phone', event.target.value)} />
            </FormField>
            <FormField label='Email' htmlFor='customerEmail'>
              <input id='customerEmail' type='email' value={form.email} onChange={(event) => set('email', event.target.value)} />
            </FormField>
            <FormField label='Address' htmlFor='customerAddress'>
              <input id='customerAddress' value={form.address} onChange={(event) => set('address', event.target.value)} />
            </FormField>
            <FormField label='Notes' htmlFor='customerNotes'>
              <input id='customerNotes' value={form.notes} onChange={(event) => set('notes', event.target.value)} />
            </FormField>
            <div className='form-actions form-field-wide'>
              <button type='submit' className='btn btn-primary' disabled={busy}>
                {busy ? 'Saving…' : 'Save'}
              </button>
              <button type='button' className='btn btn-ghost' onClick={() => setShowForm(false)} disabled={busy}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <FilterBar>
        <FormField label='Search customers'>
          <input type='search' placeholder='Name, phone or email' value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
        </FormField>
      </FilterBar>

      {loading && <LoadingState />}
      {error && <ErrorState message={error.message} onRetry={reload} />}
      {data && (
        <>
          <DataTable
            rows={data.items}
            rowKey={(row) => row.id}
            emptyMessage='No customers found.'
            columns={[
              { key: 'name', header: 'Name', render: (row) => <Link to={`/customers/${row.id}`}>{row.name}</Link> },
              { key: 'phone', header: 'Phone', render: (row) => row.phone || '—' },
              { key: 'email', header: 'Email', render: (row) => row.email || '—' },
              { key: 'address', header: 'Address', render: (row) => row.address || '—' },
              ...(canEdit || canDelete
                ? [
                    {
                      key: 'actions',
                      header: '',
                      render: (row: Customer) => (
                        <div className='row-actions'>
                          {canEdit && (
                            <button type='button' className='btn btn-ghost btn-sm' onClick={() => openEdit(row)}>
                              Edit
                            </button>
                          )}
                          {canDelete && (
                            <button type='button' className='btn btn-ghost btn-sm' onClick={() => setDeleteTarget(row)}>
                              Delete
                            </button>
                          )}
                        </div>
                      ),
                    },
                  ]
                : []),
            ]}
          />
          <Pagination page={data.page} totalPages={data.totalPages} totalItems={data.totalItems} pageSize={data.pageSize} onPage={setPage} />
        </>
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title='Delete customer?'
        message={`Delete "${deleteTarget?.name || ''}"? Customers with invoices cannot be deleted.`}
        confirmLabel='Delete'
        danger
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
