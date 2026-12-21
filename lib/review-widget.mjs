const escape = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const css = `
*{box-sizing:border-box}body{margin:0;font:15px/1.45 system-ui,sans-serif;overflow-wrap:anywhere;color:var(--ink)}
.light{--paper:#fff;--ink:#103d3b;--accent:#126b60;--line:#d4e4dd;--muted:#48645f}
.dark{--paper:#103537;--ink:#f6fbf8;--accent:#a8ead8;--line:#366160;--muted:#c2dbd6}
main{border:1px solid var(--line);border-radius:14px;background:var(--paper);padding:16px}
header,.line{display:flex;align-items:center;flex-wrap:wrap;gap:7px 12px}header{justify-content:space-between;font-size:13px;font-weight:700}
b{color:var(--accent)}h1{font-size:19px;line-height:1.25;margin:12px 0 6px}
strong{font-size:26px;letter-spacing:-.5px}a{color:var(--accent);text-underline-offset:3px}
p{margin:6px 0}small,.muted{color:var(--muted);font-size:13px}
article{border-top:1px solid var(--line);margin-top:13px;padding-top:12px}article p{white-space:pre-wrap}
.badge main{padding:11px 14px}.badge h1{font-size:15px;margin:6px 0 0}.badge strong{font-size:19px}
a:focus-visible{outline:2px solid currentColor;outline-offset:2px}
`;
export function renderWidget(result) {
  const d = result.data,
    format = result.input?.format ?? 'summary',
    theme = result.input?.theme ?? 'light';
  const page = (content) =>
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Fragrance Review Lab</title><style>' +
    css +
    '</style></head><body class="' +
    theme +
    ' ' +
    format +
    '"><main>' +
    content +
    '</main></body></html>';
  if (!d)
    return page(
      '<b>Fragrance Review Lab</b><p>' + escape(result.error) + '</p>',
    );
  const { subject: s, community: c, trustIndex: t } = d;
  const link =
    '<a href="' +
    escape(s.url) +
    '" target="_blank" rel="noopener noreferrer">View profile ↗</a>';
  const heading =
    '<header><b>Fragrance Review Lab</b>' +
    link +
    '</header><h1>' +
    escape(s.title) +
    '</h1>';
  const score = c.count
    ? '<strong>' +
      c.average.toFixed(2) +
      ' / 5</strong><span>' +
      c.count +
      ' community review' +
      (c.count === 1 ? '' : 's') +
      '</span>'
    : '<span>No community reviews yet</span>';
  let content = heading + '<div class="line">' + score + '</div>';
  const affiliation = '<p><small>Affiliation · ' + escape(s.affiliation || 'Not assessed') +
    (s.kind === 'product' ? '<br>Company affiliation · ' + escape(d.company.affiliation || 'Not assessed') : '') +
    '</small></p>';
  if (format === 'badge') return page(content + affiliation);
  if (c.count)
    content += '<small>' + c.verifiedCount + ' with verified purchase</small>';
  if (s.kind === 'company')
    content +=
      '<p><b>FRL Trust Index</b> ' +
      (t?.score != null
        ? t.score + ' / 100 · ' + t.coverage + '% evidence coverage'
        : 'Not rated') +
      '</p>';
  content +=
    '<p>' +
    escape(s.summary) +
    '</p>' + affiliation;
  if (format === 'reviews') {
    content +=
      '<article><b>Latest shared reviews</b><p class="muted">Only reviews shared with permission appear below.</p></article>';
    for (const r of d.reviews) {
      content +=
        '<article><b>' +
        r.rating +
        ' / 5</b> · ' +
        (r.purchaseStatus === 'verified'
          ? 'Verified purchase'
          : 'Purchase unverified') +
        '<p dir="auto">' +
        escape(r.text) +
        '</p><small>Submitted ' +
        escape(r.submittedAt.slice(0, 10)) +
        '</small></article>';
    }
    if (!d.reviews.length) content += '<p>No review text shared yet.</p>';
  }
  return page(content);
}
