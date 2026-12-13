import type { Metadata } from 'next';
import LegalDocument from '@/components/LegalDocument';
import { privacy } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Privacy Policy — apexai',
  description: 'What apexai stores, why, who sees it, and how to request deletion or export.',
};

export default function PrivacyPageEn() {
  return (
    <LegalDocument
      doc={privacy.en}
      dir="ltr"
      lang="en"
      other={{ href: '/privacy', label: 'العربية' }}
      home={{ href: '/', label: 'Back to the store' }}
    />
  );
}
