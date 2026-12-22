import { FormEvent, useState } from 'react';
import { apiDelete, apiGet, apiPatch, apiPost, ApiError } from '../services/api';
import { Category } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import { useToast } from '../components/Toast';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import DataTable from '../components/DataTable';
import FormField from '../components/FormField';
import ConfirmDialog from '../components/ConfirmDialog';

export default function CategoriesPage() {
  const { user } = useApp();
  const { showToast } = useToast();
  const canEdit = user?.role === 'ADMIN';
  const { data, loading, error, reload } = useFetch(() => apiGet<Category[]>('/categories'), []);
  const [editing, setEditing] = useState<Category | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setName('');
    setDescription('');
    setFormError(null);
    setShowForm(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setName(category.name);
    setDescription(category.description || '');
    setFormError(null);
    setShowForm(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setFormError('Name must be at least 2 characters');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      if (editing) await apiPatch(`/categories/${editing.id}`, { name: name.trim(), description: description.trim() || undefined });
      else await apiPost('/categories', { name: name.trim(), description: description.trim() || undefined });
      showToast(editing ? 'Category updated' : 'Category created');
      setShowForm(false);
      reload();
    } catch (err) {
      if (err instanceof ApiError) setFormError(err.fields?.name || err.message);
      else setFormError('Could not save the category');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiDelete(`/categories/${deleteTarget.id}`);
      showToast('Category deleted');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not delete the category', 'error');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='stack'>
      <div className='page-actions'>
        <span className='muted'>{data ? `${data.length} categories` : ''}</span>
        {canEdit && (
          <button type='button' className='btn btn-primary' onClick={openCreate}>
            Add category
          </button>
        )}
      </div>

      {showForm && (
        <section className='panel'>
          <div className='panel-head'>
            <h2>{editing ? 'Edit category' : 'New category'}</h2>
          </div>
          {formError && (
            <div className='alert alert-error' role='alert'>
              {formError}
            </div>
          )}
          <form onSubmit={save} className='inline-form'>
            <FormField label='Name' htmlFor='categoryName' required>
              <input id='categoryName' value={name} onChange={(event) => setName(event.target.value)} />
            </FormField>
            <FormField label='Description' htmlFor='categoryDescription'>
              <input id='categoryDescription' value={description} onChange={(event) => setDescription(event.target.value)} />
            </FormField>
            <div className='form-actions'>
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
            { key: 'description', header: 'Description', render: (row) => row.description || '—' },
            ...(canEdit
              ? [
                  {
                    key: 'actions',
                    header: '',
                    render: (row: Category) => (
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
        title='Delete category?'
        message={`Delete "${deleteTarget?.name || ''}"? Categories that still have products cannot be deleted.`}
        confirmLabel='Delete'
        danger
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
