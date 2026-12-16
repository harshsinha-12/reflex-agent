import type { ComponentProps } from 'react';

type Props = ComponentProps<'button'> & {
  variant?: 'primary' | 'accent' | 'ghost';
  size?: 'small';
};

export function Button({ variant = 'primary', size, className, ...props }: Props) {
  return (
    <button
      type="button"
      className={['btn', variant, size, className].filter(Boolean).join(' ')}
      {...props}
    />
  );
}
