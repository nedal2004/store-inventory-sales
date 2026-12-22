import { ChangeEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiDownload, apiPost, ApiError } from '../services/api';
import { ImportPreview, ImportResult } from '../types';
import { useToast } from '../components/Toast';
import LoadingState from '../components/LoadingState';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import FormField from '../components/FormField';

export default function ImportPage() {
  const { showToast } = useToast();
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [strategy, setStrategy] = useState<'skip' | 'update'>('skip');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function downloadTemplate() {
    try {
      const blob = await apiDownload('/products/import/template');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'product-import-template.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast('Could not download the template', 'error');
    }
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setCsv(await file.text());
    setPreview(null);
    setResult(null);
    setError(null);
  }

  async function runPreview() {
    setError(null);
    setResult(null);
    if (!csv.trim()) {
      setError('Paste CSV content or choose a CSV file first.');
      return;
    }
    setBusy(true);
    try {
      setPreview(await apiPost<ImportPreview>('/products/import/preview', { csv }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not preview the CSV');
    } finally {
      setBusy(false);
    }
  }

  async function runConfirm() {
    setError(null);
    setBusy(true);
    try {
      const res = await apiPost<ImportResult>('/products/import/confirm', {
        csv,
        duplicateStrategy: strategy,
        fileName: fileName || undefined,
      });
      setResult(res);
      setPreview(null);
      showToast(`Import finished: ${res.created} created, ${res.updated} updated, ${res.skipped} skipped`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  }

  function startOver() {
    setCsv('');
    setFileName('');
    setPreview(null);
    setResult(null);
    setError(null);
  }

  return (
    <div className='stack'>
      <div className='page-actions'>
        <Link className='btn btn-ghost' to='/products'>
          Back to products
        </Link>
        <button type='button' className='btn btn-ghost' onClick={() => void downloadTemplate()}>
          Download CSV template
        </button>
      </div>

      {error && (
        <div className='alert alert-error' role='alert'>
          {error}
        </div>
      )}

      {result ? (
        <section className='panel'>
          <div className='panel-head'>
            <h2>Import result</h2>
          </div>
          <div className='kpi-grid'>
            <div className='kpi-card'>
              <span className='kpi-label'>Rows read</span>
              <strong className='kpi-value'>{result.totalRows}</strong>
            </div>
            <div className='kpi-card'>
              <span className='kpi-label'>Created</span>
              <strong className='kpi-value'>{result.created}</strong>
            </div>
            <div className='kpi-card'>
              <span className='kpi-label'>Updated</span>
              <strong className='kpi-value'>{result.updated}</strong>
            </div>
            <div className='kpi-card'>
              <span className='kpi-label'>Skipped</span>
              <strong className='kpi-value'>{result.skipped}</strong>
            </div>
            <div className='kpi-card'>
              <span className='kpi-label'>Errors</span>
              <strong className='kpi-value'>{result.errors.length}</strong>
            </div>
          </div>
          {result.errors.length > 0 && (
            <DataTable
              rows={result.errors}
              rowKey={(row) => row.rowNumber}
              columns={[
                { key: 'rowNumber', header: 'Row', className: 'num' },
                { key: 'sku', header: 'SKU', render: (row) => row.sku || '—' },
                { key: 'message', header: 'Problem' },
              ]}
            />
          )}
          <div className='form-actions'>
            <Link className='btn btn-primary' to='/products'>
              View products
            </Link>
            <button type='button' className='btn btn-ghost' onClick={startOver}>
              Import another file
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className='panel'>
            <div className='panel-head'>
              <h2>1. Upload or paste CSV</h2>
            </div>
            <p className='muted'>Columns: sku, name, category, supplier, unitPrice, costPrice, quantity, minQuantity, description. Categories and suppliers are created automatically when missing.</p>
            <FormField label='CSV file' htmlFor='csvFile'>
              <input id='csvFile' type='file' accept='.csv,text/csv' onChange={(event) => void handleFile(event)} />
            </FormField>
            <FormField label='Or paste CSV content' htmlFor='csvText'>
              <textarea id='csvText' rows={7} value={csv} onChange={(event) => setCsv(event.target.value)} placeholder='sku,name,category,supplier,unitPrice,costPrice,quantity,minQuantity,description' />
            </FormField>
            {fileName && <p className='muted'>Selected file: {fileName}</p>}
            <div className='form-actions'>
              <button type='button' className='btn btn-primary' onClick={() => void runPreview()} disabled={busy}>
                {busy ? 'Working…' : 'Preview import'}
              </button>
            </div>
          </section>

          {busy && !preview && <LoadingState message='Parsing CSV…' />}

          {preview && (
            <section className='panel'>
              <div className='panel-head'>
                <h2>2. Review rows</h2>
              </div>
              <div className='kpi-grid'>
                <div className='kpi-card'>
                  <span className='kpi-label'>Rows</span>
                  <strong className='kpi-value'>{preview.summary.total}</strong>
                </div>
                <div className='kpi-card'>
                  <span className='kpi-label'>New products</span>
                  <strong className='kpi-value'>{preview.summary.newProducts}</strong>
                </div>
                <div className='kpi-card'>
                  <span className='kpi-label'>Duplicates</span>
                  <strong className='kpi-value'>{preview.summary.duplicates}</strong>
                </div>
                <div className='kpi-card'>
                  <span className='kpi-label'>Errors</span>
                  <strong className='kpi-value'>{preview.summary.errors}</strong>
                </div>
              </div>
              <DataTable
                rows={preview.rows}
                rowKey={(row) => row.rowNumber}
                columns={[
                  { key: 'rowNumber', header: 'Row', className: 'num' },
                  { key: 'sku', header: 'SKU' },
                  { key: 'name', header: 'Name' },
                  { key: 'unitPrice', header: 'Price', className: 'num', render: (row) => (row.unitPrice === null ? '—' : `$${Number(row.unitPrice).toFixed(2)}`) },
                  { key: 'quantity', header: 'Qty', className: 'num', render: (row) => (row.quantity === null ? '—' : row.quantity) },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (row) => (
                      <span>
                        {row.valid ? (
                          <StatusBadge status={row.isDuplicate ? 'DUPLICATE' : 'VALID'} />
                        ) : (
                          <StatusBadge status='ERROR' />
                        )}
                        {row.duplicateInFile && <span className='muted'> (repeated in file)</span>}
                      </span>
                    ),
                  },
                  { key: 'errors', header: 'Details', render: (row) => (row.errors.length > 0 ? row.errors.join('; ') : '—') },
                ]}
              />
              <fieldset className='radio-group'>
                <legend>Duplicate SKUs:</legend>
                <label>
                  <input type='radio' name='strategy' checked={strategy === 'skip'} onChange={() => setStrategy('skip')} /> Skip duplicates (keep existing products)
                </label>
                <label>
                  <input type='radio' name='strategy' checked={strategy === 'update'} onChange={() => setStrategy('update')} /> Update existing products from the CSV
                </label>
              </fieldset>
              <div className='form-actions'>
                <button type='button' className='btn btn-primary' onClick={() => void runConfirm()} disabled={busy || preview.summary.total === 0}>
                  {busy ? 'Importing…' : 'Confirm import'}
                </button>
                <button type='button' className='btn btn-ghost' onClick={() => setPreview(null)} disabled={busy}>
                  Back
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
