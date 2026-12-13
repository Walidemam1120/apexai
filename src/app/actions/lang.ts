'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { LANG_COOKIE } from '@/lib/i18n';
import { APP_COOKIE_OPTIONS } from '@/lib/cookies';

export async function setLang(formData: FormData) {
  const lang = formData.get('lang') === 'en' ? 'en' : 'ar';
  const store = await cookies();
  store.set(LANG_COOKIE, lang, { ...APP_COOKIE_OPTIONS, path: '/', maxAge: 60 * 60 * 24 * 365 });
  const back = String(formData.get('next') || '/');
  redirect(back);
}
