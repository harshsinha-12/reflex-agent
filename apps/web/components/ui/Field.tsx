import { useId, type ComponentProps } from 'react';

type Props = ComponentProps<'input'> & { label: string; error?: string };

/* The error line stays in the page so screen readers hear it when it appears. */
export function Field({ label, error, id, ...input }: Props) {
  const generated = useId();
  const inputId = id ?? generated;
  const errorId = `${inputId}-error`;
  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      <input
        {...input}
        id={inputId}
        aria-describedby={errorId}
        aria-invalid={error ? true : undefined}
      />
      <p className="err" id={errorId} role="alert" hidden={!error}>
        {error}
      </p>
    </div>
  );
}
