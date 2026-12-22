import { useApp } from '../context/AppContext';

export default function Money({ amount, className }: { amount: number | null | undefined; className?: string }) {
  const { preferences, exchangeRate } = useApp();
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return <span className={className}>—</span>;
  const numeric = Number(amount);
  const base = `$${numeric.toFixed(2)}`;

  if (preferences.displayCurrency === 'second' && exchangeRate) {
    const converted = (numeric * exchangeRate.rate).toFixed(2);
    const rateInfo = `1 ${exchangeRate.base} = ${exchangeRate.rate.toFixed(4)} ${exchangeRate.quote}`;
    return (
      <span className={className} title={`${rateInfo} · fetched ${new Date(exchangeRate.fetchedAt).toLocaleString()}`}>
        {base}
        <span className='money-second'> ≈ {exchangeRate.quote} {converted}</span>
        {exchangeRate.stale && <span className='money-stale'> (cached rate)</span>}
      </span>
    );
  }
  return <span className={className}>{base}</span>;
}
