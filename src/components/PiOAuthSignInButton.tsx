/**
 * "Sign in with Pi" over the OAuth implicit flow, next to the Pi SDK button.
 * It is a plain link to our own start route, which sets the CSRF state cookie
 * and forwards to accounts.pinet.com. No JavaScript and no client secret.
 */
export default function PiOAuthSignInButton({ next, label }: { next?: string; label: string }) {
  const href = next ? `/api/pi/oauth/start?next=${encodeURIComponent(next)}` : '/api/pi/oauth/start';
  return (
    <a href={href} className="btn-ghost block w-full text-center">
      {label}
    </a>
  );
}
