// Normalize spelling only. Never equate an accord with authenticated wood.
export function normalize(s) {
  return String(s)
    .normalize('NFKD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\b(?:oudh|oud)\b|زيت العود|العود|(?<!\p{L})عود(?!\p{L})/gu, 'oud')
    .replace(/\b(?:bakhour|bakhoor|bukhoor|bukhur)\b|بخور/g, 'bakhoor')
    .replace(/\s+/g, ' ')
    .trim();
}
export function matches(text, q) {
  const body = normalize(text);
  return normalize(q)
    .split(' ')
    .every((term) => body.includes(term));
}
export function positivePage(raw) {
  return typeof raw === 'string' && /^[1-9]\d{0,6}$/.test(raw)
    ? Number(raw)
    : 1;
}
export function searchPattern(raw) {
  return normalize(String(raw).trim().slice(0, 100))
    .split(/\s+/)
    .map((term) => {
      const t = term;
      if (t === 'oud') return '(oudh?|العود|عود)';
      if (t === 'bakhoor') return '(bakhoor|bakhour|bukhoor|bukhur|بخور)';
      return term.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
    });
}
