import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiGet, apiPatch, apiPost, ApiError } from '../services/api';
import { Category, Product, Supplier } from '../types';
import { useFetch } from '../hooks/useFetch';
import FormField from '../components/FormField';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import { useToast } from '../components/Toast';

interface FormState {
  sku: string;
  name: string;
  description: string;
  categoryId: string;
  supplierId: string;
  unitPrice: string;
  costPrice: string;
  quantity: string;
  minQuantity: string;
  isActive: boolean;
}

const EMPTY: FormState = {
  sku: '',
  name: '',
  description: '',
  categoryId: '',
  supplierId: '',
  unitPrice: '',
  costPrice: '0',
  quantity: '0',
  minQuantity: '5',
  isActive: true,
};

export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const categories = useFetch(() => apiGet<Category[]>('/categories'), []);
  const suppliers = useFetch(() => apiGet<Supplier[]>('/suppliers'), []);
  const existing = useFetch(
    () => (isEdit ? apiGet<Product>(`/products/${id}`) : Promise.resolve(null as unknown as Product)),
    [id],
  );

  useEffect(() => {
    if (isEdit && existing.data) {
      const product = existing.data;
      setForm({
        sku: product.sku,
        name: product.name,
        description: product.description || '',
        categoryId: product.categoryId ? String(product.categoryId) : '',
        supplierId: product.supplierId ? String(product.supplierId) : '',
        unitPrice: String(product.unitPrice),
        costPrice: String(product.costPrice ?? 0),
        quantity: String(product.quantity),
        minQuantity: String(product.minQuantity),
        isActive: product.isActive,
      });
    }
  }, [isEdit, existing.data]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!form.sku.trim()) next.sku = 'SKU is required';
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters';
    const price = Number(form.unitPrice);
    if (form.unitPrice === '' || !Number.isFinite(price) || price < 0) next.unitPrice = 'Enter a valid price of 0 or more';
    const cost = Number(form.costPrice);
    if (form.costPrice !== '' && (!Number.isFinite(cost) || cost < 0)) next.costPrice = 'Enter a valid cost of 0 or more';
    const quantity = Number(form.quantity);
    if (!Number.isInteger(quantity) || quantity < 0) next.quantity = 'Quantity must be a whole number of 0 or more';
    const min = Number(form.minQuantity);
    if (!Number.isInteger(min) || min < 0) next.minQuantity = 'Minimum quantity must be a whole number of 0 or more';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBanner(null);
    if (!validate()) return;
    setSaving(true);
    const payload = {
      sku: form.sku.trim(),
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      supplierId: form.supplierId ? Number(form.supplierId) : null,
      unitPrice: Number(form.unitPrice),
      costPrice: Number(form.costPrice || 0),
      quantity: Number(form.quantity),
      minQuantity: Number(form.minQuantity),
      isActive: form.isActive,
    };
    try {
      if (isEdit) {
        await apiPatch<Product>(`/products/${id}`, payload);
        showToast('Product updated');
        navigate(`/products/${id}`);
      } else {
        const created = await apiPost<Product>('/products', payload);
        showToast('Product created');
        navigate(`/products/${created.id}`);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setBanner(err.message);
        if (err.fields) setErrors(err.fields);
      } else {
        setBanner('Could not save the product.');
      }
    } finally {
      setSaving(false);
    }
  }

  if (isEdit && existing.loading) return <LoadingState message='Loading product…' />;
  if (isEdit && existing.error) return <ErrorState message={existing.error.message} onRetry={existing.reload} />;

  return (
    <div className='stack'>
      <div className='page-actions'>
        <Link className='btn btn-ghost' to={isEdit ? `/products/${id}` : '/products'}>
          Back
        </Link>
      </div>
      <section className='panel'>
        <div className='panel-head'>
          <h2>{isEdit ? 'Edit product' : 'New product'}</h2>
        </div>
        {banner && (
          <div className='alert alert-error' role='alert'>
            {banner}
          </div>
        )}
        <form onSubmit={handleSubmit} className='form-grid' noValidate>
          <FormField label='SKU' htmlFor='sku' error={errors.sku} required>
            <input id='sku' value={form.sku} onChange={(event) => set('sku', event.target.value)} placeholder='e.g. CH-USB-C20' />
          </FormField>
          <FormField label='Name' htmlFor='name' error={errors.name} required>
            <input id='name' value={form.name} onChange={(event) => set('name', event.target.value)} />
          </FormField>
          <FormField label='Category' htmlFor='categoryId' error={errors.categoryId}>
            <select id='categoryId' value={form.categoryId} onChange={(event) => set('categoryId', event.target.value)}>
              <option value=''>No category</option>
              {(categories.data || []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label='Supplier' htmlFor='supplierId' error={errors.supplierId}>
            <select id='supplierId' value={form.supplierId} onChange={(event) => set('supplierId', event.target.value)}>
              <option value=''>No supplier</option>
              {(suppliers.data || []).map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label='Unit price (USD)' htmlFor='unitPrice' error={errors.unitPrice} required>
            <input id='unitPrice' type='number' step='0.01' min='0' value={form.unitPrice} onChange={(event) => set('unitPrice', event.target.value)} />
          </FormField>
          <FormField label='Cost price (USD)' htmlFor='costPrice' error={errors.costPrice}>
            <input id='costPrice' type='number' step='0.01' min='0' value={form.costPrice} onChange={(event) => set('costPrice', event.target.value)} />
          </FormField>
          <FormField label='Quantity in stock' htmlFor='quantity' error={errors.quantity} hint={isEdit ? 'Stock changes are recorded as adjustments.' : undefined} required>
            <input id='quantity' type='number' step='1' min='0' value={form.quantity} onChange={(event) => set('quantity', event.target.value)} />
          </FormField>
          <FormField label='Minimum quantity' htmlFor='minQuantity' error={errors.minQuantity} hint='Low-stock alerts trigger at or below this number.' required>
            <input id='minQuantity' type='number' step='1' min='0' value={form.minQuantity} onChange={(event) => set('minQuantity', event.target.value)} />
          </FormField>
          <div className='form-field form-field-wide'>
            <FormField label='Description' htmlFor='description' error={errors.description}>
              <textarea id='description' rows={3} value={form.description} onChange={(event) => set('description', event.target.value)} />
            </FormField>
          </div>
          {isEdit && (
            <div className='form-field checkbox-field'>
              <label htmlFor='isActive'>
                <input id='isActive' type='checkbox' checked={form.isActive} onChange={(event) => set('isActive', event.target.checked)} /> Active (visible and sellable)
              </label>
            </div>
          )}
          <div className='form-actions form-field-wide'>
            <button type='submit' className='btn btn-primary' disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create product'}
            </button>
            <Link className='btn btn-ghost' to={isEdit ? `/products/${id}` : '/products'}>
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
