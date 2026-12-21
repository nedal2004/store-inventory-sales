import { FormEvent, useState } from 'react';
import { apiGet, apiPatch, apiPost, ApiError } from '../services/api';
import { Role, User } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../components/Toast';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import DataTable from '../components/DataTable';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import DateText from '../components/DateText';

interface UserForm {
  name: string;
  email: string;
  password: string;
  role: Role;
  isActive: boolean;
}

const EMPTY: UserForm = { name: '', email: '', password: '', role: 'CASHIER', isActive: true };

export default function UsersPage() {
  const { showToast } = useToast();
  const { data, loading, error, reload } = useFetch(() => apiGet<User[]>('/users'), []);
  const [editing, setEditing] = useState<User | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<UserForm>(EMPTY);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setFormError(null);
    setShowForm(true);
  }

  function openEdit(user: User) {
    setEditing(user);
    setForm({ name: user.name, email: user.email, password: '', role: user.role, isActive: user.isActive });
    setFormError(null);
    setShowForm(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (form.name.trim().length < 2) {
      setFormError('Name must be at least 2 characters');
      return;
    }
    if (!form.email.trim().includes('@')) {
      setFormError('Enter a valid email address');
      return;
    }
    if (!editing && form.password.length < 6) {
      setFormError('Password must be at least 6 characters');
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        await apiPatch(`/users/${editing.id}`, {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          isActive: form.isActive,
          password: form.password ? form.password : undefined,
        });
        showToast('User updated');
      } else {
        await apiPost('/users', {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          isActive: form.isActive,
        });
        showToast('User created');
      }
      setShowForm(false);
      reload();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.fields?.email || err.fields?.password || err.message : 'Could not save the user');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='stack'>
      <div className='page-actions'>
        <span className='muted'>{data ? `${data.length} users` : ''}</span>
        <button type='button' className='btn btn-primary' onClick={openCreate}>
          Add user
        </button>
      </div>

      {showForm && (
        <section className='panel'>
          <div className='panel-head'>
            <h2>{editing ? `Edit ${editing.name}` : 'New user'}</h2>
          </div>
          {formError && (
            <div className='alert alert-error' role='alert'>
              {formError}
            </div>
          )}
          <form onSubmit={save} className='form-grid' noValidate>
            <FormField label='Name' htmlFor='userName' required>
              <input id='userName' value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
            </FormField>
            <FormField label='Email' htmlFor='userEmail' required>
              <input id='userEmail' type='email' value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} />
            </FormField>
            <FormField label={editing ? 'New password (optional)' : 'Password'} htmlFor='userPassword' required={!editing}>
              <input id='userPassword' type='password' value={form.password} onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))} autoComplete='new-password' />
            </FormField>
            <FormField label='Role' htmlFor='userRole'>
              <select id='userRole' value={form.role} onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value as Role }))}>
                <option value='ADMIN'>Admin</option>
                <option value='CASHIER'>Cashier</option>
                <option value='ACCOUNTANT'>Accountant</option>
              </select>
            </FormField>
            <div className='form-field checkbox-field'>
              <label htmlFor='userActive'>
                <input id='userActive' type='checkbox' checked={form.isActive} onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))} /> Active account
              </label>
            </div>
            <div className='form-actions form-field-wide'>
              <button type='submit' className='btn btn-primary' disabled={busy}>
                {busy ? 'Saving…' : 'Save user'}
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
            { key: 'email', header: 'Email' },
            { key: 'role', header: 'Role', render: (row) => <StatusBadge status={row.role} /> },
            { key: 'isActive', header: 'Status', render: (row) => <StatusBadge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} /> },
            { key: 'createdAt', header: 'Created', render: (row) => <DateText value={row.createdAt} withTime={false} /> },
            {
              key: 'actions',
              header: '',
              render: (row) => (
                <button type='button' className='btn btn-ghost btn-sm' onClick={() => openEdit(row)}>
                  Edit
                </button>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
