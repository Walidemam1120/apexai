import Link from 'next/link';
import type { LegalDoc } from '@/lib/legal';

function Text({ value }: { value: string }) {
  const parts = value.split(/(\[[^\]]+\])/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('[') && part.endsWith(']') ? (
          <span key={index} className="rounded border border-amber-200 bg-amber-50 px-1 font-bold text-amber-800">
            {part}
          </span>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

export default function LegalDocument({
  doc,
  dir,
  lang,
  other,
  home,
}: {
  doc: LegalDoc;
  dir: 'rtl' | 'ltr';
  lang: 'ar' | 'en';
  other: { href: string; label: string };
  home: { href: string; label: string };
}) {
  return (
    <div dir={dir} lang={lang} className="mx-auto max-w-3xl px-4 py-10">
      <div className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-2xl font-black tracking-tight text-ink-900">{doc.title}</h1>
          <Link href={other.href} className="btn-ghost btn-sm">
            {other.label}
          </Link>
        </div>
        <p className="mt-2 text-xs text-ink-400">{doc.updated}</p>

        {doc.sections.map((section) => (
          <section key={section.heading} className="mt-7">
            <h2 className="text-sm font-extrabold text-ink-900">{section.heading}</h2>
            {section.bullets && (
              <ul className="mt-2 list-disc space-y-1.5 ps-5 text-sm leading-7 text-ink-700">
                {section.bullets.map((bullet) => (
                  <li key={bullet}>
                    <Text value={bullet} />
                  </li>
                ))}
              </ul>
            )}
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph} className="mt-2 text-sm leading-7 text-ink-700">
                <Text value={paragraph} />
              </p>
            ))}
          </section>
        ))}
      </div>

      <div className="mt-4 text-center text-xs">
        <Link href={home.href} className="font-bold text-ink-500 hover:text-ink-900">
          {home.label}
        </Link>
      </div>
    </div>
  );
}
