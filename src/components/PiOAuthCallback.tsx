'use client';

import { useEffect, useRef, useState } from 'react';

type Labels = { working: string; error: string; cancelled: string; back: string };

/**
 * Lands the browser back from accounts.pinet.com. The implicit flow puts the
 * bearer token in the URL fragment, which the server never sees, so this page
 * reads it, clears it from the address bar, and hands it to the server route
 * that verifies it and creates the session.
 */
export default function PiOAuthCallback({ labels }: { labels: Labels }) {
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    const error = params.get('error');
    const accessToken = params.get('access_token') ?? '';
    const state = params.get('state') ?? '';

    if (error) {
      setFailed(true);
      setMessage(error === 'access_denied' || error === 'cancelled' ? labels.cancelled : labels.error);
      return;
    }
    if (!accessToken || !state) {
      setFailed(true);
      setMessage(labels.error);
      return;
    }

    void (async () => {
      try {
        const response = await fetch('/api/pi/oauth/callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accessToken, state }),
        });
        const data = (await response.json().catch(() => ({}))) as { redirect?: string };
        if (!response.ok || typeof data.redirect !== 'string' || !data.redirect) throw new Error('pi_oauth_failed');
        window.location.assign(data.redirect);
      } catch {
        setFailed(true);
        setMessage(labels.error);
      }
    })();
  }, [labels]);

  return (
    <div className="mt-4 space-y-3">
      {!failed && <p className="text-xs font-bold text-ink-500">{labels.working}</p>}
      {failed && (
        <>
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">{message}</p>
          <a href="/login" className="btn-ghost block w-full text-center">
            {labels.back}
          </a>
        </>
      )}
    </div>
  );
}
