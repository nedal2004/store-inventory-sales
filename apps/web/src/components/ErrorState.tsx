export default function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className='state-card state-error' role='alert'>
      <h3>{title}</h3>
      <p>{message}</p>
      {onRetry && (
        <button className='btn btn-primary' onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
