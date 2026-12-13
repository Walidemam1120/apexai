import type { Dict } from '@/lib/i18n';

const STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  confirmed: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  delivered: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  active: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  hidden: 'bg-ink-100 text-ink-600 ring-1 ring-ink-200',
};

const LABELS: Record<string, keyof Dict> = {
  pending: 'status_pending',
  confirmed: 'status_confirmed',
  delivered: 'status_delivered',
  cancelled: 'status_cancelled',
  approved: 'approved',
  rejected: 'rejected',
  active: 'approved',
  hidden: 'pending',
};

export default function StatusBadge({ status, t }: { status: string; t: (key: keyof Dict) => string }) {
  const key = LABELS[status];
  return (
    <span className={`badge ${STYLES[status] ?? 'bg-ink-100 text-ink-700'}`}>
      {key ? t(key) : status}
    </span>
  );
}
