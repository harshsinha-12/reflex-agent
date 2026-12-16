import type { Ref } from 'react';
import { Button } from './Button';

type Props = {
  question?: string;
  changes?: string[];
  onAnswer: (yes: boolean) => void;
  hidden?: boolean;
  ref?: Ref<HTMLDivElement>;
};

/* Shown before anything changes. It is answered by click or key press, never by voice. */
export function Approval({ question, changes, onAnswer, hidden, ref }: Props) {
  return (
    <div className="approve" id="approve" ref={ref} hidden={hidden}>
      <p id="approveText">{question}</p>
      <ul id="approveList" hidden={!changes?.length}>
        {changes?.map((line) => <li key={line}>{line}</li>)}
      </ul>
      <div>
        <Button size="small" id="approveYes" onClick={() => onAnswer(true)}>Approve</Button>
        <Button size="small" variant="ghost" id="approveNo" onClick={() => onAnswer(false)}>Not now</Button>
      </div>
    </div>
  );
}
