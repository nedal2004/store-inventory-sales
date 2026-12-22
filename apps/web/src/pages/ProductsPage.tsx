import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiGet } from '../services/api';
import { Category, Paginated, Product } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import DataTable, { Column } from '../components/DataTable';
import FilterBar from '../components/FilterBar';
import Pagination from '../components/Pagination';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import Money from '../components/Money';
import FormField from '../components/FormField';

function stockBadge(product: Product) {
  if (product.quantity <= 0) return <StatusBadge status='OUT' />;
  if (product.quantity <= product.minQuantity) return <StatusBadge status='LOW' />;
  return <StatusBadge status='IN' />;
}

export default function ProductsPage() {
  const { user, preferences } = useApp();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const categoryId = params.get('categoryId') || '';
  const stockStatus = params.get('stockStatus') || '';
  const sortBy = params.get('sortBy') || 'name';
  const sortDir = params.get('sortDir') || 'asc';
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

  const products = useFetch(
    () =>
      apiGet<Paginated<Product>>('/products', {
        search,
        categoryId,
        stockStatus,
        sortBy,
        sortDir,
        page,
        pageSize: preferences.pageSize,
      }),
    [search, categoryId, stockStatus, sortBy, sortDir, page, preferences.pageSize],
  );
  const categories = useFetch(() => apiGet<Category[]>('/categories'), []);
  const canEdit = user?.role === 'ADMIN';

  const columns: Column<Product>[] = [
    { key: 'sku', header: 'SKU' },
    { key: 'name', header: 'Product', render: (p) => <Link to={`/products/${p.id}`}>{p.name}</Link> },
    { key: 'category', header: 'Category', render: (p) => p.category?.name || '—' },
    { key: 'unitPrice', header: 'Price', className: 'num', render: (p) => <Money amount={p.unitPrice} /> },
    {
      key: 'quantity',
      header: 'Stock',
      className: 'num',
      render: (p) => (
        <span className='stock-cell'>
          {p.quantity} {stockBadge(p)}
        </span>
      ),
    },
    { key: 'isActive', header: 'Status', render: (p) => <StatusBadge status={p.isActive ? 'ACTIVE' : 'INACTIVE'} /> },
  ];
  if (canEdit) {
    columns.push({
      key: 'actions',
      header: '',
      render: (p) => (
        <Link className='btn btn-ghost btn-sm' to={`/products/${p.id}/edit`}>
          Edit
        </Link>
      ),
    });
  }

  return (
    <div className='stack'>
      <div className='page-actions'>
        <span className='muted'>{products.data ? `${products.data.totalItems} products` : ''}</span>
        {canEdit && (
          <div className='action-group'>
            <Link className='btn btn-ghost' to='/import'>
              Import CSV
            </Link>
            <Link className='btn btn-primary' to='/products/new'>
              Add product
            </Link>
          </div>
        )}
      </div>

      <FilterBar>
        <FormField label='Search'>
          <input type='search' placeholder='Name, SKU or description' value={searchInput} onChange={(event) => setSearchInput(event.target.value)} />
        </FormField>
        <FormField label='Category'>
          <select value={categoryId} onChange={(event) => update({ categoryId: event.target.value, page: 1 })}>
            <option value=''>All categories</option>
            {(categories.data || []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label='Stock'>
          <select value={stockStatus} onChange={(event) => update({ stockStatus: event.target.value, page: 1 })}>
            <option value=''>All stock levels</option>
            <option value='in'>In stock</option>
            <option value='low'>Low stock</option>
            <option value='out'>Out of stock</option>
          </select>
        </FormField>
        <FormField label='Sort by'>
          <select value={sortBy} onChange={(event) => update({ sortBy: event.target.value, page: 1 })}>
            <option value='name'>Name</option>
            <option value='sku'>SKU</option>
            <option value='unitPrice'>Price</option>
            <option value='quantity'>Stock quantity</option>
            <option value='createdAt'>Created date</option>
          </select>
        </FormField>
        <FormField label='Order'>
          <select value={sortDir} onChange={(event) => update({ sortDir: event.target.value, page: 1 })}>
            <option value='asc'>Ascending</option>
            <option value='desc'>Descending</option>
          </select>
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

      {products.loading && <LoadingState message='Loading products…' />}
      {products.error && <ErrorState message={products.error.message} onRetry={products.reload} />}
      {!products.loading && !products.error && products.data && products.data.items.length === 0 && (
        <EmptyState title='No products match these filters' message='Try a different search or reset the filters.' />
      )}
      {!products.loading && !products.error && products.data && products.data.items.length > 0 && (
        <>
          <DataTable columns={columns} rows={products.data.items} rowKey={(p) => p.id} />
          <Pagination
            page={products.data.page}
            totalPages={products.data.totalPages}
            totalItems={products.data.totalItems}
            pageSize={products.data.pageSize}
            onPage={(next) => update({ page: next })}
          />
        </>
      )}
    </div>
  );
}
