import type { Metadata } from 'next';
import LegalDocument from '@/components/LegalDocument';
import { terms } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Terms of Service — apexai',
  description: 'apexai marketplace terms: accounts, independent sellers, EGP prices, 7% commission, payment, cancellation.',
};

export default function TermsPageEn() {
  return (
    <LegalDocument
      doc={terms.en}
      dir="ltr"
      lang="en"
      other={{ href: '/terms', label: 'العربية' }}
      home={{ href: '/', label: 'Back to the store' }}
    />
  );
}
