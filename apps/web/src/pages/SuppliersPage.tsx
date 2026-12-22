import { FormEvent, useState } from 'react';
import { apiDelete, apiGet, apiPatch, apiPost, ApiError } from '../services/api';
import { Supplier } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import { useToast } from '../components/Toast';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import DataTable from '../components/DataTable';
import FormField from '../components/FormField';
import ConfirmDialog from '../components/ConfirmDialog';

interface SupplierForm {
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}

const EMPTY: SupplierForm = { name: '', contactName: '', phone: '', email: '', address: '', notes: '' };

export default function SuppliersPage() {
  const { user } = useApp();
  const { showToast } = useToast();
  const canEdit = user?.role === 'ADMIN';
  const { data, loading, error, reload } = useFetch(() => apiGet<Supplier[]>('/suppliers'), []);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<SupplierForm>(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [busy, setBusy] = useState(false);

  function set(key: keyof SupplierForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setFormError(null);
    setShowForm(true);
  }

  function openEdit(supplier: Supplier) {
    setEditing(supplier);
    setForm({
      name: supplier.name,
      contactName: supplier.contactName || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      address: supplier.address || '',
      notes: supplier.notes || '',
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
      contactName: form.contactName.trim() || undefined,
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
      notes: form.notes.trim() || undefined,
    };
    try {
      if (editing) await apiPatch(`/suppliers/${editing.id}`, payload);
      else await apiPost('/suppliers', payload);
      showToast(editing ? 'Supplier updated' : 'Supplier created');
      setShowForm(false);
      reload();
    } catch (err) {
      if (err instanceof ApiError) setFormError(err.fields?.email || err.fields?.name || err.message);
      else setFormError('Could not save the supplier');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiDelete(`/suppliers/${deleteTarget.id}`);
      showToast('Supplier deleted');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not delete the supplier', 'error');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='stack'>
      <div className='page-actions'>
        <span className='muted'>{data ? `${data.length} suppliers` : ''}</span>
        {canEdit && (
          <button type='button' className='btn btn-primary' onClick={openCreate}>
            Add supplier
          </button>
        )}
      </div>

      {showForm && (
        <section className='panel'>
          <div className='panel-head'>
            <h2>{editing ? 'Edit supplier' : 'New supplier'}</h2>
          </div>
          {formError && (
            <div className='alert alert-error' role='alert'>
              {formError}
            </div>
          )}
          <form onSubmit={save} className='form-grid'>
            <FormField label='Name' htmlFor='supplierName' required>
              <input id='supplierName' value={form.name} onChange={(event) => set('name', event.target.value)} />
            </FormField>
            <FormField label='Contact person' htmlFor='supplierContact'>
              <input id='supplierContact' value={form.contactName} onChange={(event) => set('contactName', event.target.value)} />
            </FormField>
            <FormField label='Phone' htmlFor='supplierPhone'>
              <input id='supplierPhone' value={form.phone} onChange={(event) => set('phone', event.target.value)} />
            </FormField>
            <FormField label='Email' htmlFor='supplierEmail'>
              <input id='supplierEmail' type='email' value={form.email} onChange={(event) => set('email', event.target.value)} />
            </FormField>
            <FormField label='Address' htmlFor='supplierAddress'>
              <input id='supplierAddress' value={form.address} onChange={(event) => set('address', event.target.value)} />
            </FormField>
            <FormField label='Notes' htmlFor='supplierNotes'>
              <input id='supplierNotes' value={form.notes} onChange={(event) => set('notes', event.target.value)} />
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

      {loading && <LoadingState />}
      {error && <ErrorState message={error.message} onRetry={reload} />}
      {data && (
        <DataTable
          rows={data}
          rowKey={(row) => row.id}
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'contactName', header: 'Contact', render: (row) => row.contactName || '—' },
            { key: 'phone', header: 'Phone', render: (row) => row.phone || '—' },
            { key: 'email', header: 'Email', render: (row) => row.email || '—' },
            ...(canEdit
              ? [
                  {
                    key: 'actions',
                    header: '',
                    render: (row: Supplier) => (
                      <div className='row-actions'>
                        <button type='button' className='btn btn-ghost btn-sm' onClick={() => openEdit(row)}>
                          Edit
                        </button>
                        <button type='button' className='btn btn-ghost btn-sm' onClick={() => setDeleteTarget(row)}>
                          Delete
                        </button>
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title='Delete supplier?'
        message={`Delete "${deleteTarget?.name || ''}"? Suppliers that are linked to products cannot be deleted.`}
        confirmLabel='Delete'
        danger
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
