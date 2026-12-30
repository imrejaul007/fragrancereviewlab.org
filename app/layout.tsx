import Metrics from './metrics';
import { siteOrigin } from '../lib/site.mjs';
import type { Metadata } from 'next';
import Link from 'next/link';
import './styles.css';
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: 'Fragrance Review Lab | Evidence, testing and consumer trust',
    template: '%s | Fragrance Review Lab',
  },
  description:
    'A fragrance research and consumer review initiative in formation. Explore evidence, testing methods and supplier research.',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <header>
          <Link className="brand" href="/">
            <svg aria-hidden="true" width="42" height="42" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#083e37"/><g fill="none" stroke="#e1f0cd" strokeWidth="2.2" strokeLinecap="round"><path d="M17 9h14M20 9v12L10 36q-1 3 3 3h22q4 0 3-3L28 21V9M16 28q6-4 10 0t7 1"/><path d="M22 33h4"/></g><circle cx="36" cy="16" r="3" fill="#edba66"/></svg>
            <span>Fragrance <b>Review Lab</b></span>
          </Link>
          <nav aria-label="Main navigation">
            <Link href="/guides">Buyer guides</Link>
            <Link href="/products">Products</Link>
            <Link href="/companies">Companies</Link>
            <Link href="/lab-reports">Lab reports</Link>
            <Link href="/methodology">Methodology</Link>
          </nav>
          <Link className="button" href="/buyer-checklist">Buyer checklist</Link>
          <details className="menu">
            <summary>Menu</summary>
            <nav aria-label="All sections">
              {['guides','products','companies','lab-reports','methodology','buyer-checklist','compare','services','research','product-research','faq','account'].map((path,i)=>
                <a key={path} href={'/'+path}>{['Buyer guides','Products','Companies','Lab reports','Methodology','Buyer checklist','Compare records','Services','Research','Product methods','FAQ','Account'][i]}</a>)}
            </nav>
          </details>
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <footer>
          <div><strong>Explore</strong>
            <Link href="/services">Services</Link><Link href="/research">Research</Link>
            <Link href="/faq">FAQ</Link><Link href="/account">Account</Link>
            <Link href="/product-research">Product methods</Link>
          </div>
          <div>
            <strong>Fragrance Review Lab</strong>
            <p>
              Proposed nonprofit research initiative. Registration and
              independent governance are not yet verified.
            </p>
          </div>
          <div>
            <Link href="/about">About FRL</Link>
            <Link href="/contact">Contact and appeals</Link>
            <Link href="/accessibility">Accessibility</Link>
            <Link href="/terms">Usage guidelines</Link>
            <Link href="/buyer-checklist">Buyer checklist</Link>
          </div>
          <div>
            <Link href="/governance">Governance &amp; funding</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/review-policy">Review policy</Link>
            <Link href="/corrections">Corrections</Link>
            <Link href="/open-data">Open data</Link>
            <Link href="/product-types">Product types</Link>
            <Link href="/languages">Languages</Link>
            <Link href="/reviewed-guides">Reviewed guides</Link>
            <Link href="/business">Review widgets &amp; API</Link>
          </div>
          {process.env.METRICS_ENABLED === 'true' && <Metrics />}
        </footer>
      </body>
    </html>
  );
}

