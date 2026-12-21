export default function LoadingState({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className='state-card state-loading' role='status'>
      <span className='spinner' aria-hidden='true' />
      <p>{message}</p>
    </div>
  );
}
