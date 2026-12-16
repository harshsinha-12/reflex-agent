'use client';

import { useEffect, useState } from 'react';
import { Segmented } from '@/components/ui/Segmented';
import { store } from '@/lib/store';

type Currency = 'INR' | 'USD';

const CURRENCIES = [
  { value: 'INR', label: '₹ INR' },
  { value: 'USD', label: '$ USD' },
] as const;

/* Placeholder prices. Monthly only. No checkout yet. */
const PRICES: Record<Currency, { free: string; pro: string }> = {
  INR: { free: '₹0', pro: '₹1,599' },
  USD: { free: '$0', pro: '$19' },
};

export function Pricing() {
  const [currency, setCurrency] = useState<Currency>('INR');
  const [flips, setFlips] = useState(0); // a new key replays the flip

  useEffect(() => {
    const saved = store.get('reflex-currency');
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setCurrency(
      saved === 'INR' || saved === 'USD' ? saved : /Kolkata|Calcutta/.test(zone) ? 'INR' : 'USD',
    );
  }, []);

  const choose = (next: Currency) => {
    setCurrency(next);
    setFlips((n) => n + 1);
    store.set('reflex-currency', next);
  };

  const price = (value: string) => (
    <b key={flips} className={flips ? 'flip' : undefined}>
      {value}
    </b>
  );

  return (
    <section className="pricing wrap" id="pricing" aria-labelledby="price-title">
      <div className="sec-head">
        <h2 id="price-title">
          Bring a key,
          <br />
          or don&apos;t.
        </h2>
        <Segmented
          className="currency"
          label="Currency"
          options={CURRENCIES}
          value={currency}
          onChange={choose}
        />
      </div>
      <div className="plans">
        <article className="plan">
          <h3>Free</h3>
          <p className="price">{price(PRICES[currency].free)}</p>
          <p className="pitch">
            Your own API key, billed by your provider. Requests go straight from your Mac to them.
          </p>
          <ul>
            <li>The Mac menu bar app</li>
            <li>Voice and text commands</li>
            <li>Approvals and Stop</li>
            <li>Skills you review before they run</li>
          </ul>
          <button type="button" className="btn ghost" data-access="free">
            Get early access
          </button>
        </article>
        <article className="plan pro">
          <h3>Pro</h3>
          <p className="price">
            {price(PRICES[currency].pro)}
            <span>
              a month
              <br />
              <em>placeholder price</em>
            </span>
          </p>
          <p className="pitch">Models included. No keys to manage.</p>
          <ul>
            <li>Everything in Free</li>
            <li>Managed models</li>
            <li>A usage meter with clear limits</li>
            <li>Invoices, and cancel any time</li>
          </ul>
          <button type="button" className="btn primary" data-access="pro">
            Get early access to Pro
          </button>
        </article>
      </div>
      <p className="fine">
        Prices are placeholders. Final price, tax and usage limits are not set yet.
      </p>
    </section>
  );
}
