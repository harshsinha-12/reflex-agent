import type { ReactNode } from 'react';

type Props = {
  tone?: 'info' | 'warn' | 'error';
  title: string;
  children?: ReactNode;
  action?: ReactNode;
};

export function Notice({ tone = 'info', title, children, action }: Props) {
  return (
    <div className="notice" data-tone={tone} role={tone === 'error' ? 'alert' : undefined}>
      <div>
        <p className="notice-title">{title}</p>
        {children && <p>{children}</p>}
      </div>
      {action}
    </div>
  );
}
