import type { ReactNode } from 'react';

export function Rows({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul className="rows" aria-label={label}>
      {children}
    </ul>
  );
}

type Props = { title: ReactNode; detail?: ReactNode; leading?: ReactNode; children?: ReactNode };

/* One line of history, a skill, a permission or a setting. Controls go in children. */
export function Row({ title, detail, leading, children }: Props) {
  return (
    <li className="row">
      {leading}
      <div className="row-main">
        <p className="row-title">{title}</p>
        {detail && <p className="row-detail">{detail}</p>}
      </div>
      {children}
    </li>
  );
}
