import { FormEvent, useEffect, useMemo, useState } from 'react';
import { apiGet, apiPost, ApiError } from '../services/api';
import { Customer, Invoice, Paginated, Product } from '../types';
import { useFetch } from '../hooks/useFetch';
import { calculateTotals } from '../utils/money';
import { useToast } from '../components/Toast';
import FormField from '../components/FormField';

interface CartLine {
  productId: number;
  name: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  stock: number;
}

export default function NewSalePage() {
  const { showToast } = useToast();
  const customers = useFetch(() => apiGet<Paginated<Customer>>('/customers', { pageSize: 100 }), []);
  const [customerList, setCustomerList] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickEmail, setQuickEmail] = useState('');
  const [quickError, setQuickError] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [discountPercent, setDiscountPercent] = useState('0');
  const [taxRate, setTaxRate] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (customers.data) setCustomerList(customers.data.items);
  }, [customers.data]);

  useEffect(() => {
    const query = productSearch.trim();
    if (!query) {
      setResults([]);
      return;
    }
    setSearching(true);
    const timer = window.setTimeout(() => {
      apiGet<Paginated<Product>>('/products', { search: query, stockStatus: 'in', pageSize: 8 })
        .then((res) => setResults(res.items))
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [productSearch]);

  function addProduct(product: Product) {
    setError(null);
    if (product.quantity <= 0) return;
    setCart((prev) => {
      const existing = prev.find((line) => line.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.quantity) return prev;
        return prev.map((line) =>
          line.productId === product.id ? { ...line, quantity: line.quantity + 1, stock: product.quantity } : line,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          unitPrice: Number(product.unitPrice),
          quantity: 1,
          stock: product.quantity,
        },
      ];
    });
    setProductSearch('');
    setResults([]);
  }

  function setQty(productId: number, value: number) {
    setCart((prev) =>
      prev.map((line) =>
        line.productId === productId
          ? { ...line, quantity: Math.max(1, Math.min(line.stock, Math.floor(value) || 1)) }
          : line,
      ),
    );
  }

  function removeLine(productId: number) {
    setCart((prev) => prev.filter((line) => line.productId !== productId));
  }

  const discount = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const tax = Math.min(100, Math.max(0, Number(taxRate) || 0));
  const totals = useMemo(
    () => calculateTotals(cart.map((line) => ({ quantity: line.quantity, unitPrice: line.unitPrice })), discount, tax),
    [cart, discount, tax],
  );

  async function saveQuickCustomer(event: FormEvent) {
    event.preventDefault();
    setQuickError(null);
    if (quickName.trim().length < 2) {
      setQuickError('Customer name is required');
      return;
    }
    try {
      const created = await apiPost<Customer>('/customers', {
        name: quickName.trim(),
        phone: quickPhone.trim() || undefined,
        email: quickEmail.trim() || undefined,
      });
      setCustomerList((prev) => [created, ...prev]);
      setCustomerId(String(created.id));
      setQuickOpen(false);
      setQuickName('');
      setQuickPhone('');
      setQuickEmail('');
      showToast('Customer added and selected');
    } catch (err) {
      setQuickError(err instanceof ApiError ? err.message : 'Could not add the customer');
    }
  }

  async function submitSale() {
    setError(null);
    if (cart.length === 0) {
      setError('Add at least one product to the sale.');
      return;
    }
    setSubmitting(true);
    try {
      const invoice = await apiPost<Invoice>('/invoices', {
        customerId: customerId ? Number(customerId) : undefined,
        items: cart.map((line) => ({ productId: line.productId, quantity: line.quantity })),
        discountPercent: discount,
        taxRate: tax,
        paymentMethod,
        notes: notes.trim() || undefined,
      });
      showToast(`Invoice ${invoice.invoiceNumber} created`);
      window.location.assign(`/invoices/${invoice.id}`);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError('Could not complete the sale.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className='stack'>
      {error && (
        <div className='alert alert-error' role='alert'>
          {error}
        </div>
      )}

      <div className='sale-grid'>
        <div className='stack'>
          <section className='panel'>
            <div className='panel-head'>
              <h2>Customer</h2>
              <button type='button' className='btn btn-ghost btn-sm' onClick={() => setQuickOpen((value) => !value)}>
                {quickOpen ? 'Close quick add' : 'Quick add customer'}
              </button>
            </div>
            <FormField label='Choose a customer' htmlFor='saleCustomer' hint='Leave empty for a walk-in customer.'>
              <select id='saleCustomer' value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
                <option value=''>Walk-in customer</option>
                {customerList.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.phone ? ` — ${customer.phone}` : ''}
                  </option>
                ))}
              </select>
            </FormField>
            {quickOpen && (
              <form onSubmit={saveQuickCustomer} className='quick-add'>
                {quickError && (
                  <div className='alert alert-error' role='alert'>
                    {quickError}
                  </div>
                )}
                <FormField label='Name' htmlFor='quickName' required>
                  <input id='quickName' value={quickName} onChange={(event) => setQuickName(event.target.value)} />
                </FormField>
                <FormField label='Phone' htmlFor='quickPhone'>
                  <input id='quickPhone' value={quickPhone} onChange={(event) => setQuickPhone(event.target.value)} />
                </FormField>
                <FormField label='Email' htmlFor='quickEmail'>
                  <input id='quickEmail' type='email' value={quickEmail} onChange={(event) => setQuickEmail(event.target.value)} />
                </FormField>
                <button type='submit' className='btn btn-primary btn-sm'>
                  Save customer
                </button>
              </form>
            )}
          </section>

          <section className='panel'>
            <div className='panel-head'>
              <h2>Add products</h2>
            </div>
            <FormField label='Search products' htmlFor='saleProductSearch'>
              <input
                id='saleProductSearch'
                type='search'
                placeholder='Type a product name or SKU'
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
              />
            </FormField>
            {searching && <p className='muted'>Searching…</p>}
            {results.length > 0 && (
              <ul className='search-results'>
                {results.map((product) => (
                  <li key={product.id}>
                    <button type='button' className='search-result' onClick={() => addProduct(product)}>
                      <span>
                        <strong>{product.name}</strong>
                        <span className='muted'> · {product.sku}</span>
                      </span>
                      <span>
                        ${Number(product.unitPrice).toFixed(2)} · {product.quantity} in stock
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {productSearch.trim() && !searching && results.length === 0 && <p className='muted'>No in-stock products match this search.</p>}
          </section>

          <section className='panel'>
            <div className='panel-head'>
              <h2>Sale items</h2>
            </div>
            {cart.length === 0 ? (
              <p className='muted'>No items yet. Search for a product above to add it.</p>
            ) : (
              <div className='table-wrap'>
                <table className='data-table cart-table'>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th className='num'>Price</th>
                      <th className='num'>Qty</th>
                      <th className='num'>Line total</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map((line, index) => (
                      <tr key={line.productId}>
                        <td>
                          {line.name}
                          <div className='muted'>{line.sku} · stock {line.stock}</div>
                        </td>
                        <td className='num'>${line.unitPrice.toFixed(2)}</td>
                        <td className='num'>
                          <input
                            type='number'
                            min='1'
                            max={line.stock}
                            value={line.quantity}
                            onChange={(event) => setQty(line.productId, Number(event.target.value))}
                            className='qty-input'
                            aria-label={`Quantity for ${line.name}`}
                          />
                        </td>
                        <td className='num'>${totals.lines[index].lineTotal.toFixed(2)}</td>
                        <td>
                          <button type='button' className='btn btn-ghost btn-sm' onClick={() => removeLine(line.productId)}>
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <section className='panel totals-panel'>
          <div className='panel-head'>
            <h2>Totals</h2>
          </div>
          <div className='form-grid form-grid-single'>
            <FormField label='Discount %' htmlFor='saleDiscount'>
              <input id='saleDiscount' type='number' min='0' max='100' step='0.01' value={discountPercent} onChange={(event) => setDiscountPercent(event.target.value)} />
            </FormField>
            <FormField label='Tax %' htmlFor='saleTax'>
              <input id='saleTax' type='number' min='0' max='100' step='0.01' value={taxRate} onChange={(event) => setTaxRate(event.target.value)} />
            </FormField>
            <FormField label='Payment method' htmlFor='salePayment'>
              <select id='salePayment' value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                <option value='CASH'>Cash</option>
                <option value='CARD'>Card</option>
                <option value='TRANSFER'>Transfer</option>
              </select>
            </FormField>
            <FormField label='Notes' htmlFor='saleNotes'>
              <input id='saleNotes' value={notes} onChange={(event) => setNotes(event.target.value)} />
            </FormField>
          </div>
          <div className='totals-rows'>
            <div className='totals-row'>
              <span>Subtotal</span>
              <span>${totals.subtotal.toFixed(2)}</span>
            </div>
            <div className='totals-row'>
              <span>Discount ({discount}%)</span>
              <span>-${totals.discountAmount.toFixed(2)}</span>
            </div>
            <div className='totals-row'>
              <span>Tax ({tax}%)</span>
              <span>${totals.taxAmount.toFixed(2)}</span>
            </div>
            <div className='totals-row totals-row-total'>
              <span>Total</span>
              <span>${totals.total.toFixed(2)}</span>
            </div>
          </div>
          <button type='button' className='btn btn-primary btn-block' onClick={() => void submitSale()} disabled={submitting || cart.length === 0}>
            {submitting ? 'Completing sale…' : 'Complete sale'}
          </button>
          <p className='muted'>The server recalculates every total and checks stock in one transaction.</p>
        </section>
      </div>
    </div>
  );
}
