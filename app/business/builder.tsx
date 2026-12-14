'use client';
import { useState } from 'react';
import { formats, slugPattern } from '../../lib/review-feed.mjs';

type Format = keyof typeof formats;
type Match = { query: string; title: string; url: string };
export default function Builder({
  origin,
  initialCompany,
  initialProduct,
}: {
  origin: string;
  initialCompany: string;
  initialProduct: string;
}) {
  const [productMode, setMode] = useState(Boolean(initialProduct)),
    [company, setCompany] = useState(initialCompany),
    [product, setProduct] = useState(initialProduct);
  const [format, setFormat] = useState<Format>('summary'),
    [theme, setTheme] = useState('light');
  const [match, setMatch] = useState<Match | null>(null),
    [status, setStatus] = useState(''),
    [loading, setLoading] = useState(false);
  const [output, setOutput] = useState('Widget HTML'),
    [copy, setCopy] = useState('');
  const params = new URLSearchParams({ company });
  if (productMode) params.set('product', product);
  const query = params.toString(),
    api = '/api/v1/reviews?' + query;
  const valid =
    slugPattern.test(company) && (!productMode || slugPattern.test(product));
  const current = match?.query === query ? match : null;
  const path =
    '/embed/reviews?' + query + '&format=' + format + '&theme=' + theme;
  const html = `<iframe title="Fragrance Review Lab ${productMode ? 'product' : 'company'} reviews" src="${origin}${path.replaceAll('&', '&amp;')}" width="100%" height="${formats[format]}" style="border:0;display:block" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-popups allow-popups-to-escape-sandbox"></iframe>`;
  const snippet =
    output === 'Widget HTML'
      ? html
      : output === 'API URL'
        ? origin + api
        : (current?.url ?? '');
  function reset() {
    setStatus('');
    setCopy('');
    setMatch(null);
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault();
    reset();
    if (!valid) {
      setStatus(
        'Enter the lowercase profile slugs, using letters, numbers and hyphens.',
      );
      return;
    }
    setLoading(true);
    try {
      const r = await fetch(api, { credentials: 'omit', cache: 'no-store' });
      if (r.status === 404) {
        setStatus(
          'No published match. Check the profile slugs and company association.',
        );
        return;
      }
      if (!r.ok) throw Error();
      const { subject } = await r.json();
      setMatch({ query, title: subject.title, url: subject.url });
    } catch {
      setStatus('Could not check this profile. Try again shortly.');
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="studio">
      <form onSubmit={verify}>
        <h2>Choose a profile</h2>
        <fieldset disabled={loading}>
          <legend>Review subject</legend>
          <div className="choice">
            {['Company', 'Product'].map((s, i) => (
              <button
                type="button"
                key={s}
                aria-pressed={productMode === !!i}
                onClick={() => {
                  setMode(!!i);
                  reset();
                }}
              >
                {s}
              </button>
            ))}
          </div>
          <label>
            Company slug
            <input
              placeholder="company-slug"
              value={company}
              onChange={(e) => {
                setCompany(e.target.value.trim());
                reset();
              }}
              required
              maxLength={100}
            />
          </label>
          {productMode && (
            <label>
              Product slug
              <input
                placeholder="product-slug"
                value={product}
                onChange={(e) => {
                  setProduct(e.target.value.trim());
                  reset();
                }}
                required
                maxLength={100}
              />
            </label>
          )}
        </fieldset>
        <small>
          Use the part after /companies/ or /products/ in the FRL profile URL.
        </small>
        <div className="settings">
          <label>
            Layout
            <select
              value={format}
              onChange={(e) => {
                setFormat(e.target.value as Format);
                setCopy('');
              }}
            >
              <option value="badge">Badge</option>
              <option value="summary">Summary</option>
              <option value="reviews">Reviews</option>
            </select>
          </label>
          <label>
            Theme
            <select
              value={theme}
              onChange={(e) => {
                setTheme(e.target.value);
                setCopy('');
              }}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
        </div>
        <button disabled={loading}>
          {loading ? 'Checking…' : 'Check profile & generate code'}
        </button>
        <span role="status">{status}</span>
      </form>
      <div className="workspace">
        <div className="eyebrow">
          {current ? 'Live profile' : 'Layout preview'}
        </div>
        {current ? (
          <iframe
            key={path}
            title={'Preview of ' + current.title}
            src={path}
            height={formats[format]}
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className={'placeholder ' + theme}>
            <strong>Fragrance Review Lab</strong>
            <h3>{productMode ? 'Your product' : 'Your company'}</h3>
            <span>Community rating · No reviews yet</span>
            {format !== 'badge' && (
              <>
                <hr />
                <p>Published research summary</p>
                {!productMode && <span>FRL Trust Index · Not rated</span>}
              </>
            )}
            {format === 'reviews' && (
              <>
                <hr />
                Latest reviews shared with permission
              </>
            )}
          </div>
        )}
        {current ? (
          <div className="codebox">
            <label>
              Integration
              <select
                value={output}
                onChange={(e) => {
                  setOutput(e.target.value);
                  setCopy('');
                }}
              >
                {['Widget HTML', 'API URL', 'Profile link'].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <textarea
              aria-label="Integration code"
              readOnly
              value={snippet}
              onFocus={(e) => e.target.select()}
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(snippet);
                  setCopy('Copied');
                } catch {
                  setCopy('Select the text above and copy it manually.');
                }
              }}
            >
              Copy {output}
            </button>{' '}
            <span role="status">{copy}</span>
          </div>
        ) : (
          <p className="muted">
            This example contains no live data. Code is available after a
            published profile matches.
          </p>
        )}
      </div>
    </div>
  );
}
