export default function DateText({ value, withTime = true }: { value?: string | Date | null; withTime?: boolean }) {
  if (!value) return <span>—</span>;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return <span>—</span>;
  const text = withTime
    ? date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : date.toLocaleDateString(undefined, { dateStyle: 'medium' });
  return <span>{text}</span>;
}
