import type { Metadata } from 'next';
import LegalDocument from '@/components/LegalDocument';
import { privacy } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'سياسة الخصوصية — apexai',
  description: 'البيانات اللي بيجمعها apexai، وليه، ومين بيشوفها، وحقوقك في حذفها أو تصديرها.',
};

export default function PrivacyPage() {
  return (
    <LegalDocument
      doc={privacy.ar}
      dir="rtl"
      lang="ar"
      other={{ href: '/privacy/en', label: 'English' }}
      home={{ href: '/', label: 'رجوع للمتجر' }}
    />
  );
}
