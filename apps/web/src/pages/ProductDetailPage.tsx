import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiDelete, apiGet, ApiError } from '../services/api';
import { Product } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import { useToast } from '../components/Toast';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import Money from '../components/Money';
import DateText from '../components/DateText';
import ConfirmDialog from '../components/ConfirmDialog';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useApp();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { data: product, loading, error, reload } = useFetch(() => apiGet<Product>(`/products/${id}`), [id]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleRemove() {
    setBusy(true);
    try {
      const result = await apiDelete<{ message: string; deactivated: boolean }>(`/products/${id}`);
      showToast(result.message);
      setConfirmOpen(false);
      if (result.deactivated) reload();
      else navigate('/products');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not remove the product', 'error');
      setConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingState message='Loading product…' />;
  if (error || !product) return <ErrorState message={error?.message || 'Product not found.'} onRetry={reload} />;
  const canEdit = user?.role === 'ADMIN';
  const stockLabel = product.quantity <= 0 ? 'OUT' : product.quantity <= product.minQuantity ? 'LOW' : 'IN';

  return (
    <div className='stack'>
      <div className='page-actions'>
        <Link className='btn btn-ghost' to='/products'>
          Back to products
        </Link>
        {canEdit && (
          <div className='action-group'>
            <Link className='btn btn-primary' to={`/products/${product.id}/edit`}>
              Edit
            </Link>
            {product.isActive && (
              <button type='button' className='btn btn-danger' onClick={() => setConfirmOpen(true)}>
                Deactivate / delete
              </button>
            )}
          </div>
        )}
      </div>

      <section className='panel'>
        <div className='panel-head'>
          <h2>{product.name}</h2>
          <div className='badge-row'>
            <StatusBadge status={stockLabel} text={`${product.quantity} in stock`} />
            <StatusBadge status={product.isActive ? 'ACTIVE' : 'INACTIVE'} />
          </div>
        </div>
        <dl className='detail-grid'>
          <div className='detail-item'>
            <dt className='detail-label'>SKU</dt>
            <dd className='detail-value'>{product.sku}</dd>
          </div>
          <div className='detail-item'>
            <dt className='detail-label'>Category</dt>
            <dd className='detail-value'>{product.category?.name || '—'}</dd>
          </div>
          <div className='detail-item'>
            <dt className='detail-label'>Supplier</dt>
            <dd className='detail-value'>{product.supplier?.name || '—'}</dd>
          </div>
          <div className='detail-item'>
            <dt className='detail-label'>Unit price</dt>
            <dd className='detail-value'>
              <Money amount={product.unitPrice} />
            </dd>
          </div>
          <div className='detail-item'>
            <dt className='detail-label'>Cost price</dt>
            <dd className='detail-value'>
              <Money amount={product.costPrice} />
            </dd>
          </div>
          <div className='detail-item'>
            <dt className='detail-label'>Minimum quantity</dt>
            <dd className='detail-value'>{product.minQuantity}</dd>
          </div>
          <div className='detail-item detail-wide'>
            <dt className='detail-label'>Description</dt>
            <dd className='detail-value'>{product.description || '—'}</dd>
          </div>
        </dl>
      </section>

      <section className='panel'>
        <div className='panel-head'>
          <h2>Recent stock movements</h2>
        </div>
        <DataTable
          rows={product.recentMovements || []}
          rowKey={(row) => row.id}
          emptyMessage='No stock movements recorded yet.'
          columns={[
            { key: 'createdAt', header: 'Date', render: (row) => <DateText value={row.createdAt} /> },
            { key: 'type', header: 'Type', render: (row) => <StatusBadge status={row.type} /> },
            { key: 'quantity', header: 'Change', className: 'num', render: (row) => (row.quantity > 0 ? `+${row.quantity}` : String(row.quantity)) },
            { key: 'note', header: 'Note', render: (row) => row.note || '—' },
          ]}
        />
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title='Deactivate or delete product?'
        message='Products with invoice history are deactivated instead of deleted so invoices stay intact. Products without invoice history are deleted permanently.'
        confirmLabel='Deactivate / delete'
        danger
        busy={busy}
        onConfirm={handleRemove}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
