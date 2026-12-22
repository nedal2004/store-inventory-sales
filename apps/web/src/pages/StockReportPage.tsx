import { useEffect, useState } from 'react';
import { apiGet, apiPost, ApiError } from '../services/api';
import { ReorderDraft, StockReport } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import { useToast } from '../components/Toast';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import DataTable from '../components/DataTable';
import Money from '../components/Money';
import DateText from '../components/DateText';

export default function StockReportPage() {
  const { user } = useApp();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'ADMIN';
  const report = useFetch(() => apiGet<StockReport>('/reports/stock'), []);
  const drafts = useFetch(() => apiGet<ReorderDraft[]>('/reports/reorder-drafts'), []);
  const [latest, setLatest] = useState<ReorderDraft | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (drafts.data && drafts.data.length > 0) setLatest(drafts.data[0]);
  }, [drafts.data]);

  async function generateDraft() {
    setCreating(true);
    try {
      const draft = await apiPost<ReorderDraft>('/reports/reorder-draft');
      setLatest(draft);
      showToast('Reorder draft saved');
      drafts.reload();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not create the reorder draft', 'error');
    } finally {
      setCreating(false);
    }
  }

  if (report.loading) return <LoadingState message='Building the stock report…' />;
  if (report.error || !report.data) return <ErrorState message={report.error?.message || 'Could not load the stock report.'} onRetry={report.reload} />;
  const data = report.data;

  return (
    <div className='stack'>
      <div className='kpi-grid'>
        <div className='kpi-card'>
          <span className='kpi-label'>Stock value (cost)</span>
          <strong className='kpi-value'>
            <Money amount={data.stockValueCost} />
          </strong>
          <span className='kpi-hint'>quantity × cost price</span>
        </div>
        <div className='kpi-card'>
          <span className='kpi-label'>Stock value (retail)</span>
          <strong className='kpi-value'>
            <Money amount={data.stockValueRetail} />
          </strong>
          <span className='kpi-hint'>quantity × unit price</span>
        </div>
        <div className='kpi-card'>
          <span className='kpi-label'>Low stock</span>
          <strong className='kpi-value'>{data.lowStockCount}</strong>
        </div>
        <div className='kpi-card'>
          <span className='kpi-label'>Out of stock</span>
          <strong className='kpi-value'>{data.outOfStockCount}</strong>
        </div>
      </div>

      <section className='panel'>
        <div className='panel-head'>
          <h2>Low-stock products</h2>
        </div>
        <DataTable
          rows={data.lowStock}
          rowKey={(row) => row.id}
          emptyMessage='No low-stock products.'
          columns={[
            { key: 'name', header: 'Product' },
            { key: 'sku', header: 'SKU' },
            { key: 'quantity', header: 'Qty', className: 'num' },
            { key: 'minQuantity', header: 'Min', className: 'num' },
            { key: 'supplier', header: 'Supplier', render: (row) => row.supplier?.name || 'Unassigned supplier' },
          ]}
        />
      </section>

      <section className='panel'>
        <div className='panel-head'>
          <h2>Out-of-stock products</h2>
        </div>
        <DataTable
          rows={data.outOfStock}
          rowKey={(row) => row.id}
          emptyMessage='No products are out of stock.'
          columns={[
            { key: 'name', header: 'Product' },
            { key: 'sku', header: 'SKU' },
            { key: 'minQuantity', header: 'Min', className: 'num' },
            { key: 'supplier', header: 'Supplier', render: (row) => row.supplier?.name || 'Unassigned supplier' },
          ]}
        />
      </section>

      <section className='panel'>
        <div className='panel-head'>
          <h2>Best sellers</h2>
        </div>
        <DataTable
          rows={data.bestSellers}
          rowKey={(row) => row.productId}
          emptyMessage='No completed invoices yet.'
          columns={[
            { key: 'productName', header: 'Product' },
            { key: 'quantitySold', header: 'Units sold', className: 'num' },
            { key: 'revenue', header: 'Revenue', className: 'num', render: (row) => <Money amount={row.revenue} /> },
          ]}
        />
      </section>

      <section className='panel'>
        <div className='panel-head'>
          <h2>Reorder draft</h2>
          {isAdmin && (
            <button type='button' className='btn btn-primary' onClick={() => void generateDraft()} disabled={creating}>
              {creating ? 'Generating…' : 'Generate reorder draft'}
            </button>
          )}
        </div>
        <p className='muted'>Suggested quantity = max(0, 2 × minimum quantity − current stock), grouped by supplier.</p>
        {!latest ? (
          <p className='muted'>No reorder draft has been saved yet.</p>
        ) : (
          <div className='stack'>
            <p className='muted'>
              Draft #{latest.id} · saved <DateText value={latest.createdAt} /> · {latest.totalItems ?? latest.items.length} items · suggested total {latest.totalSuggested ?? 0} units
            </p>
            {(latest.groups || []).map((group) => (
              <div key={String(group.supplierId ?? 'unassigned')} className='reorder-group'>
                <h3>{group.supplierName}</h3>
                <DataTable
                  rows={group.items}
                  rowKey={(row) => row.productId}
                  columns={[
                    { key: 'productName', header: 'Product' },
                    { key: 'sku', header: 'SKU' },
                    { key: 'currentQuantity', header: 'Current', className: 'num' },
                    { key: 'minQuantity', header: 'Minimum', className: 'num' },
                    { key: 'suggestedQty', header: 'Suggested order', className: 'num' },
                  ]}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
