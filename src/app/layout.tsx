import type { Metadata } from 'next';
import './globals.css';
import { getI18n } from '@/lib/i18n';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import HydrationMarker from '@/components/HydrationMarker';
import DemoPriceBanner from '@/components/DemoPriceBanner';
import { isCheckoutHeld } from '@/lib/pi-mode';

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getI18n();
  return lang === 'en'
    ? {
        title: 'apexai — Youth clothing marketplace in Pi',
        description:
          'A youth clothing marketplace with retail and wholesale prices in Pi, independent merchants, and Pi sign-in and payments.',
      }
    : {
        title: 'apexai — سوق الملابس بالجملة والقطاعي',
        description: 'سوق ملابس شبابية بأسعار قطاعي وجملة بـ Pi، وتجار مستقلون، ودخول ودفع بحساب Pi.',
      };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, dir } = await getI18n();
  return (
    <html lang={lang} dir={dir}>
      <body className="min-h-screen font-sans">
        <HydrationMarker />
        <div className="flex min-h-screen flex-col">
          <Header />
          {isCheckoutHeld() && <DemoPriceBanner />}
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
