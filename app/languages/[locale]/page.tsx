import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { approvedTranslations, translations } from '../../../lib/languages';
import { absolute } from '../../../lib/site.mjs';
export const dynamic = 'force-dynamic';
const approved = cache(approvedTranslations);
type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = translations.find((x) => x.locale === locale);
  if (!t) notFound();
  const live = await approved(),
    current = live.find((x) => x.locale === locale);
  const languages = current
    ? Object.fromEntries(
        live
          .filter(
            (x) => x.checklist.sourceGuide === current.checklist.sourceGuide,
          )
          .map((x) => [x.locale, absolute('/languages/' + x.locale)]),
      )
    : undefined;
  return {
    title: t.title,
    description: t.intro,
    robots: { index: !!current, follow: true },
    alternates: { canonical: '/languages/' + locale, languages },
  };
}
export default async function Page({ params }: Props) {
  const { locale } = await params;
  const t = translations.find((x) => x.locale === locale);
  if (!t) notFound();
  const live = await approved(),
    current = live.find((x) => x.locale === locale);
  return (
    <>
      <article lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <p>{t.notice}</p>
        <h2>{t.checklist.title}</h2>
        <ol>
          {t.checklist.checks.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ol>
      </article>
      <p>
        {current
          ? 'Reviewed checklist · ' +
            current.credit +
            ' · ' +
            current.date.slice(0, 10)
          : 'Translated educational draft awaiting native and technical review.'}{' '}
        <Link href={'/guides/' + t.checklist.sourceGuide}>
          English source guide
        </Link>
      </p>
      <nav aria-label="Other reviewed languages">
        {current &&
          live
            .filter(
              (x) =>
                x.locale !== locale &&
                x.checklist.sourceGuide === t.checklist.sourceGuide,
            )
            .map((x) => (
              <Link
                key={x.locale}
                lang={x.locale}
                href={'/languages/' + x.locale}
              >
                {x.language}
              </Link>
            ))}
        <Link href="/languages">All languages</Link>
        <Link href="/product-research">Product research</Link>
      </nav>
    </>
  );
}
