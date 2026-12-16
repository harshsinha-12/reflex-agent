import { useId, type ReactNode, type Ref } from 'react';
import { Button } from './Button';

type Props = {
  question?: string;
  changes?: string[];
  onAnswer: (yes: boolean) => void;
  /* Say what the button does when it is more than a yes, such as Send. */
  confirmLabel?: string;
  children?: ReactNode;
  hidden?: boolean;
  ref?: Ref<HTMLDivElement>;
  /* Ids are unique by default. Pass a prefix to get fixed ones. */
  idPrefix?: string;
};

/* Shown before anything changes. It is answered by click or key press, never by voice. */
export function Approval({
  question,
  changes,
  onAnswer,
  hidden,
  ref,
  idPrefix,
  confirmLabel = 'Approve',
  children,
}: Props) {
  const generated = useId();
  const id = (name: string) => `${idPrefix ?? generated}${name}`;
  return (
    <div className="approve" id={id('approve')} ref={ref} hidden={hidden}>
      <p id={id('approveText')}>{question}</p>
      <ul id={id('approveList')} hidden={!changes?.length}>
        {changes?.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {children}
      <div>
        <Button size="small" id={id('approveYes')} onClick={() => onAnswer(true)}>
          {confirmLabel}
        </Button>
        <Button size="small" variant="ghost" id={id('approveNo')} onClick={() => onAnswer(false)}>
          Not now
        </Button>
      </div>
    </div>
  );
}
