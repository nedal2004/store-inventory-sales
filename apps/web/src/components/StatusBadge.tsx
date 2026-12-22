const TONES: Record<string, { label: string; tone: string }> = {
  COMPLETED: { label: 'Completed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
  ACTIVE: { label: 'Active', tone: 'success' },
  INACTIVE: { label: 'Inactive', tone: 'neutral' },
  LOW: { label: 'Low stock', tone: 'warning' },
  OUT: { label: 'Out of stock', tone: 'danger' },
  IN: { label: 'In stock', tone: 'success' },
  ADMIN: { label: 'Admin', tone: 'info' },
  CASHIER: { label: 'Cashier', tone: 'neutral' },
  ACCOUNTANT: { label: 'Accountant', tone: 'info' },
  VALID: { label: 'Valid', tone: 'success' },
  DUPLICATE: { label: 'Duplicate', tone: 'warning' },
  ERROR: { label: 'Error', tone: 'danger' },
  CREATE: { label: 'New', tone: 'success' },
  SKIP: { label: 'Skip', tone: 'warning' },
  SALE: { label: 'Sale', tone: 'info' },
  CANCEL: { label: 'Cancel', tone: 'warning' },
  ADJUSTMENT: { label: 'Adjustment', tone: 'neutral' },
  IMPORT: { label: 'Import', tone: 'info' },
};

export default function StatusBadge({ status, text }: { status: string; text?: string }) {
  const entry = TONES[status.toUpperCase()] || { label: status, tone: 'neutral' };
  return <span className={`badge badge-${entry.tone}`}>{text || entry.label}</span>;
}
