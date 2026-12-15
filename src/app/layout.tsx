import type { Metadata } from 'next';
import './globals.css';
import { getI18n } from '@/lib/i18n';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import HydrationMarker from '@/components/HydrationMarker';
import DemoPriceBanner from '@/components/DemoPriceBanner';
import { isCheckoutHeld, isPiOnly } from '@/lib/pi-mode';

export const metadata: Metadata = {
  title: 'apexai — سوق الملابس بالجملة والقطاعي',
  description: 'ماركت بليس للملابس: أسعار قطاعي وجملة، طلبات مقسمة على التجار، وعمولة على كل طلب.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, dir } = await getI18n();
  return (
    <html lang={lang} dir={dir}>
      <body className="min-h-screen font-sans">
        <HydrationMarker />
        <div className="flex min-h-screen flex-col">
          <Header />
          {(isCheckoutHeld() || isPiOnly()) && <DemoPriceBanner />}
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
