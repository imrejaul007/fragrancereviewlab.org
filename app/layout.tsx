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
            <span className="logo">FRL</span>
            <span>
              Fragrance Review Lab
              <small>Science · Evidence · Consumer trust</small>
            </span>
          </Link>
          <nav aria-label="Main navigation">
            <Link href="/services">Services</Link>
            <Link href="/companies">Companies</Link>
            <Link href="/products">Products</Link>
            <Link href="/lab-reports">Testing</Link>
            <Link href="/research">Research</Link>
            <Link href="/methodology">Methodology</Link>
            <Link href="/guides">Guides</Link>
            <Link href="/product-research">Product methods</Link>
            <Link href="/faq">FAQ</Link>
            <Link href="/account">Account</Link>
          </nav>
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <footer>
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
