export type Step = {
  id: number;
  title: string;
  detail: string;
  state: 'next' | 'now' | 'done' | 'halted';
};

/* The visible plan. A stopped step is struck through, never silently dropped. */
export function Steps({ steps, id }: { steps: Step[]; id?: string }) {
  return (
    <ol className="steps" id={id}>
      {steps.map((step) => (
        <li key={step.id} className={step.state}>
          <span>
            {step.title}
            <small>{step.detail}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}
