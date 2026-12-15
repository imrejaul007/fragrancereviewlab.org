'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

type EventName = 'page' | 'search' | 'empty' | 'source' | 'compare' | 'review';
function count(event: EventName, path: string) {
  const section = path.split('/')[1] || 'home';
  if (!/^[a-z-]+$/.test(section) || ['account', 'admin'].includes(section))
    return;
  void fetch('/api/metrics', {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ section, event }),
  }).catch(() => {});
}
export default function Metrics() {
  const path = usePathname();
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    try {
      setEnabled(localStorage.getItem('frl-aggregate') === 'yes');
    } catch {}
  }, []);
  useEffect(() => {
    if (!enabled || !path) return;
    count('page', path);
    if (path === '/compare') count('compare', path);
    function link(event: MouseEvent) {
      const a =
        event.target instanceof Element ? event.target.closest('main a') : null;
      if (
        a instanceof HTMLAnchorElement &&
        a.protocol === 'https:' &&
        a.origin !== location.origin
      )
        count('source', location.pathname);
    }
    function submit(event: SubmitEvent) {
      if (!(event.target instanceof HTMLFormElement)) return;
      if (event.target.elements.namedItem('q'))
        count('search', location.pathname);
      if (event.target.elements.namedItem('attest'))
        count('review', location.pathname);
    }
    const seen = new WeakSet<Element>();
    function observe() {
      document.querySelectorAll('main [data-empty]').forEach((el) => {
        if (!seen.has(el)) {
          count('empty', location.pathname);
          seen.add(el);
        }
      });
    }
    const observer = new MutationObserver(observe);
    observe();
    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('click', link);
    document.addEventListener('submit', submit);
    return () => {
      observer.disconnect();
      document.removeEventListener('click', link);
      document.removeEventListener('submit', submit);
    };
  }, [enabled, path]);
  if (path.startsWith('/admin') || path === '/account') return null;
  return (
    <label>
      <span>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => {
            const on = e.target.checked;
            setEnabled(on);
            try {
              if (on) localStorage.setItem('frl-aggregate', 'yes');
              else localStorage.removeItem('frl-aggregate');
            } catch {}
          }}
        />{' '}
        Allow anonymous page and action counts on this device
      </span>
    </label>
  );
}
