'use client';

import { useEffect } from 'react';

/**
 * Marks the document as hydrated once React has taken over.
 * Used by the end-to-end script to wait for interactivity before clicking.
 */
export default function HydrationMarker() {
  useEffect(() => {
    document.documentElement.dataset.hydrated = '1';
  }, []);
  return null;
}
