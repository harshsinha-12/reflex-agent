import type { ReactNode } from 'react';

type Props = { title: string; size?: 'narrow' | 'wide'; children: ReactNode; footer?: ReactNode };

export function Window({ title, size, children, footer }: Props) {
  return (
    <section className="m-window" data-size={size} aria-label={title}>
      <header className="m-titlebar">
        <span aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <b>{title}</b>
      </header>
      <div className="m-body">{children}</div>
      {footer && <footer className="m-foot">{footer}</footer>}
    </section>
  );
}
