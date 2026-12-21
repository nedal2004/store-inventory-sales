import { ReactNode } from 'react';

export default function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`form-field${error ? ' has-error' : ''}`}>
      <label htmlFor={htmlFor}>
        {label}
        {required && <span className='required'> *</span>}
      </label>
      {children}
      {hint && !error && <span className='field-hint'>{hint}</span>}
      {error && <span className='field-error'>{error}</span>}
    </div>
  );
}
