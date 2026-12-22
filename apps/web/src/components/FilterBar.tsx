import { FormEvent, ReactNode } from 'react';

export default function FilterBar({ children, onSubmit }: { children: ReactNode; onSubmit?: () => void }) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (onSubmit) onSubmit();
  };
  return (
    <form className='filter-bar' onSubmit={handleSubmit}>
      {children}
    </form>
  );
}
