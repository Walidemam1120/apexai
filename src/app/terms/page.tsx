import type { Metadata } from 'next';
import LegalDocument from '@/components/LegalDocument';
import { terms } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'شروط الاستخدام — apexai',
  description: 'شروط استخدام سوق apexai: حسابات، تجار مستقلين، أسعار بالجنيه، عمولة 7%، الدفع، والإلغاء.',
};

export default function TermsPage() {
  return (
    <LegalDocument
      doc={terms.ar}
      dir="rtl"
      lang="ar"
      other={{ href: '/terms/en', label: 'English' }}
      home={{ href: '/', label: 'رجوع للمتجر' }}
    />
  );
}
