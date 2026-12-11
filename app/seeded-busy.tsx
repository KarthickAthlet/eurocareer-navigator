'use client';

import { useEffect } from 'react';

// MergeDelta pilot seeded regression: a long main-thread task after load raises Total Blocking Time.
export default function SeededBusyWork() {
  useEffect(() => {
    const end = performance.now() + 600;
    let value = 0;
    while (performance.now() < end) value += Math.sqrt(value + 1);
    document.documentElement.dataset.seeded = String(value > 0);
  }, []);
  return null;
}
