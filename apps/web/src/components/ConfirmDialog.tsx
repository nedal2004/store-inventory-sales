export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className='modal-backdrop' role='dialog' aria-modal='true' aria-label={title}>
      <div className='modal'>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className='modal-actions'>
          <button type='button' className='btn btn-ghost' onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </button>
          <button type='button' className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy}>
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
