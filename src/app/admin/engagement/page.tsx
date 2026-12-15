import { prisma } from '@/lib/db';
import { getI18n } from '@/lib/i18n';
import { requireRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Who has signed in with Pi, for the store owner.
 *
 * Access is the admin area's: this page sits under /admin, whose layout calls
 * requireRole('admin'), and the role comes from PI_ADMIN_UIDS on every Pi
 * sign-in. There is no token in the URL and nothing to share.
 *
 * Reads only. One query, no writes, no payment code touched.
 */
const TARGET = 5;

function fmt(date: Date | null, lang: 'ar' | 'en'): string {
  if (!date) return '—';
  const d = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Cairo',
  }).format(date);
  return d;
}

export default async function AdminEngagementPage() {
  // The layout also guards this page, but a layout and a page render in
  // parallel: without this line the page can stream its data before the
  // layout's redirect is applied.
  await requireRole('admin', '/admin');
  const { lang, t } = await getI18n();

  const pioneers = await prisma.user.findMany({
    where: { piUid: { not: null } },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      name: true,
      createdAt: true,
      sessions: { select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
      orders: { select: { createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
      _count: { select: { orders: true } },
    },
  });

  const rows = pioneers.map((u) => {
    const lastSession = u.sessions[0]?.createdAt ?? null;
    const lastOrder = u.orders[0]?.createdAt ?? null;
    const lastActivity =
      lastSession && lastOrder ? (lastSession > lastOrder ? lastSession : lastOrder) : (lastSession ?? lastOrder);
    return {
      id: u.id,
      name: u.name,
      first: u.createdAt,
      last: lastActivity,
      orders: u._count.orders,
    };
  });

  const count = rows.length;
  const reached = Math.min(count, TARGET);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-4">
          <div className="text-[11px] font-bold text-ink-400">{t('engagement_count')}</div>
          <div className="mt-1 text-3xl font-black text-ink-900">{count}</div>
          <div className="mt-1 text-[11px] text-ink-400">
            {reached}/{TARGET}
          </div>
          <div className="mt-2 flex gap-1.5">
            {Array.from({ length: TARGET }).map((_, i) => (
              <span
                key={i}
                className={`h-2 flex-1 rounded-full ${i < reached ? 'bg-signal-600' : 'bg-ink-100'}`}
              />
            ))}
          </div>
        </div>
        <div className="card p-4 sm:col-span-2">
          <div className="text-[11px] font-bold text-ink-400">{t('engagement_target')}</div>
          <p className="mt-2 text-xs leading-6 text-ink-500">{t('engagement_note')}</p>
        </div>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-right text-xs">
          <thead className="bg-ink-50 text-[11px] text-ink-500">
            <tr>
              <th className="px-3 py-2 font-bold">{t('engagement_username')}</th>
              <th className="px-3 py-2 font-bold">{t('engagement_first_seen')}</th>
              <th className="px-3 py-2 font-bold">{t('engagement_last_seen')}</th>
              <th className="px-3 py-2 font-bold">{t('engagement_orders')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td className="px-3 py-6 text-center text-ink-400" colSpan={4}>
                  {t('engagement_none')}
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-ink-100">
                <td className="px-3 py-2 font-bold text-ink-900">{row.name}</td>
                <td className="px-3 py-2 text-ink-600">{fmt(row.first, lang)}</td>
                <td className="px-3 py-2 text-ink-600">{fmt(row.last, lang)}</td>
                <td className="px-3 py-2 text-ink-600">{row.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
