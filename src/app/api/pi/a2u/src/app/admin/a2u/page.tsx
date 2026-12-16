import { prisma } from '@/lib/db';
import { requireRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const LABELS: Record<string, string> = {
  ok: 'تم التحويل.',
  unverified: 'باي رجعت الدفع مش متحقق. راجع اللوج.',
  no_config: 'ناقص PI_API_KEY أو PI_WALLET_SEED في إعدادات النشر.',
  no_uid: 'مفيش حساب محدد.',
};

function short(value: string): string {
  return value.length <= 12 ? value : `${value.slice(0, 6)}…${value.slice(-4)}`;
}

/**
 * Testnet A2U payouts. Each button posts one uid to /api/pi/a2u, which signs and
 * sends the Test-Pi from the app wallet. Admin-only, like every other /admin page.
 */
export default async function AdminA2uPage({
  searchParams,
}: {
  searchParams: Promise<{ r?: string }>;
}) {
  await requireRole('admin', '/admin');
  const { r } = await searchParams;

  const pioneers = await prisma.user.findMany({
    where: { piUid: { not: null } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, piUid: true },
  });

  const ready = Boolean(
    (process.env.PI_API_KEY ?? '').trim() && (process.env.PI_WALLET_SEED ?? '').trim(),
  );
  const key = (r ?? '').split(':')[0];
  const message = LABELS[key] ?? (key === 'failed' ? `فشل: ${decodeURIComponent(r!.slice(7))}` : '');

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h2 className="text-sm font-extrabold text-ink-900">تحويلات A2U (Testnet)</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
          كل زر بيبعت Test-Pi من محفظة التطبيق لمحفظة البایونير اللي وافق يشاركها. التحويل مرة
          واحدة لكل محفظة، فمتبعتش لنفس الشخص مرتين.
        </p>
        {!ready && (
          <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">
            ناقص PI_API_KEY أو PI_WALLET_SEED، فالتحويل مش هيشتغل.
          </p>
        )}
        {message && (
          <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-xs font-bold text-ink-900">{message}</p>
        )}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="bg-ink-50/60">
            <tr>
              <th className="th">الاسم</th>
              <th className="th">حساب Pi</th>
              <th className="th">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {pioneers.map((pioneer) => (
              <tr key={pioneer.id}>
                <td className="td text-xs font-bold text-ink-900">{pioneer.name}</td>
                <td className="td font-mono text-[11px] text-ink-500">{short(pioneer.piUid ?? '')}</td>
                <td className="td">
                  {ready ? (
                    <form method="post" action="/api/pi/a2u">
                      <input type="hidden" name="uid" value={pioneer.piUid ?? ''} />
                      <button type="submit" className="btn-primary btn-sm">
                        ابعت باي
                      </button>
                    </form>
                  ) : (
                    <span className="text-[10px] font-bold text-ink-400">—</span>
                  )}
                </td>
              </tr>
            ))}
            {pioneers.length === 0 && (
              <tr>
                <td className="td text-center text-xs text-ink-400" colSpan={3}>
                  مفيش بایونيرز سجلوا دخول بباي لسه.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
                }
