'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Field } from '@/components/ui/Field';

/* Opens from any [data-access] button. Nothing is sent or saved yet. */
export function AccessDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [pro, setPro] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const open = (e: MouseEvent) => {
      const trigger = (e.target as Element).closest<HTMLElement>('[data-access]');
      if (!trigger) return;
      setPro(trigger.dataset.access === 'pro');
      setInvalid(false);
      setDone(false);
      form.current?.reset();
      dialog.current?.showModal();
    };
    document.addEventListener('click', open);
    return () => document.removeEventListener('click', open);
  }, []);

  const close = () => dialog.current?.close();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.current!.value.trim());
    setInvalid(!ok);
    if (ok) setDone(true);
    else email.current!.focus();
  };

  return (
    <dialog
      ref={dialog}
      id="access"
      aria-labelledby="access-title"
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <button type="button" className="x" aria-label="Close" onClick={close}>
        &times;
      </button>
      <form ref={form} id="accessForm" noValidate hidden={done} onSubmit={submit}>
        <h2 id="access-title">{pro ? 'Get early access to Pro' : 'Get early access'}</h2>
        <p id="accessNote">
          {pro
            ? 'One email when Pro opens. No card needed now.'
            : 'One email when there is something to download.'}
        </p>
        <Field
          ref={email}
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={invalid ? "That doesn't look like an email address. Check for a typo." : undefined}
        />
        <button type="submit" className="btn primary">
          Join the list
        </button>
      </form>
      <div id="accessDone" hidden={!done}>
        <h2>You&apos;re on the list.</h2>
        <p>This is a prototype, so nothing was sent or saved.</p>
        <button type="button" className="btn ghost" onClick={close}>
          Close
        </button>
      </div>
    </dialog>
  );
}
