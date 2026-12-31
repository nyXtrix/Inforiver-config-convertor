import type { ReactNode } from 'react';

interface FieldProps {
  inputId: string;
  label: string;
  hint?: string;
  error?: string;
  isRequired?: boolean;
  children: ReactNode;
}

export function Field({ inputId, label, hint, error, isRequired = false, children }: FieldProps) {
  return (
    <div className="grid gap-0.5">
      <label htmlFor={inputId} className="py-0.5">
        {label}
        {isRequired && <span className="pl-1 text-error" aria-hidden>*</span>}
      </label>
      {children}
      {error && <p id={`${inputId}-error`} className="text-xs text-error">{error}</p>}
      {hint && <p id={`${inputId}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
