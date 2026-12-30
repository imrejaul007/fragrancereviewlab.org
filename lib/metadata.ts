import { absolute } from './site.mjs';
export function pageMeta(path: string, title: string, description: string) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website' as const,
      title,
      description,
      url: absolute(path),
      images: [{url:absolute('/frl-study.webp'),width:1200,height:800,alt:'Perfume samples and paper testing strips'}],
      siteName: 'Fragrance Review Lab',
    },
  };
}
export const publisher = {
  '@type': 'Organization',
  '@id': absolute('/#publisher'),
  logo: absolute('/icon.svg'),
  name: 'Fragrance Review Lab',
  url: absolute('/'),
  description: 'Fragrance research and review initiative in formation.',
};
export const jsonLd = (obj: unknown) =>
  JSON.stringify(obj).replace(/</g, '\\u003c');

