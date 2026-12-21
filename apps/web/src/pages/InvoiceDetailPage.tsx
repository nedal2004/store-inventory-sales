import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiGet, apiPost, ApiError } from '../services/api';
import { Invoice } from '../types';
import { useFetch } from '../hooks/useFetch';
import { useApp } from '../context/AppContext';
import { useToast } from '../components/Toast';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import StatusBadge from '../components/StatusBadge';
import Money from '../components/Money';
import DateText from '../components/DateText';
import ConfirmDialog from '../components/ConfirmDialog';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const { user } = useApp();
  const { showToast } = useToast();
  const { data: invoice, loading, error, reload } = useFetch(() => apiGet<Invoice>(`/invoices/${id}`), [id]);
  const [emailTo, setEmailTo] = useState('');
  const [emailReady, setEmailReady] = useState(false);
  const [sending, setSending] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (invoice && !emailReady) {
      setEmailTo(invoice.customer?.email || '');
      setEmailReady(true);
    }
  }, [invoice, emailReady]);

  async function sendEmail() {
    if (!emailTo.trim()) {
      showToast('Enter an email address first', 'error');
      return;
    }
    setSending(true);
    try {
      const res = await apiPost<{ sent: boolean; to: string; simulated: boolean }>(`/invoices/${id}/send-email`, { to: emailTo.trim() });
      showToast(res.simulated ? `Email simulated to ${res.to} (SMTP not configured; see API log)` : `Invoice emailed to ${res.to}`);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not send the email', 'error');
    } finally {
      setSending(false);
    }
  }

  async function cancelInvoice() {
    setCancelling(true);
    try {
      await apiPost(`/invoices/${id}/cancel`);
      showToast('Invoice cancelled and stock restored');
      setCancelOpen(false);
      reload();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not cancel the invoice', 'error');
    } finally {
      setCancelling(false);
    }
  }

  if (loading) return <LoadingState message='Loading invoice…' />;
  if (error || !invoice) return <ErrorState message={error?.message || 'Invoice not found.'} onRetry={reload} />;

  const canSell = user?.role === 'ADMIN' || user?.role === 'CASHIER';
  const canCancel = user?.role === 'ADMIN';
  const items = invoice.items || [];

  return (
    <div className='stack'>
      <div className='page-actions no-print'>
        <Link className='btn btn-ghost' to='/invoices'>
          Back to invoices
        </Link>
        <div className='action-group'>
          <button type='button' className='btn btn-ghost' onClick={() => window.print()}>
            Print
          </button>
          {canCancel && invoice.status === 'COMPLETED' && (
            <button type='button' className='btn btn-danger' onClick={() => setCancelOpen(true)}>
              Cancel invoice
            </button>
          )}
        </div>
      </div>

      <section className='panel invoice-sheet'>
        <div className='invoice-header'>
          <div>
            <h2>Invoice {invoice.invoiceNumber}</h2>
            <p className='muted'>
              <DateText value={invoice.createdAt} />
            </p>
          </div>
          <StatusBadge status={invoice.status} />
        </div>

        <dl className='detail-grid'>
          <div className='detail-item'>
            <dt className='detail-label'>Customer</dt>
            <dd className='detail-value'>{invoice.customer?.name || 'Walk-in customer'}</dd>
          </div>
          <div className='detail-item'>
            <dt className='detail-label'>Cashier</dt>
            <dd className='detail-value'>{invoice.user?.name || '—'}</dd>
          </div>
          <div className='detail-item'>
            <dt className='detail-label'>Payment method</dt>
            <dd className='detail-value'>{invoice.paymentMethod || 'CASH'}</dd>
          </div>
          <div className='detail-item'>
            <dt className='detail-label'>Notes</dt>
            <dd className='detail-value'>{invoice.notes || '—'}</dd>
          </div>
        </dl>

        <div className='table-wrap'>
          <table className='data-table'>
            <thead>
              <tr>
                <th>Product</th>
                <th className='num'>Qty</th>
                <th className='num'>Unit price</th>
                <th className='num'>Line total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.productName}</td>
                  <td className='num'>{item.quantity}</td>
                  <td className='num'>${Number(item.unitPrice).toFixed(2)}</td>
                  <td className='num'>${Number(item.lineTotal).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className='totals-rows invoice-totals'>
          <div className='totals-row'>
            <span>Subtotal</span>
            <span>${Number(invoice.subtotal).toFixed(2)}</span>
          </div>
          <div className='totals-row'>
            <span>Discount ({invoice.discountPercent}%)</span>
            <span>-${Number(invoice.discountAmount).toFixed(2)}</span>
          </div>
          <div className='totals-row'>
            <span>Tax ({invoice.taxRate}%)</span>
            <span>${Number(invoice.taxAmount).toFixed(2)}</span>
          </div>
          <div className='totals-row totals-row-total'>
            <span>Total</span>
            <span>${Number(invoice.total).toFixed(2)}</span>
          </div>
        </div>

        {invoice.exchangeRate ? (
          <div className='second-currency'>
            <span>
              Second currency ({invoice.secondCurrency}):{' '}
              <strong>
                {invoice.secondCurrency} {(Number(invoice.total) * Number(invoice.exchangeRate)).toFixed(2)}
              </strong>
            </span>
            <span className='muted'>
              Rate {Number(invoice.exchangeRate).toFixed(4)} saved <DateText value={invoice.exchangeRateFetchedAt} />
              {invoice.exchangeRateStale ? ' (cached fallback rate)' : ''}
            </span>
          </div>
        ) : null}

        {invoice.status === 'CANCELLED' && (
          <div className='alert alert-info'>
            Cancelled on <DateText value={invoice.cancelledAt} />. Stock was returned to inventory.
          </div>
        )}
      </section>

      {canSell && invoice.status !== 'CANCELLED' && (
        <section className='panel no-print'>
          <div className='panel-head'>
            <h2>Email this invoice</h2>
          </div>
          <div className='inline-row'>
            <input type='email' placeholder='customer@example.com' value={emailTo} onChange={(event) => setEmailTo(event.target.value)} aria-label='Invoice email address' />
            <button type='button' className='btn btn-primary' onClick={() => void sendEmail()} disabled={sending}>
              {sending ? 'Sending…' : 'Send email'}
            </button>
          </div>
          <p className='muted'>If SMTP is not configured, the email is simulated and the message is logged by the API.</p>
        </section>
      )}

      <ConfirmDialog
        open={cancelOpen}
        title='Cancel this invoice?'
        message='The invoice stays in the history as cancelled, its items are returned to stock and stock movements are logged.'
        confirmLabel='Cancel invoice'
        danger
        busy={cancelling}
        onConfirm={() => void cancelInvoice()}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
