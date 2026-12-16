const QUESTIONS: [question: string, answer: string][] = [
  [
    'Can I use it today?',
    'Not yet. Reflex is being designed and built, and there is nothing to download.',
  ],
  ['Do I have to talk?', 'No. Voice comes first, and you can type instead.'],
  ['Which Macs will it run on?', 'macOS comes first. The minimum version has not been decided.'],
  [
    'Which models does it use?',
    'Your own key on Free, or managed models on Pro. The providers are still being chosen.',
  ],
  [
    'What leaves my Mac?',
    'Only what a task needs goes to the model. On Free it goes straight from your Mac to your provider and never passes through us. On Pro it goes through our servers, and screen and audio are never stored there.',
  ],
];

export function Questions() {
  return (
    <section className="questions wrap" id="questions" aria-labelledby="q-title">
      <h2 id="q-title">Fair questions.</h2>
      <div>
        {QUESTIONS.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
