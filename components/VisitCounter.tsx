'use client';

import { useEffect } from 'react';

// One anonymous visit count for the whole site, readable from a plain GET at any
// time. It is deliberately approximate: one count per browser session, and a
// blocked or offline request is simply missed. It carries no identifiers.
const COUNTER_URL = 'https://abacus.jasoncameron.dev/hit/naukriq-me/visits';

export default function VisitCounter() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem('nq_visit_counted')) return;
      sessionStorage.setItem('nq_visit_counted', '1');
      // no-cors: the counter sends no CORS headers, so the request is fire-and-forget
      fetch(COUNTER_URL, { mode: 'no-cors', keepalive: true, cache: 'no-store' }).catch(() => {});
    } catch {
      /* private mode or storage disabled: skip counting, never break the page */
    }
  }, []);
  return null;
}
